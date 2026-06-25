import { Controller, Post, Body, UseGuards, Req, HttpCode, All, Get, Param } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import type { Request } from 'express';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('stkpush')
  @UseGuards(JwtAuthGuard)
  async initiateStkPush(
    @Req() req: Request,
    @Body('bookingId') bookingId: string,
    @Body('phone') phone: string,
  ) {
    const user = req.user as any;
    // Use provided phone, or fallback to logged-in user's phone
    const phoneToUse = phone || user.phone;
    return this.paymentsService.initiateStkPush(bookingId, phoneToUse);
  }

  @All('callback')
  @HttpCode(200)
  async handleCallback(@Body() body: any) {
    await this.paymentsService.handleMpesaCallback(body);
    // Return exactly what Safaricom expects (ResultCode 0)
    return { ResultCode: 0, ResultDesc: 'Success' };
  }

  @Get('status/:checkoutRequestId')
  @UseGuards(JwtAuthGuard)
  async getTransactionStatus(@Param('checkoutRequestId') checkoutRequestId: string) {
    return this.paymentsService.checkTransactionStatus(checkoutRequestId);
  }
}
