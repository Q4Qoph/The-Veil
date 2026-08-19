import { Test, TestingModule } from '@nestjs/testing';
import { PropertiesService } from './properties.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Property } from '../entities/property.entity';
import { PropertyImage } from '../entities/property-image.entity';
import { User } from '../entities/user.entity';
import { MinioService } from '../minio/minio.service';

describe('PropertiesService', () => {
  let service: PropertiesService;

  const mockRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  const mockMinioService = {
    uploadFile: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertiesService,
        { provide: getRepositoryToken(Property), useValue: mockRepo },
        { provide: getRepositoryToken(PropertyImage), useValue: mockRepo },
        { provide: getRepositoryToken(User), useValue: mockRepo },
        { provide: MinioService, useValue: mockMinioService },
      ],
    }).compile();

    service = module.get<PropertiesService>(PropertiesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
