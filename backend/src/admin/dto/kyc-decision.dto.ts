import { IsUUID, IsEnum, IsString, IsOptional } from 'class-validator';

export enum KycDecision {
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export class KycDecisionDto {
  @IsUUID()
  userId: string;

  @IsEnum(KycDecision)
  decision: KycDecision;

  @IsString()
  @IsOptional()
  reason?: string;
}
