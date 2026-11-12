import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { MinioService } from './minio/minio.service';

describe('AppController', () => {
  let appController: AppController;

  const mockUserRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
  };
  const mockMinioService = { getObject: jest.fn() };

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        { provide: MinioService, useValue: mockMinioService },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });

  it('does not fall back to private KYC storage for public image requests', async () => {
    mockMinioService.getObject.mockRejectedValueOnce(new Error('Object not found'));
    const response = { status: jest.fn().mockReturnThis(), send: jest.fn() };
    await appController.getUploadWithFolder('member-id', 'id-front.jpg', response as any);
    expect(mockMinioService.getObject).toHaveBeenCalledTimes(1);
    expect(mockMinioService.getObject).toHaveBeenCalledWith('property-images', 'member-id/id-front.jpg');
    expect(response.status).toHaveBeenCalledWith(404);
  });
});
