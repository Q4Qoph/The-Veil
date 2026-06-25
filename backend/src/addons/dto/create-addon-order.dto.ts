import { IsUUID, IsDateString, IsString, IsOptional } from 'class-validator';

export class CreateAddonOrderDto {
  @IsUUID()
  bookingId: string;

  @IsUUID()
  providerId: string;

  @IsDateString()
  startTime: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
