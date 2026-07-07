import { Module } from '@nestjs/common';
import { ValidationController } from './validation.controller';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { MICROSERVICE_TOKENS } from '@app/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { normalizeLocalhost } from '../config/normalize-host.util';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: MICROSERVICE_TOKENS.USER_SERVICE,
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: normalizeLocalhost(
              configService.get<string>('USER_SERVICE_HOST', 'localhost'),
            ),
            port: configService.get<number>('USER_SERVICE_PORT', 3004),
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [ValidationController],
})
export class ValidationModule {}
