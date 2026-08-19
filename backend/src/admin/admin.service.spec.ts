import { Test, TestingModule } from '@nestjs/testing';
import { AdminService } from './admin.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from '../entities/user.entity';
import { Profile } from '../entities/profile.entity';
import { Booking } from '../entities/booking.entity';
import { Transaction } from '../entities/transaction.entity';
import { ServiceProvider } from '../entities/service-provider.entity';
import { AddonOrder } from '../entities/addon-order.entity';

describe('AdminService', () => {
  let service: AdminService;

  const mockRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
    createQueryBuilder: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      getCount: jest.fn().mockResolvedValue(0),
    })),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: getRepositoryToken(User), useValue: mockRepo },
        { provide: getRepositoryToken(Profile), useValue: mockRepo },
        { provide: getRepositoryToken(Booking), useValue: mockRepo },
        { provide: getRepositoryToken(Transaction), useValue: mockRepo },
        { provide: getRepositoryToken(ServiceProvider), useValue: mockRepo },
        { provide: getRepositoryToken(AddonOrder), useValue: mockRepo },
      ],
    }).compile();

    service = module.get<AdminService>(AdminService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
