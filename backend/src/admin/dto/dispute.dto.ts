import { IsUUID, IsString, IsOptional } from 'class-validator';

export class ResolveDisputeDto {
  @IsUUID()
  bookingId: string;

  @IsString()
  resolution: string;

  @IsString()
  @IsOptional()
  adminNotes?: string;
}
