import { Injectable, Inject } from '@nestjs/common';
import * as Minio from 'minio';

@Injectable()
export class MinioService {
  constructor(
    @Inject('MINIO_CLIENT') private readonly minioClient: Minio.Client,
  ) {}

  async ensureBucket(bucketName: string): Promise<void> {
    const exists = await this.minioClient.bucketExists(bucketName);
    if (!exists) {
      await this.minioClient.makeBucket(bucketName, 'us-east-1');
    }
  }

  async uploadFile(
    bucketName: string,
    fileName: string,
    fileBuffer: Buffer,
    mimeType: string,
  ): Promise<string> {
    await this.ensureBucket(bucketName);
    await this.minioClient.putObject(
      bucketName,
      fileName,
      fileBuffer,
      fileBuffer.length,
      { 'Content-Type': mimeType },
    );
    return `${bucketName}/${fileName}`;
  }

  async getFileUrl(bucketName: string, fileName: string): Promise<string> {
    return await this.minioClient.presignedGetObject(
      bucketName,
      fileName,
      7 * 24 * 60 * 60,
    );
  }

  async getObject(bucketName: string, fileName: string): Promise<any> {
    return await this.minioClient.getObject(bucketName, fileName);
  }
}
