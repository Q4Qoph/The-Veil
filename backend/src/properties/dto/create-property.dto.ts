import { IsString, IsNumber, IsOptional, IsArray, IsBoolean, Min, Max } from 'class-validator';

export class CreatePropertyDto {
  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsNumber()
  @Min(0)
  pricePerNight: number;

  @IsNumber()
  @IsOptional()
  pricePerHour?: number;

  @IsString()
  neighborhood: string;

  @IsString()
  @IsOptional()
  exactGps?: string;

  @IsNumber()
  @Min(1)
  bedrooms: number;

  @IsNumber()
  @Min(1)
  bathrooms: number;

  @IsNumber()
  @Min(1)
  maxGuests: number;

  @IsArray()
  @IsOptional()
  amenities?: string[];
}
