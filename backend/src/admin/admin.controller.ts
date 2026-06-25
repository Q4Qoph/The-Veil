import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { KycDecisionDto } from './dto/kyc-decision.dto';
import { ProviderDecisionDto } from './dto/provider-decision.dto';
import { ResolveDisputeDto } from './dto/dispute.dto';
import type { Request } from 'express';

@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // ---- KYC Management ----

  @Get('kyc/pending')
  async getPendingKyc() {
    return this.adminService.getPendingKyc();
  }

  @Get('kyc/stats')
  async getKycStats() {
    return this.adminService.getKycStats();
  }

  @Post('kyc/process')
  async processKyc(@Body() dto: KycDecisionDto) {
    return this.adminService.processKycDecision(dto);
  }

  // ---- Provider Management ----

  @Get('providers/pending')
  async getPendingProviders() {
    return this.adminService.getPendingProviders();
  }

  @Get('providers/stats')
  async getProviderStats() {
    return this.adminService.getProviderStats();
  }

  @Post('providers/process')
  async processProvider(@Body() dto: ProviderDecisionDto) {
    return this.adminService.processProviderDecision(dto);
  }

  // ---- Booking Management ----

  @Get('bookings')
  async getAllBookings() {
    return this.adminService.getAllBookings();
  }

  @Get('bookings/:id')
  async getBooking(@Param('id') id: string) {
    return this.adminService.getBookingDetails(id);
  }

  @Post('bookings/dispute')
  async resolveDispute(@Body() dto: ResolveDisputeDto) {
    return this.adminService.resolveDispute(dto);
  }

  @Put('bookings/:id/complete')
  async completeBooking(@Param('id') id: string) {
    return this.adminService.markBookingCompleted(id);
  }

  // ---- Financial Overview ----

  @Get('financial/stats')
  async getFinancialStats() {
    return this.adminService.getTransactionStats();
  }

  // ---- Dashboard Analytics ----

  @Get('dashboard')
  async getDashboard() {
    return this.adminService.getDashboardStats();
  }

  @Get('activity')
  async getRecentActivity() {
    return this.adminService.getRecentActivity(10);
  }
}
