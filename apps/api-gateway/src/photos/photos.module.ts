import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { normalizeLocalhost } from '../config/normalize-host.util';
import { PhotosController } from './photos.controller';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'USER_SERVICE',
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: normalizeLocalhost(
              configService.get<string>('services.user.host', 'localhost'),
            ),
            port: configService.get<number>('services.user.port', 3004),
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [PhotosController],
})
export class PhotosModule {}
