import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MICROSERVICE_TOKENS } from '@app/microservices';
import { PrismaService } from '../database/prisma.service';
import { AlbumAccessService } from './album-access.service';
import { AlbumAccessCronService } from './album-access-cron.service';
import { PhotoController } from './photo.controller';
import { PhotoService } from './photo.service';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: MICROSERVICE_TOKENS.NOTIFICATION_SERVICE,
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.get<string>('NOTIFICATION_SERVICE_HOST', 'localhost'),
            port: configService.get<number>('NOTIFICATION_SERVICE_PORT', 3008),
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [PhotoController],
  providers: [PhotoService, AlbumAccessService, AlbumAccessCronService, PrismaService],
  exports: [PhotoService, AlbumAccessService],
})
export class PhotoModule {}
