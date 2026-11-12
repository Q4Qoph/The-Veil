import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Profile } from '../entities/profile.entity';
import { User } from '../entities/user.entity';
import { MinioService } from '../minio/minio.service';

@Injectable()
export class ProfilesService {
  private readonly kycBucket = 'kyc-documents';

  constructor(
    @InjectRepository(Profile)
    private profileRepository: Repository<Profile>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private minioService: MinioService,
  ) {}

  async createOrUpdateProfile(
    userId: string,
    data: {
      firstName?: string;
      lastName?: string;
      dateOfBirth?: string;
      bio?: string;
      nationalIdNumber?: string;
    },
  ): Promise<Profile> {
    // Inline controller types do not provide runtime validation metadata.
    data = Object.fromEntries(
      Object.entries(data).filter(([key]) =>
        ['firstName', 'lastName', 'dateOfBirth', 'bio', 'nationalIdNumber'].includes(key),
      ),
    );
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    let profile = await this.profileRepository.findOne({
      where: { user: { id: userId } },
      relations: { user: true },
    });

    if (profile) {
      Object.assign(profile, data);
    } else {
      profile = this.profileRepository.create({
        user,
        ...data,
        kycStatus: 'pending',
      });
    }

    return this.profileRepository.save(profile);
  }

  async uploadKycDocument(
    userId: string,
    file: Express.Multer.File,
    documentType: 'id_front' | 'id_back' | 'selfie',
  ): Promise<Profile> {
    const profile = await this.profileRepository.findOne({
      where: { user: { id: userId } },
      relations: { user: true },
    });

    if (!profile) {
      throw new NotFoundException('Profile not found. Please create a profile first.');
    }

    const fileExtension = file.originalname.split('.').pop();
    const fileName = `${userId}/${documentType}-${Date.now()}.${fileExtension}`;

    await this.minioService.uploadFile(
      this.kycBucket,
      fileName,
      file.buffer,
      file.mimetype,
    );

    switch (documentType) {
      case 'id_front':
        profile.nationalIdFrontImage = fileName;
        break;
      case 'id_back':
        profile.nationalIdBackImage = fileName;
        break;
      case 'selfie':
        profile.selfieImage = fileName;
        break;
    }

    profile.kycStatus = 'pending';

    return this.profileRepository.save(profile);
  }

  async getProfile(userId: string): Promise<Profile> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    let profile = await this.profileRepository.findOne({
      where: { user: { id: userId } },
      relations: { user: true },
    });

    if (!profile) {
      profile = this.profileRepository.create({
        user,
        kycStatus: 'pending',
      });
      profile = await this.profileRepository.save(profile);
    }

    return profile;
  }
}
