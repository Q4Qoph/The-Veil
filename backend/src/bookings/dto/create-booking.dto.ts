import { IsUUID, IsDateString, IsNumber, Min } from 'class-validator';

export class CreateBookingDto {
  @IsUUID()
  propertyId: string;

  @IsDateString()
  checkIn: string;

  @IsDateString()
  checkOut: string;

  @IsNumber()
  @Min(1)
  guests: number;
}
