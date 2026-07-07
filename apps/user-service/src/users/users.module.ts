import { MICROSERVICE_TOKENS } from '@app/microservices';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { PrismaService } from '../database/prisma.service';
import { PaymentModule } from '../payment/payment.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [
    PaymentModule,
    ClientsModule.registerAsync([
      {
        name: MICROSERVICE_TOKENS.AUTH_SERVICE,
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.get<string>('AUTH_SERVICE_HOST', 'localhost'),
            port: configService.get<number>('AUTH_SERVICE_PORT', 3002),
          },
        }),
        inject: [ConfigService],
      },
      {
        name: MICROSERVICE_TOKENS.SOCIAL_SERVICE,
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.get<string>('SOCIAL_SERVICE_HOST', 'localhost'),
            port: configService.get<number>('SOCIAL_SERVICE_PORT', 3006),
          },
        }),
        inject: [ConfigService],
      },
      {
        name: MICROSERVICE_TOKENS.NOTIFICATION_SERVICE,
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.get<string>(
              'NOTIFICATION_SERVICE_HOST',
              'localhost',
            ),
            port: configService.get<number>('NOTIFICATION_SERVICE_PORT', 3008),
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [UsersController],
  providers: [UsersService, PrismaService],
  exports: [UsersService],
})
export class UsersModule {}
