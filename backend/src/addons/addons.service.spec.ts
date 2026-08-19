import { Test, TestingModule } from '@nestjs/testing';
import { AddonsService } from './addons.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ServiceProvider } from '../entities/service-provider.entity';
import { AddonOrder } from '../entities/addon-order.entity';
import { Booking } from '../entities/booking.entity';
import { User } from '../entities/user.entity';

describe('AddonsService', () => {
  let service: AddonsService;

  const mockRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AddonsService,
        { provide: getRepositoryToken(ServiceProvider), useValue: mockRepo },
        { provide: getRepositoryToken(AddonOrder), useValue: mockRepo },
        { provide: getRepositoryToken(Booking), useValue: mockRepo },
        { provide: getRepositoryToken(User), useValue: mockRepo },
      ],
    }).compile();

    service = module.get<AddonsService>(AddonsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
