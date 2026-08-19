import { Test, TestingModule } from '@nestjs/testing';
import { PaymentsService } from './payments.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Booking } from '../entities/booking.entity';
import { Transaction } from '../entities/transaction.entity';
import { ConfigService } from '@nestjs/config';

describe('PaymentsService', () => {
  let service: PaymentsService;

  const mockRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      if (key === 'MPESA_CONSUMER_KEY') return 'test_key';
      if (key === 'MPESA_CONSUMER_SECRET') return 'test_secret';
      if (key === 'MPESA_PASSKEY') return 'test_passkey';
      if (key === 'MPESA_SHORTCODE') return '174379';
      if (key === 'MPESA_CALLBACK_URL') return 'https://example.com/callback';
      if (key === 'MPESA_ENV') return 'sandbox';
      return null;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: getRepositoryToken(Booking), useValue: mockRepo },
        { provide: getRepositoryToken(Transaction), useValue: mockRepo },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
