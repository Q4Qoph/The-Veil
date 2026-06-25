import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThan, LessThan } from 'typeorm';
import { User } from '../entities/user.entity';
import { Profile } from '../entities/profile.entity';
import { Booking, BookingStatus } from '../entities/booking.entity';
import { Transaction, TransactionStatus } from '../entities/transaction.entity';
import { ServiceProvider, ProviderVerificationStatus } from '../entities/service-provider.entity';
import { AddonOrder, AddonStatus } from '../entities/addon-order.entity';
import { KycDecisionDto, KycDecision } from './dto/kyc-decision.dto';
import { ProviderDecisionDto, ProviderDecision } from './dto/provider-decision.dto';
import { ResolveDisputeDto } from './dto/dispute.dto';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Profile)
    private profileRepository: Repository<Profile>,
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(ServiceProvider)
    private providerRepository: Repository<ServiceProvider>,
    @InjectRepository(AddonOrder)
    private addonOrderRepository: Repository<AddonOrder>,
  ) {}

  // ---- KYC Management ----

  async getPendingKyc(): Promise<Profile[]> {
    return this.profileRepository.find({
      where: { kycStatus: 'pending' },
      relations: { user: true },
    });
  }

  async getKycStats(): Promise<{ pending: number; verified: number; rejected: number }> {
    const pending = await this.profileRepository.count({ where: { kycStatus: 'pending' } });
    const verified = await this.profileRepository.count({ where: { kycStatus: 'verified' } });
    const rejected = await this.profileRepository.count({ where: { kycStatus: 'rejected' } });
    return { pending, verified, rejected };
  }

  async processKycDecision(dto: KycDecisionDto): Promise<Profile> {
    const profile = await this.profileRepository.findOne({
      where: { user: { id: dto.userId } },
      relations: { user: true },
    });

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    if (profile.kycStatus === 'verified' || profile.kycStatus === 'rejected') {
      throw new BadRequestException('KYC already processed');
    }

    const newStatus = dto.decision === KycDecision.APPROVED ? 'verified' : 'rejected';
    profile.kycStatus = newStatus;
    return this.profileRepository.save(profile);
  }

  // ---- Provider Management ----

  async getPendingProviders(): Promise<ServiceProvider[]> {
    return this.providerRepository.find({
      where: { verificationStatus: ProviderVerificationStatus.PENDING },
      relations: { user: true },
    });
  }

  async getProviderStats(): Promise<{ pending: number; verified: number; rejected: number }> {
    const pending = await this.providerRepository.count({
      where: { verificationStatus: ProviderVerificationStatus.PENDING },
    });
    const verified = await this.providerRepository.count({
      where: { verificationStatus: ProviderVerificationStatus.VERIFIED },
    });
    const rejected = await this.providerRepository.count({
      where: { verificationStatus: ProviderVerificationStatus.REJECTED },
    });
    return { pending, verified, rejected };
  }

  async processProviderDecision(dto: ProviderDecisionDto): Promise<ServiceProvider> {
    const provider = await this.providerRepository.findOne({
      where: { id: dto.providerId },
      relations: { user: true },
    });

    if (!provider) {
      throw new NotFoundException('Provider not found');
    }

    if (provider.verificationStatus !== ProviderVerificationStatus.PENDING) {
      throw new BadRequestException('Provider already processed');
    }

    const newStatus =
      dto.decision === ProviderDecision.APPROVED
        ? ProviderVerificationStatus.VERIFIED
        : ProviderVerificationStatus.REJECTED;

    provider.verificationStatus = newStatus;
    if (newStatus === ProviderVerificationStatus.VERIFIED) {
      provider.backgroundCheckCompleted = true;
      provider.backgroundCheckDate = new Date();
    }
    return this.providerRepository.save(provider);
  }

  // ---- Booking & Dispute Management ----

  async getAllBookings(): Promise<Booking[]> {
    return this.bookingRepository.find({
      relations: { client: true, property: { host: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async getBookingDetails(bookingId: string): Promise<Booking> {
    const booking = await this.bookingRepository.findOne({
      where: { id: bookingId },
      relations: { client: true, property: { host: true, images: true } },
    });
    if (!booking) {
      throw new NotFoundException('Booking not found');
    }
    return booking;
  }

  async resolveDispute(dto: ResolveDisputeDto): Promise<Booking> {
    const booking = await this.bookingRepository.findOne({
      where: { id: dto.bookingId },
      relations: { client: true, property: { host: true } },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.status !== BookingStatus.DISPUTED) {
      throw new BadRequestException('Booking is not in dispute state');
    }

    // Admin can resolve by either completing or refunding
    // For MVP, we'll just complete it and add admin notes
    booking.status = BookingStatus.COMPLETED;
    return this.bookingRepository.save(booking);
  }

  async markBookingCompleted(bookingId: string): Promise<Booking> {
    const booking = await this.bookingRepository.findOne({
      where: { id: bookingId },
      relations: { client: true, property: { host: true } },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.status !== BookingStatus.ACTIVE && booking.status !== BookingStatus.CONFIRMED) {
      throw new BadRequestException('Booking must be active or confirmed to complete');
    }

    booking.status = BookingStatus.COMPLETED;
    return this.bookingRepository.save(booking);
  }

  // ---- Financial Overview ----

  async getTransactionStats(): Promise<{
    totalRevenue: number;
    pendingPayouts: number;
    completedPayouts: number;
    platformFees: number;
  }> {
    const transactions = await this.transactionRepository.find({
      relations: { booking: true },
    });

    let totalRevenue = 0;
    let pendingPayouts = 0;
    let completedPayouts = 0;
    let platformFees = 0;

    for (const tx of transactions) {
      if (tx.status === TransactionStatus.SUCCESS) {
        totalRevenue += Number(tx.amount);
        platformFees += Number(tx.booking?.platformFee || 0);
        pendingPayouts += Number(tx.booking?.hostPayout || 0);
        // In a real system, you'd track actual payouts separately
        completedPayouts = pendingPayouts; // Simplified
      }
    }

    return { totalRevenue, pendingPayouts, completedPayouts, platformFees };
  }

  // ---- Analytics ----

  async getDashboardStats(): Promise<{
    totalUsers: number;
    totalProperties: number;
    totalBookings: number;
    totalRevenue: number;
    pendingKyc: number;
    pendingProviders: number;
    activeBookings: number;
  }> {
    const totalUsers = await this.userRepository.count();
    const totalProperties = await this.userRepository
      .createQueryBuilder('user')
      .select('COUNT(properties.id)', 'count')
      .leftJoin('user.properties', 'properties')
      .getCount();
    const totalBookings = await this.bookingRepository.count();
    const kycStats = await this.getKycStats();
    const providerStats = await this.getProviderStats();
    const activeBookings = await this.bookingRepository.count({
      where: { status: BookingStatus.ACTIVE },
    });

    return {
      totalUsers,
      totalProperties,
      totalBookings,
      totalRevenue: 0, // Will calculate from transactions
      pendingKyc: kycStats.pending,
      pendingProviders: providerStats.pending,
      activeBookings,
    };
  }

  async getRecentActivity(limit: number = 10): Promise<any[]> {
    // Combine recent bookings and transactions
    const bookings = await this.bookingRepository.find({
      take: limit,
      order: { createdAt: 'DESC' },
      relations: { client: true, property: true },
    });
    return bookings.map((b) => ({
      type: 'booking',
      id: b.id,
      user: b.client.email,
      property: b.property.title,
      amount: b.totalAmount,
      status: b.status,
      createdAt: b.createdAt,
    }));
  }
}
