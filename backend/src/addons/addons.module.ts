import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AddonsService } from './addons.service';
import { AddonsController } from './addons.controller';
import { ServiceProvider } from '../entities/service-provider.entity';
import { AddonOrder } from '../entities/addon-order.entity';
import { Booking } from '../entities/booking.entity';
import { User } from '../entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ServiceProvider, AddonOrder, Booking, User])],
  providers: [AddonsService],
  controllers: [AddonsController],
})
export class AddonsModule {}
