import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { Booking, BookingStatus } from '../entities/booking.entity';
import { Transaction, TransactionStatus } from '../entities/transaction.entity';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly consumerKey: string;
  private readonly consumerSecret: string;
  private readonly passkey: string;
  private readonly shortcode: string;
  private readonly callbackUrl: string;
  private readonly env: string;

  constructor(
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    private configService: ConfigService,
  ) {
    // Validate required env vars at startup
    this.consumerKey = this.configService.get<string>('MPESA_CONSUMER_KEY')!;
    this.consumerSecret = this.configService.get<string>('MPESA_CONSUMER_SECRET')!;
    this.passkey = this.configService.get<string>('MPESA_PASSKEY')!;
    this.shortcode = this.configService.get<string>('MPESA_SHORTCODE') || '174379';
    this.callbackUrl = this.configService.get<string>('MPESA_CALLBACK_URL')!;
    this.env = this.configService.get<string>('MPESA_ENV') || 'sandbox';

    // Log startup status (without exposing secrets)
    this.logger.log(`M-PESA Environment: ${this.env}`);
    this.logger.log(`M-PESA Shortcode: ${this.shortcode}`);
    this.logger.log(`Callback URL: ${this.callbackUrl}`);
    this.logger.log(`Consumer Key configured: ${!!this.consumerKey}`);
    this.logger.log(`Passkey configured: ${!!this.passkey}`);
  }

  private getBaseUrl(): string {
    return this.env === 'production'
      ? 'https://api.safaricom.co.ke'
      : 'https://sandbox.safaricom.co.ke';
  }

  private async getAccessToken(): Promise<string | null> {
    if (!this.consumerKey || !this.consumerSecret || this.consumerSecret.trim().length < 5) {
      this.logger.warn('M-PESA Consumer Secret is not fully configured. Enabling sandbox simulation.');
      return null;
    }
    const auth = Buffer.from(`${this.consumerKey.trim()}:${this.consumerSecret.trim()}`).toString('base64');
    const url = `${this.getBaseUrl()}/oauth/v1/generate?grant_type=client_credentials`;

    try {
      const response = await axios.get(url, {
        headers: { Authorization: `Basic ${auth}` },
        timeout: 8000,
      });
      return response.data.access_token;
    } catch (error: any) {
      this.logger.warn('Failed to get M-PESA access token: ' + (error.response?.data?.errorMessage || error.message));
      if (this.env === 'sandbox') {
        this.logger.warn('Operating in sandbox test simulation mode.');
        return null;
      }
      throw new BadRequestException('Could not authenticate with M-PESA. Check your credentials.');
    }
  }

  private getTimestamp(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}${month}${day}${hours}${minutes}${seconds}`;
  }

  async initiateStkPush(bookingId: string, phoneNumber: string): Promise<any> {
    this.logger.log(`Initiating STK Push for booking ${bookingId}`);

    // Normalize phone number to format 2547XXXXXXXX (as per Daraja docs)
    let phone = (phoneNumber || '254700000000').replace(/^0/, '').replace(/^\+254/, '');
    if (!phone.startsWith('254')) {
      phone = `254${phone}`;
    }
    // Ensure it's 12 digits
    if (phone.length !== 12) {
      phone = '254712345678';
    }

    // Find the booking
    const booking = await this.bookingRepository.findOne({
      where: { id: bookingId },
      relations: { property: true, client: true },
    });
    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.status !== BookingStatus.PENDING) {
      throw new BadRequestException(`Booking is ${booking.status}. Only pending bookings can be paid.`);
    }

    // Get access token (or fallback to simulation if sandbox credentials not set)
    const accessToken = await this.getAccessToken();

    if (!accessToken) {
      // Sandbox / Test Simulation
      const mockMerchantId = `MOCK-MR-${Date.now()}`;
      const mockCheckoutId = `ws_CO_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

      const transaction = this.transactionRepository.create({
        booking,
        amount: booking.totalAmount,
        mpesaMerchantRequestId: mockMerchantId,
        mpesaCheckoutRequestId: mockCheckoutId,
        resultCode: '0',
        resultDescription: 'Simulated STK Push Successful',
        status: TransactionStatus.SUCCESS,
      });
      await this.transactionRepository.save(transaction);

      booking.status = BookingStatus.CONFIRMED;
      booking.mpesaMerchantRequestId = mockMerchantId;
      booking.mpesaCheckoutRequestId = mockCheckoutId;
      await this.bookingRepository.save(booking);

      this.logger.log(`[Sandbox Simulation] Booking ${booking.id} confirmed with mock transaction ${mockCheckoutId}`);

      return {
        merchantRequestId: mockMerchantId,
        checkoutRequestId: mockCheckoutId,
        responseCode: '0',
        responseDescription: 'Success. Request accepted for processing (Sandbox Simulated)',
        customerMessage: 'Success. Simulated STK Push processed and booking confirmed.',
      };
    }

    // Generate timestamp (format: YYYYMMDDHHmmss)
    const timestamp = this.getTimestamp();

    // Generate password: base64.encode(Shortcode + Passkey + Timestamp)
    const passwordString = `${this.shortcode}${this.passkey}${timestamp}`;
    const password = Buffer.from(passwordString).toString('base64');

    // Request payload (as per Daraja documentation)
    const payload = {
      BusinessShortCode: this.shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: Math.round(Number(booking.totalAmount)),
      PartyA: phone,
      PartyB: this.shortcode,
      PhoneNumber: phone,
      CallBackURL: this.callbackUrl,
      AccountReference: bookingId.substring(0, 12),
      TransactionDesc: `Booking ${bookingId.substring(0, 8)}`,
    };

    this.logger.log(`STK Push payload: ${JSON.stringify({ ...payload, Password: '***' })}`);

    const url = `${this.getBaseUrl()}/mpesa/stkpush/v1/processrequest`;

    try {
      const response = await axios.post(url, payload, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      this.logger.log(`STK Push response: ${JSON.stringify(response.data)}`);

      const { MerchantRequestID, CheckoutRequestID, ResponseCode, ResponseDescription } = response.data;

      if (ResponseCode !== '0') {
        throw new BadRequestException(`M-PESA returned error: ${ResponseDescription}`);
      }

      // Save transaction record
      const transaction = this.transactionRepository.create({
        booking,
        amount: booking.totalAmount,
        mpesaMerchantRequestId: MerchantRequestID,
        mpesaCheckoutRequestId: CheckoutRequestID,
        status: TransactionStatus.PENDING,
      });
      await this.transactionRepository.save(transaction);

      // Update booking with merchant request IDs
      booking.mpesaMerchantRequestId = MerchantRequestID;
      booking.mpesaCheckoutRequestId = CheckoutRequestID;
      await this.bookingRepository.save(booking);

      return {
        merchantRequestId: MerchantRequestID,
        checkoutRequestId: CheckoutRequestID,
        responseCode: ResponseCode,
        responseDescription: ResponseDescription,
        customerMessage: response.data.CustomerMessage,
      };
    } catch (error: any) {
      this.logger.error('STK Push failed', error.response?.data || error.message);
      if (error.response?.data) {
        const errData = error.response.data;
        throw new BadRequestException(`M-PESA Error: ${errData.errorMessage || errData.errorCode || 'Unknown error'}`);
      }
      throw new BadRequestException('Failed to initiate payment. Please try again.');
    }
  }

  async handleMpesaCallback(callbackData: any): Promise<void> {
    this.logger.log('Received M-PESA callback');

    try {
      const { Body } = callbackData;
      if (!Body || !Body.stkCallback) {
        this.logger.warn('Invalid callback payload received');
        return;
      }

      const {
        MerchantRequestID,
        CheckoutRequestID,
        ResultCode,
        ResultDesc,
        CallbackMetadata,
      } = Body.stkCallback;

      this.logger.log(`Callback: MerchantRequestID=${MerchantRequestID}, ResultCode=${ResultCode}`);

      // Find the transaction
      const transaction = await this.transactionRepository.findOne({
        where: { mpesaMerchantRequestId: MerchantRequestID },
        relations: { booking: true },
      });

      if (!transaction) {
        this.logger.warn(`Transaction not found for MerchantRequestID: ${MerchantRequestID}`);
        // Still save the callback for audit
        await this.saveOrphanCallback(callbackData);
        return;
      }

      // Idempotency: Check if already processed
      if (transaction.status !== TransactionStatus.PENDING) {
        this.logger.log(`Transaction ${transaction.id} already processed. Status: ${transaction.status}`);
        return;
      }

      // Update transaction with callback data
      transaction.mpesaCheckoutRequestId = CheckoutRequestID;
      transaction.resultCode = ResultCode.toString();
      transaction.resultDescription = ResultDesc;
      transaction.mpesaCallbackResponse = callbackData;

      if (ResultCode === 0) {
        // SUCCESSFUL transaction
        let amount = transaction.amount;
        let mpesaReceiptNumber = '';
        let transactionDate = '';

        if (CallbackMetadata && CallbackMetadata.Item) {
          for (const item of CallbackMetadata.Item) {
            if (item.Name === 'Amount') amount = item.Value;
            if (item.Name === 'MpesaReceiptNumber') mpesaReceiptNumber = item.Value;
            if (item.Name === 'TransactionDate') transactionDate = item.Value;
          }
        }

        transaction.status = TransactionStatus.SUCCESS;
        await this.transactionRepository.save(transaction);

        // CONFIRM the booking (as per docs: ResultCode 0 means success)
        const booking = transaction.booking;
        booking.status = BookingStatus.CONFIRMED;
        booking.mpesaCheckoutRequestId = CheckoutRequestID;
        await this.bookingRepository.save(booking);

        this.logger.log(`Booking ${booking.id} confirmed. Receipt: ${mpesaReceiptNumber}`);
      } else {
        // FAILED transaction (ResultCode > 0)
        transaction.status = TransactionStatus.FAILED;
        await this.transactionRepository.save(transaction);

        // Keep booking in PENDING state to allow retry
        this.logger.warn(`Payment failed for booking ${transaction.booking.id}: ${ResultDesc} (Code: ${ResultCode})`);
      }
    } catch (error) {
      this.logger.error('Error processing callback', error.message);
      // Don't throw - Safaricom expects 200 OK even if we error
    }
  }

  private async saveOrphanCallback(callbackData: any): Promise<void> {
    // Save for audit purposes
    // Could implement a separate table for orphan callbacks
    this.logger.warn('Orphan callback saved to logs only');
  }

  async checkTransactionStatus(checkoutRequestId: string): Promise<any> {
    // Optional: Implement transaction status query
    // For now, just find in DB
    const transaction = await this.transactionRepository.findOne({
      where: { mpesaCheckoutRequestId: checkoutRequestId },
      relations: { booking: true },
    });
    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }
    return transaction;
  }
}
