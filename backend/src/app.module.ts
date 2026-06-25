import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { User } from './entities/user.entity';
import { Profile } from './entities/profile.entity';
import { Property } from './entities/property.entity';
import { PropertyImage } from './entities/property-image.entity';
import { Booking } from './entities/booking.entity';
import { Transaction } from './entities/transaction.entity';
import { ServiceProvider } from './entities/service-provider.entity';
import { AddonOrder } from './entities/addon-order.entity';
import { AuthModule } from './auth/auth.module';
import { MinioModule } from './minio/minio.module';
import { ProfilesModule } from './profiles/profiles.module';
import { PropertiesModule } from './properties/properties.module';
import { BookingsModule } from './bookings/bookings.module';
import { PaymentsModule } from './payments/payments.module';
import { AddonsModule } from './addons/addons.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_HOST'),
        port: +configService.get('DB_PORT'),
        username: configService.get('DB_USERNAME'),
        password: configService.get('DB_PASSWORD'),
        database: configService.get('DB_DATABASE'),
        entities: [
          User,
          Profile,
          Property,
          PropertyImage,
          Booking,
          Transaction,
          ServiceProvider,
          AddonOrder,
        ],
        synchronize: true,
        logging: true,
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forFeature([
      User,
      Profile,
      Property,
      PropertyImage,
      Booking,
      Transaction,
      ServiceProvider,
      AddonOrder,
    ]),
    AuthModule,
    MinioModule,
    ProfilesModule,
    PropertiesModule,
    BookingsModule,
    PaymentsModule,
    AddonsModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
