import { Controller, Get, Post, Body, UseGuards, Param, Res, NotFoundException, Optional } from '@nestjs/common';
import { AppService } from './app.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { MinioService } from './minio/minio.service';
import type { Response } from 'express';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @Optional() private readonly minioService?: MinioService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('uploads/:folder/:file')
  async getUploadWithFolder(
    @Param('folder') folder: string,
    @Param('file') file: string,
    @Res() res: Response,
  ) {
    if (!this.minioService) {
      throw new NotFoundException('Storage service not available');
    }
    const fullPath = `${folder}/${file}`;
    try {
      const stream = await this.minioService.getObject('property-images', fullPath);
      res.setHeader('Content-Type', 'image/jpeg');
      stream.pipe(res);
    } catch {
      try {
        const kycStream = await this.minioService.getObject('kyc-documents', fullPath);
        res.setHeader('Content-Type', 'image/jpeg');
        kycStream.pipe(res);
      } catch {
        res.status(404).send('Image not found');
      }
    }
  }

  @Get('uploads/:file')
  async getUploadDirect(
    @Param('file') file: string,
    @Res() res: Response,
  ) {
    if (!this.minioService) {
      throw new NotFoundException('Storage service not available');
    }
    try {
      const stream = await this.minioService.getObject('property-images', file);
      res.setHeader('Content-Type', 'image/jpeg');
      stream.pipe(res);
    } catch {
      res.status(404).send('Image not found');
    }
  }

  // This endpoint is now PROTECTED. You need a JWT token to access it.
  @Post('users')
  @UseGuards(JwtAuthGuard)
  async createUser(@Body() body: { phone: string; email: string }) {
    const user = this.userRepository.create({
      phone: body.phone,
      email: body.email,
      inviteCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
    });
    return this.userRepository.save(user);
  }

  @Get('users')
  @UseGuards(JwtAuthGuard)
  async getUsers() {
    return this.userRepository.find();
  }
}

