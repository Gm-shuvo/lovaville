import { MICROSERVICE_TOKENS } from '@app/microservices';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { normalizeLocalhost } from '../config/normalize-host.util';
import { UploadsController } from './uploads.controller';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: MICROSERVICE_TOKENS.UPLOAD_SERVICE,
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: normalizeLocalhost(
              configService.get<string>('UPLOAD_SERVICE_HOST', 'localhost'),
            ),
            port: configService.get<number>('UPLOAD_SERVICE_PORT', 3005),
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [UploadsController],
})
export class UploadsModule {}
