import { Test, TestingModule } from '@nestjs/testing';
import { ProfilesService } from './profiles.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Profile } from '../entities/profile.entity';
import { User } from '../entities/user.entity';
import { MinioService } from '../minio/minio.service';

describe('ProfilesService', () => {
  let service: ProfilesService;

  const mockRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockMinioService = {
    uploadFile: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProfilesService,
        { provide: getRepositoryToken(Profile), useValue: mockRepo },
        { provide: getRepositoryToken(User), useValue: mockRepo },
        { provide: MinioService, useValue: mockMinioService },
      ],
    }).compile();

    service = module.get<ProfilesService>(ProfilesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('does not allow profile updates to replace ownership or verification status', async () => {
    const user = { id: 'member-id', isAdmin: false };
    const profile = { user, firstName: 'Before', kycStatus: 'pending' };
    mockRepo.findOne.mockResolvedValueOnce(user).mockResolvedValueOnce(profile);
    mockRepo.save.mockImplementationOnce(async (value) => value);

    const result = await service.createOrUpdateProfile(user.id, {
      firstName: 'After', user: { id: 'other-member', isAdmin: true },
      kycStatus: 'verified',
    } as any);

    expect(result.firstName).toBe('After');
    expect(result.user).toBe(user);
    expect(result.kycStatus).toBe('pending');
  });
});
