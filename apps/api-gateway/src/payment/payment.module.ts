import { MICROSERVICE_TOKENS } from '@app/microservices';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { normalizeLocalhost } from '../config/normalize-host.util';
import { PaymentController } from './payment.controller';

/**
 * Payment Module for API Gateway
 *
 * This module provides HTTP endpoints for Stripe payment integration.
 * It forwards requests to the User microservice which handles payment logic.
 */
@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: MICROSERVICE_TOKENS.USER_SERVICE,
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
  controllers: [PaymentController],
})
export class PaymentModule {}
