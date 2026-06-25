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
import { BookingsService } from './bookings.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { CreateBookingDto } from './dto/create-booking.dto';
import type { Request } from 'express';

@Controller('bookings')
@UseGuards(JwtAuthGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  async create(@Req() req: Request, @Body() createBookingDto: CreateBookingDto) {
    const user = req.user as any;
    return this.bookingsService.create(user.id, createBookingDto);
  }

  @Get()
  async findAll(@Req() req: Request) {
    const user = req.user as any;
    return this.bookingsService.findAll(user.id);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.bookingsService.findOne(id, user.id);
  }

  @Put(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Req() req: Request,
    @Body('status') status: string,
  ) {
    const user = req.user as any;
    return this.bookingsService.updateStatus(id, user.id, status as any);
  }
}
