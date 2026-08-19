import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ServiceProvider, ProviderCategory, ProviderVerificationStatus } from '../entities/service-provider.entity';
import { AddonOrder, AddonStatus } from '../entities/addon-order.entity';
import { Booking, BookingStatus } from '../entities/booking.entity';
import { User } from '../entities/user.entity';
import { RegisterProviderDto } from './dto/register-provider.dto';
import { CreateAddonOrderDto } from './dto/create-addon-order.dto';

@Injectable()
export class AddonsService {
  constructor(
    @InjectRepository(ServiceProvider)
    private providerRepository: Repository<ServiceProvider>,
    @InjectRepository(AddonOrder)
    private addonOrderRepository: Repository<AddonOrder>,
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  // ---- SERVICE PROVIDER MANAGEMENT ----

  async registerProvider(userId: string, dto: RegisterProviderDto): Promise<ServiceProvider> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if user is already a provider
    const existing = await this.providerRepository.findOne({
      where: { user: { id: userId } },
    });
    if (existing) {
      throw new BadRequestException('You are already registered as a service provider');
    }

    // For companions, enforce platinum tier
    if (dto.category === ProviderCategory.COMPANION && user.tier !== 'platinum') {
      throw new ForbiddenException('Companion services require Platinum membership');
    }

    const provider = this.providerRepository.create({
      user,
      category: dto.category,
      hourlyRate: dto.hourlyRate,
      bio: dto.bio,
      specialties: dto.specialties,
      verificationStatus: ProviderVerificationStatus.PENDING,
    });

    return this.providerRepository.save(provider);
  }

  async getMyProviderProfile(userId: string): Promise<ServiceProvider> {
    const provider = await this.providerRepository.findOne({
      where: { user: { id: userId } },
      relations: { user: true },
    });
    if (!provider) {
      throw new NotFoundException('You are not registered as a service provider');
    }
    return provider;
  }

  async listProviders(categoryQuery?: string): Promise<ServiceProvider[]> {
    const where: any = { verificationStatus: ProviderVerificationStatus.VERIFIED };

    if (categoryQuery && categoryQuery.trim() !== '') {
      const cat = categoryQuery.toLowerCase().trim();
      if (cat === 'transport' || cat === 'chauffeur') {
        where.category = ProviderCategory.CHAUFFEUR;
      } else if (cat === 'chef') {
        where.category = ProviderCategory.CHEF;
      } else if (cat === 'companion') {
        where.category = ProviderCategory.COMPANION;
      } else {
        // Unknown category query, return empty list safely
        return [];
      }
    }

    return this.providerRepository.find({
      where,
      relations: { user: true },
      order: { createdAt: 'DESC' },
    });
  }

  async listProvidersByBooking(bookingId: string): Promise<ServiceProvider[]> {
    // List all verified providers (for clients to choose from)
    return this.listProviders();
  }

  // ---- ADD-ON ORDER MANAGEMENT ----

  async createAddonOrder(userId: string, dto: CreateAddonOrderDto): Promise<AddonOrder> {
    const { bookingId, providerId, startTime, notes } = dto;

    // 1. Verify booking exists and belongs to user
    const booking = await this.bookingRepository.findOne({
      where: { id: bookingId },
      relations: { client: true, property: { host: true } },
    });
    if (!booking) {
      throw new NotFoundException('Booking not found');
    }
    if (booking.client.id !== userId) {
      throw new ForbiddenException('You can only add services to your own bookings');
    }
    if (booking.status !== BookingStatus.CONFIRMED) {
      throw new BadRequestException('Booking must be confirmed to add services');
    }

    // 2. Verify provider exists and is verified
    const provider = await this.providerRepository.findOne({
      where: { id: providerId },
      relations: { user: true },
    });
    if (!provider) {
      throw new NotFoundException('Service provider not found');
    }
    if (provider.verificationStatus !== ProviderVerificationStatus.VERIFIED) {
      throw new BadRequestException('Provider is not verified yet');
    }

    // 3. Check for overlapping addon orders for this provider
    const start = new Date(startTime);
    const existingOrders = await this.addonOrderRepository.find({
      where: {
        provider: { id: providerId },
        status: AddonStatus.SCHEDULED,
        startTime: start,
      },
    });
    if (existingOrders.length > 0) {
      throw new BadRequestException('Provider is already scheduled for this time');
    }

    // 4. Calculate total price (minimum 1 hour)
    // For MVP, assume 1 hour minimum
    const totalPrice = provider.hourlyRate;

    // 5. Create addon order
    const addonOrder = this.addonOrderRepository.create({
      booking,
      provider,
      startTime: start,
      totalPrice,
      notes,
      status: AddonStatus.SCHEDULED,
    });

    return this.addonOrderRepository.save(addonOrder);
  }

  async getMyAddonOrders(userId: string): Promise<AddonOrder[]> {
    return this.addonOrderRepository.find({
      where: { booking: { client: { id: userId } } },
      relations: { booking: { property: true }, provider: { user: true } },
      order: { startTime: 'ASC' },
    });
  }

  async getProviderOrders(userId: string): Promise<AddonOrder[]> {
    const provider = await this.providerRepository.findOne({
      where: { user: { id: userId } },
    });
    if (!provider) {
      throw new NotFoundException('You are not a service provider');
    }
    return this.addonOrderRepository.find({
      where: { provider: { id: provider.id } },
      relations: { booking: { client: true, property: true } },
      order: { startTime: 'ASC' },
    });
  }

  async startSession(addonOrderId: string, userId: string): Promise<AddonOrder> {
    const order = await this.addonOrderRepository.findOne({
      where: { id: addonOrderId },
      relations: { provider: { user: true }, booking: { property: { host: true } } },
    });
    if (!order) {
      throw new NotFoundException('Addon order not found');
    }

    // Only the provider or the host can start a session
    const isProvider = order.provider.user.id === userId;
    const isHost = order.booking.property.host.id === userId;
    if (!isProvider && !isHost) {
      throw new ForbiddenException('Only the provider or host can start a session');
    }

    if (order.status !== AddonStatus.SCHEDULED) {
      throw new BadRequestException('Order must be in scheduled state to start');
    }

    order.status = AddonStatus.ACTIVE;
    return this.addonOrderRepository.save(order);
  }

  async endSession(addonOrderId: string, userId: string): Promise<AddonOrder> {
    const order = await this.addonOrderRepository.findOne({
      where: { id: addonOrderId },
      relations: { provider: { user: true }, booking: { property: { host: true } } },
    });
    if (!order) {
      throw new NotFoundException('Addon order not found');
    }

    const isProvider = order.provider.user.id === userId;
    const isHost = order.booking.property.host.id === userId;
    if (!isProvider && !isHost) {
      throw new ForbiddenException('Only the provider or host can end a session');
    }

    if (order.status !== AddonStatus.ACTIVE) {
      throw new BadRequestException('Order must be active to end');
    }

    order.status = AddonStatus.COMPLETED;
    order.endTime = new Date();
    return this.addonOrderRepository.save(order);
  }

  async cancelAddonOrder(addonOrderId: string, userId: string): Promise<AddonOrder> {
    const order = await this.addonOrderRepository.findOne({
      where: { id: addonOrderId },
      relations: { booking: { client: true } },
    });
    if (!order) {
      throw new NotFoundException('Addon order not found');
    }

    if (order.booking.client.id !== userId) {
      throw new ForbiddenException('You can only cancel your own addon orders');
    }

    if (order.status === AddonStatus.COMPLETED || order.status === AddonStatus.ACTIVE) {
      throw new BadRequestException('Cannot cancel an active or completed order');
    }

    order.status = AddonStatus.CANCELLED;
    return this.addonOrderRepository.save(order);
  }
}
