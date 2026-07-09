import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { normalizeLocalhost } from '../config/normalize-host.util';
import { RatingsController } from './ratings.controller';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'SOCIAL_SERVICE',
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: normalizeLocalhost(
              configService.get<string>('services.social.host', 'localhost'),
            ),
            port: configService.get<number>('services.social.port', 3006),
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [RatingsController],
})
export class RatingsModule {}
