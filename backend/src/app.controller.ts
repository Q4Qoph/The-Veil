import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { AppService } from './app.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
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
