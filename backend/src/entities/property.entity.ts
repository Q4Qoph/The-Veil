import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';
import { PropertyImage } from './property-image.entity';

@Entity('properties')
export class Property {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.properties, { onDelete: 'CASCADE' })
  host: User;

  @Column()
  title: string;

  @Column('text')
  description: string;

  @Column('decimal', { precision: 10, scale: 2 })
  pricePerNight: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  pricePerHour: number;

  @Column()
  neighborhood: string; // e.g., "Kilimani"

  @Column({ nullable: true })
  exactGps: string; // Will be encrypted in production

  @Column({ default: true })
  isActive: boolean;

  @Column('int', { default: 1 })
  bedrooms: number;

  @Column('int', { default: 1 })
  bathrooms: number;

  @Column('int', { default: 2 })
  maxGuests: number;

  @Column('simple-array', { nullable: true })
  amenities: string[]; // e.g., ["WiFi", "Pool", "Parking"]

  @OneToMany(() => PropertyImage, (image) => image.property, { cascade: true })
  images: PropertyImage[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
