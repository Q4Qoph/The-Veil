import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Property } from '../entities/property.entity';
import { PropertyImage } from '../entities/property-image.entity';
import { User } from '../entities/user.entity';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { MinioService } from '../minio/minio.service';

@Injectable()
export class PropertiesService {
  private readonly propertyImagesBucket = 'property-images';

  constructor(
    @InjectRepository(Property)
    private propertyRepository: Repository<Property>,
    @InjectRepository(PropertyImage)
    private propertyImageRepository: Repository<PropertyImage>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private minioService: MinioService,
  ) {}

  async create(userId: string, createPropertyDto: CreatePropertyDto): Promise<Property> {
    const host = await this.userRepository.findOne({ where: { id: userId } });
    if (!host) {
      throw new NotFoundException('User not found');
    }

    const property = this.propertyRepository.create({
      ...createPropertyDto,
      host,
    });

    return this.propertyRepository.save(property);
  }

  async findAll(): Promise<Property[]> {
    return this.propertyRepository.find({
      where: { isActive: true },
      relations: { host: true, images: true },
    });
  }

  async findOne(id: string): Promise<Property> {
    const property = await this.propertyRepository.findOne({
      where: { id },
      relations: { host: true, images: true },
    });
    if (!property) {
      throw new NotFoundException('Property not found');
    }
    return property;
  }

  async update(id: string, userId: string, updatePropertyDto: UpdatePropertyDto): Promise<Property> {
    const property = await this.findOne(id);
    if (property.host.id !== userId) {
      throw new ForbiddenException('You are not the host of this property');
    }

    Object.assign(property, updatePropertyDto);
    return this.propertyRepository.save(property);
  }

  async remove(id: string, userId: string): Promise<void> {
    const property = await this.findOne(id);
    if (property.host.id !== userId) {
      throw new ForbiddenException('You are not the host of this property');
    }

    // Soft delete – we just set isActive to false
    property.isActive = false;
    await this.propertyRepository.save(property);
  }

  async uploadImages(
    propertyId: string,
    userId: string,
    files: Express.Multer.File[],
  ): Promise<Property> {
    const property = await this.findOne(propertyId);
    if (property.host.id !== userId) {
      throw new ForbiddenException('You are not the host of this property');
    }

    const uploadedImages: PropertyImage[] = [];

    for (const file of files) {
      const fileName = `${propertyId}/${Date.now()}-${file.originalname}`;
      await this.minioService.uploadFile(
        this.propertyImagesBucket,
        fileName,
        file.buffer,
        file.mimetype,
      );

      const image = this.propertyImageRepository.create({
        property,
        imageUrl: fileName,
        isPrimary: false, // will set primary manually later
      });
      uploadedImages.push(image);
    }

    // If this is the first image, make it primary
    if (uploadedImages.length > 0 && property.images.length === 0) {
      uploadedImages[0].isPrimary = true;
    }

    await this.propertyImageRepository.save(uploadedImages);

    // Reload property with images
    return this.findOne(propertyId);
  }

  async setPrimaryImage(propertyId: string, imageId: string, userId: string): Promise<Property> {
    const property = await this.findOne(propertyId);
    if (property.host.id !== userId) {
      throw new ForbiddenException('You are not the host of this property');
    }

    // Find the image and ensure it belongs to this property
    const image = await this.propertyImageRepository.findOne({
      where: { id: imageId, property: { id: propertyId } },
    });
    if (!image) {
      throw new NotFoundException('Image not found for this property');
    }

    // Reset all images to non-primary
    await this.propertyImageRepository.update(
      { property: { id: propertyId } },
      { isPrimary: false },
    );

    // Set the selected image as primary
    image.isPrimary = true;
    await this.propertyImageRepository.save(image);

    return this.findOne(propertyId);
  }

  async removeImage(propertyId: string, imageId: string, userId: string): Promise<Property> {
    const property = await this.findOne(propertyId);
    if (property.host.id !== userId) {
      throw new ForbiddenException('You are not the host of this property');
    }

    const image = await this.propertyImageRepository.findOne({
      where: { id: imageId, property: { id: propertyId } },
    });
    if (!image) {
      throw new NotFoundException('Image not found for this property');
    }

    // Delete from MinIO (optional – can be done async)
    // We'll just remove from DB
    await this.propertyImageRepository.remove(image);

    // If we removed the primary, set another image as primary if exists
    if (image.isPrimary) {
      const remainingImages = await this.propertyImageRepository.find({
        where: { property: { id: propertyId } },
      });
      if (remainingImages.length > 0) {
        remainingImages[0].isPrimary = true;
        await this.propertyImageRepository.save(remainingImages[0]);
      }
    }

    return this.findOne(propertyId);
  }
}
