import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { AddonsService } from './addons.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RegisterProviderDto } from './dto/register-provider.dto';
import { CreateAddonOrderDto } from './dto/create-addon-order.dto';
import { ProviderCategory } from '../entities/service-provider.entity';
import type { Request } from 'express';

@Controller('addons')
@UseGuards(JwtAuthGuard)
export class AddonsController {
  constructor(private readonly addonsService: AddonsService) {}

  // ---- PROVIDER ENDPOINTS ----

  @Post('providers/register')
  async registerProvider(@Req() req: Request, @Body() dto: RegisterProviderDto) {
    const user = req.user as any;
    return this.addonsService.registerProvider(user.id, dto);
  }

  @Get('providers/me')
  async getMyProviderProfile(@Req() req: Request) {
    const user = req.user as any;
    return this.addonsService.getMyProviderProfile(user.id);
  }

  @Get('providers')
  async listProviders(@Query('category') category?: string) {
    return this.addonsService.listProviders(category);
  }

  @Get('providers/for-booking/:bookingId')
  async listProvidersForBooking(@Param('bookingId') bookingId: string) {
    return this.addonsService.listProvidersByBooking(bookingId);
  }

  // ---- ADD-ON ORDERS ----

  @Post('orders')
  async createAddonOrder(@Req() req: Request, @Body() dto: CreateAddonOrderDto) {
    const user = req.user as any;
    return this.addonsService.createAddonOrder(user.id, dto);
  }

  @Get('orders/client')
  async getMyOrders(@Req() req: Request) {
    const user = req.user as any;
    return this.addonsService.getMyAddonOrders(user.id);
  }

  @Get('orders/me')
  async getMyOrdersAlias(@Req() req: Request) {
    const user = req.user as any;
    return this.addonsService.getMyAddonOrders(user.id);
  }

  @Get('orders/provider')
  async getProviderOrders(@Req() req: Request) {
    const user = req.user as any;
    return this.addonsService.getProviderOrders(user.id);
  }

  @Put('orders/:id/start')
  async startSession(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.addonsService.startSession(id, user.id);
  }

  @Put('orders/:id/end')
  async endSession(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.addonsService.endSession(id, user.id);
  }

  @Put('orders/:id/cancel')
  async cancelOrder(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.addonsService.cancelAddonOrder(id, user.id);
  }
}
