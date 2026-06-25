import { IsUUID, IsEnum, IsString, IsOptional } from 'class-validator';

export enum ProviderDecision {
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export class ProviderDecisionDto {
  @IsUUID()
  providerId: string;

  @IsEnum(ProviderDecision)
  decision: ProviderDecision;

  @IsString()
  @IsOptional()
  reason?: string;
}
