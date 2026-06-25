import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';

export enum ProviderCategory {
  CHEF = 'chef',
  CHAUFFEUR = 'chauffeur',
  COMPANION = 'companion',
}

export enum ProviderVerificationStatus {
  PENDING = 'pending',
  VERIFIED = 'verified',
  REJECTED = 'rejected',
}

@Entity('service_providers')
export class ServiceProvider {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user: User;

  @Column({ type: 'enum', enum: ProviderCategory })
  category: ProviderCategory;

  @Column('decimal', { precision: 10, scale: 2 })
  hourlyRate: number;

  @Column({ nullable: true })
  bio: string;

  @Column({ nullable: true })
  profileImage: string; // MinIO path

  @Column('simple-array', { nullable: true })
  specialties: string[]; // e.g., ["Italian", "Weddings"] for chefs, ["SUVs", "Luxury"] for chauffeurs

  @Column({
    type: 'enum',
    enum: ProviderVerificationStatus,
    default: ProviderVerificationStatus.PENDING,
  })
  verificationStatus: ProviderVerificationStatus;

  @Column({ default: false })
  backgroundCheckCompleted: boolean;

  @Column({ type: 'timestamp', nullable: true })
  backgroundCheckDate: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
