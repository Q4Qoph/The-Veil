import { Module, Global } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import * as Minio from 'minio';
import { MinioService } from './minio.service';

@Global() // So you don't have to import it everywhere
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'MINIO_CLIENT',
      useFactory: (configService: ConfigService) => {
        return new Minio.Client({
          endPoint: configService.get('MINIO_ENDPOINT') || 'localhost',
          port: parseInt(configService.get('MINIO_PORT') || '9000'),
          useSSL: configService.get('MINIO_USE_SSL') === 'true',
          accessKey: configService.get('MINIO_ACCESS_KEY') || 'minioadmin',
          secretKey: configService.get('MINIO_SECRET_KEY') || 'minioadmin',
        });
      },
      inject: [ConfigService],
    },
    MinioService,
  ],
  exports: ['MINIO_CLIENT', MinioService],
})
export class MinioModule {}