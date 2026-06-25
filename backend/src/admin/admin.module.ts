import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { User } from '../entities/user.entity';
import { Profile } from '../entities/profile.entity';
import { Booking } from '../entities/booking.entity';
import { Transaction } from '../entities/transaction.entity';
import { ServiceProvider } from '../entities/service-provider.entity';
import { AddonOrder } from '../entities/addon-order.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Profile,
      Booking,
      Transaction,
      ServiceProvider,
      AddonOrder,
    ]),
  ],
  providers: [AdminService],
  controllers: [AdminController],
})
export class AdminModule {}
