import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '../entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto): Promise<{ user: User; token: string }> {
    const { phone, email, password, inviteCode } = registerDto;

    // Check if user exists
    const existingUser = await this.userRepository.findOne({
      where: [{ phone }, { email }],
    });
    if (existingUser) {
      throw new BadRequestException('User with this phone or email already exists');
    }

    // TODO: Validate inviteCode (check against a list of valid codes)
    // For MVP, we accept any non-empty string as a valid invite
    if (!inviteCode || inviteCode.length < 3) {
      throw new BadRequestException('Valid invite code required');
    }

    // Create user
    const user = this.userRepository.create({
      phone,
      email,
      password,
      inviteCode: inviteCode.toUpperCase(),
    });

    await this.userRepository.save(user);

    // Generate JWT
    const token = this.jwtService.sign({ sub: user.id, email: user.email });

    return { user, token };
  }

  async login(loginDto: LoginDto): Promise<{ token: string }> {
    const { email, password } = loginDto;

    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const token = this.jwtService.sign({ sub: user.id, email: user.email });

    return { token };
  }

  async validateUser(userId: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { id: userId } });
  }
}
