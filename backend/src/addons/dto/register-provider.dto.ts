import { IsEnum, IsNumber, IsString, IsOptional, IsArray, Min } from 'class-validator';
import { ProviderCategory } from '../../entities/service-provider.entity';

export class RegisterProviderDto {
  @IsEnum(ProviderCategory)
  category: ProviderCategory;

  @IsNumber()
  @Min(0)
  hourlyRate: number;

  @IsString()
  @IsOptional()
  bio?: string;

  @IsArray()
  @IsOptional()
  specialties?: string[];
}
