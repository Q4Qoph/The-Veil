import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  UploadedFile,
  UseInterceptors,
  UseGuards,
  Req,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ProfilesService } from './profiles.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import type { Request } from 'express';

@Controller('profiles')
@UseGuards(JwtAuthGuard)
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get('me')
  async getProfile(@Req() req: Request) {
    const user = req.user as any;
    return this.profilesService.getProfile(user.id);
  }

  @Put('me')
  async updateProfile(
    @Req() req: Request,
    @Body()
    body: {
      firstName?: string;
      lastName?: string;
      dateOfBirth?: string;
      bio?: string;
      nationalIdNumber?: string;
    },
  ) {
    const user = req.user as any;
    return this.profilesService.createOrUpdateProfile(user.id, body);
  }

  @Post('me/kyc/id-front')
  @UseInterceptors(FileInterceptor('file'))
  async uploadIdFront(@Req() req: Request, @UploadedFile() file: Express.Multer.File) {
    const user = req.user as any;
    return this.profilesService.uploadKycDocument(user.id, file, 'id_front');
  }

  @Post('me/kyc/id-back')
  @UseInterceptors(FileInterceptor('file'))
  async uploadIdBack(@Req() req: Request, @UploadedFile() file: Express.Multer.File) {
    const user = req.user as any;
    return this.profilesService.uploadKycDocument(user.id, file, 'id_back');
  }

  @Post('me/kyc/selfie')
  @UseInterceptors(FileInterceptor('file'))
  async uploadSelfie(@Req() req: Request, @UploadedFile() file: Express.Multer.File) {
    const user = req.user as any;
    return this.profilesService.uploadKycDocument(user.id, file, 'selfie');
  }
}
