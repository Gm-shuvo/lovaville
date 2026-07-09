import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { MICROSERVICE_TOKENS } from '@app/microservices';
import { StripeIdentityService } from './stripe-identity.service';
import { StripeIdentityController } from './stripe-identity.controller';
import { PrismaService } from '../database/prisma.service';

@Module({
  imports: [
    ConfigModule,
    ClientsModule.registerAsync([
      {
        name: MICROSERVICE_TOKENS.NOTIFICATION_SERVICE,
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
  controllers: [StripeIdentityController],
  providers: [StripeIdentityService, PrismaService],
  exports: [StripeIdentityService],
})
export class StripeIdentityModule {}
