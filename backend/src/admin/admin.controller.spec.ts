import { Test, TestingModule } from '@nestjs/testing';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

describe('AdminController', () => {
  let controller: AdminController;

  const mockAdminService = {
    getPendingKyc: jest.fn(),
    getKycStats: jest.fn(),
    processKycDecision: jest.fn(),
    getPendingProviders: jest.fn(),
    getProviderStats: jest.fn(),
    processProviderDecision: jest.fn(),
    getAllBookings: jest.fn(),
    getBookingDetails: jest.fn(),
    resolveDispute: jest.fn(),
    markBookingCompleted: jest.fn(),
    getTransactionStats: jest.fn(),
    getDashboardStats: jest.fn(),
    getRecentActivity: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminController],
      providers: [
        {
          provide: AdminService,
          useValue: mockAdminService,
        },
      ],
    }).compile();

    controller = module.get<AdminController>(AdminController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
