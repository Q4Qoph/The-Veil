import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Booking, BookingStatus } from '../entities/booking.entity';
import { Property } from '../entities/property.entity';
import { User } from '../entities/user.entity';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(Property)
    private propertyRepository: Repository<Property>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async create(userId: string, createBookingDto: CreateBookingDto): Promise<Booking> {
    const { propertyId, checkIn, checkOut, guests } = createBookingDto;

    const client = await this.userRepository.findOne({ where: { id: userId } });
    if (!client) {
      throw new NotFoundException('User not found');
    }

    const property = await this.propertyRepository.findOne({
      where: { id: propertyId, isActive: true },
      relations: { host: true },
    });
    if (!property) {
      throw new NotFoundException('Property not found or inactive');
    }

    // Check if the user is trying to book their own property
    if (property.host.id === userId) {
      throw new ForbiddenException('You cannot book your own property');
    }

    // Validate check-in/check-out dates
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    if (checkInDate < startOfToday) {
      throw new BadRequestException('Check-in date cannot be in the past');
    }
    if (checkOutDate <= checkInDate) {
      throw new BadRequestException('Check-out must be after check-in');
    }

    // Check availability (prevent double-booking)
    const overlappingBookings = await this.bookingRepository.find({
      where: {
        property: { id: propertyId },
        status: BookingStatus.CONFIRMED,
        checkIn: Between(checkInDate, checkOutDate),
      },
    });

    if (overlappingBookings.length > 0) {
      throw new BadRequestException('Property is not available for these dates');
    }

    // Calculate pricing
    const nights = Math.ceil(
      (checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24),
    );
    const totalAmount = Number(property.pricePerNight) * nights;
    const platformFee = totalAmount * 0.15; // 15% commission
    const hostPayout = totalAmount - platformFee;

    // Create booking
    const booking = this.bookingRepository.create({
      client,
      property,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      totalAmount,
      platformFee,
      hostPayout,
      status: BookingStatus.PENDING,
    });

    return this.bookingRepository.save(booking);
  }

  async findAll(userId: string): Promise<Booking[]> {
    return this.bookingRepository.find({
      where: [{ client: { id: userId } }, { property: { host: { id: userId } } }],
      relations: { client: true, property: { host: true, images: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, userId: string): Promise<Booking> {
    const booking = await this.bookingRepository.findOne({
      where: { id },
      relations: { client: true, property: { host: true, images: true } },
    });
    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    // Check if user is either client or host
    if (booking.client.id !== userId && booking.property.host.id !== userId) {
      throw new ForbiddenException('You do not have access to this booking');
    }

    return booking;
  }

  async updateStatus(
    id: string,
    userId: string,
    status: BookingStatus,
  ): Promise<Booking> {
    const booking = await this.findOne(id, userId);
    const isHost = booking.property.host.id === userId;

    // Validate status transitions
    switch (status) {
      case BookingStatus.CONFIRMED:
        if (booking.status !== BookingStatus.PENDING) {
          throw new BadRequestException('Only pending bookings can be confirmed');
        }
        break;
      case BookingStatus.CHECKIN:
        if (booking.status !== BookingStatus.CONFIRMED) {
          throw new BadRequestException('Only confirmed bookings can check in');
        }
        if (!isHost) {
          throw new ForbiddenException('Only the host can check in a guest');
        }
        break;
      case BookingStatus.COMPLETED:
        if (booking.status !== BookingStatus.ACTIVE) {
          throw new BadRequestException('Only active bookings can be completed');
        }
        break;
      case BookingStatus.CANCELLED:
        if (booking.status === BookingStatus.COMPLETED) {
          throw new BadRequestException('Completed bookings cannot be cancelled');
        }
        break;
    }

    booking.status = status;
    return this.bookingRepository.save(booking);
  }
}
