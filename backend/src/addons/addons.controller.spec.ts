import { Test, TestingModule } from '@nestjs/testing';
import { AddonsController } from './addons.controller';
import { AddonsService } from './addons.service';

describe('AddonsController', () => {
  let controller: AddonsController;

  const mockAddonsService = {
    registerProvider: jest.fn(),
    getMyProviderProfile: jest.fn(),
    listProviders: jest.fn(),
    listProvidersByBooking: jest.fn(),
    createAddonOrder: jest.fn(),
    getMyAddonOrders: jest.fn(),
    getProviderOrders: jest.fn(),
    startSession: jest.fn(),
    endSession: jest.fn(),
    cancelAddonOrder: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AddonsController],
      providers: [
        {
          provide: AddonsService,
          useValue: mockAddonsService,
        },
      ],
    }).compile();

    controller = module.get<AddonsController>(AddonsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
