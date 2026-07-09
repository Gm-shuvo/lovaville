import { MICROSERVICE_TOKENS } from '@app/microservices';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { normalizeLocalhost } from '../config/normalize-host.util';
import { PrismaService } from '../database/prisma.service';
import { RatingController } from './rating.controller';
import { RatingService } from './rating.service';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: MICROSERVICE_TOKENS.USER_SERVICE,
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: normalizeLocalhost(
              configService.get<string>('microservices.user.host') ??
                'localhost',
            ),
            port: configService.get<number>('microservices.user.port') ?? 3004,
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [RatingController],
  providers: [RatingService, PrismaService],
  exports: [RatingService],
})
export class RatingModule {}
