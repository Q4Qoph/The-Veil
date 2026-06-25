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

@Entity('profiles')
export class Profile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user: User;

  @Column({ nullable: true })
  firstName: string;

  @Column({ nullable: true })
  lastName: string;

  @Column({ type: 'date', nullable: true })
  dateOfBirth: string;

  @Column({ nullable: true })
  bio: string;

  // KYC Fields - Encrypted (store as text, we'll encrypt later)
  @Column({ nullable: true })
  nationalIdNumber: string; // Will be encrypted in production

  // MinIO file paths
  @Column({ nullable: true })
  nationalIdFrontImage: string;

  @Column({ nullable: true })
  nationalIdBackImage: string;

  @Column({ nullable: true })
  selfieImage: string;

  @Column({ default: 'pending' })
  kycStatus: string; // pending, verified, rejected

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
