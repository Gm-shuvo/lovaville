import { MICROSERVICE_TOKENS } from '@app/microservices';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { normalizeLocalhost } from '../config/normalize-host.util';
import { SocialController } from './social.controller';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: MICROSERVICE_TOKENS.SOCIAL_SERVICE,
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: normalizeLocalhost(
              configService.get<string>('SOCIAL_SERVICE_HOST', 'localhost'),
            ),
            port: configService.get<number>('SOCIAL_SERVICE_PORT', 3006),
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [SocialController],
})
export class SocialModule {}
