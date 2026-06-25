import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Req,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { PropertiesService } from './properties.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import type { Request } from 'express';

@Controller('properties')
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  // Create a property (authenticated user becomes host)
  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Req() req: Request, @Body() createPropertyDto: CreatePropertyDto) {
    const user = req.user as any;
    return this.propertiesService.create(user.id, createPropertyDto);
  }

  // List all active properties (public)
  @Get()
  async findAll() {
    return this.propertiesService.findAll();
  }

  // Get a single property (public)
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.propertiesService.findOne(id);
  }

  // Update a property (host only)
  @Put(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() updatePropertyDto: UpdatePropertyDto,
  ) {
    const user = req.user as any;
    return this.propertiesService.update(id, user.id, updatePropertyDto);
  }

  // Delete a property (soft delete, host only)
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.propertiesService.remove(id, user.id);
  }

  // Upload images for a property (host only)
  @Post(':id/images')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FilesInterceptor('files', 10)) // max 10 images
  async uploadImages(
    @Param('id') id: string,
    @Req() req: Request,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    const user = req.user as any;
    return this.propertiesService.uploadImages(id, user.id, files);
  }

  // Set a primary image
  @Put(':id/images/:imageId/primary')
  @UseGuards(JwtAuthGuard)
  async setPrimary(
    @Param('id') id: string,
    @Param('imageId') imageId: string,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.propertiesService.setPrimaryImage(id, imageId, user.id);
  }

  // Remove an image
  @Delete(':id/images/:imageId')
  @UseGuards(JwtAuthGuard)
  async removeImage(
    @Param('id') id: string,
    @Param('imageId') imageId: string,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.propertiesService.removeImage(id, imageId, user.id);
  }
}
