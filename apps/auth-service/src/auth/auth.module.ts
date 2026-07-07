import { MICROSERVICE_TOKENS } from '@app/microservices';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AuthUsersModule } from '../auth-users/auth-users.module';
import { BlacklistedTokensModule } from '../blacklisted-tokens/blacklisted-tokens.module';
import { PrismaService } from '../database/prisma.service';
import { EmailModule } from '../email/email.module';
import { RefreshTokensModule } from '../refresh-tokens/refresh-tokens.module';
import { SessionsModule } from '../sessions/sessions.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtTokenService } from './jwt/jwt.service';

const normalizeLocalhost = (host: string) =>
  host === 'localhost' ? '127.0.0.1' : host;

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: (configService: ConfigService) => ({
        secret: configService.get('auth.jwtSecret'),
        signOptions: { expiresIn: configService.get('auth.jwtExpiresIn') },
      }),
      inject: [ConfigService],
    }),
    ClientsModule.registerAsync([
      {
        name: MICROSERVICE_TOKENS.USER_SERVICE,
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: normalizeLocalhost(
              configService.get('microservices.user.host') ?? 'localhost'
            ),
            port: configService.get('microservices.user.port') ?? 3004,
          },
        }),
        inject: [ConfigService],
      },
    ]),
    RefreshTokensModule,
    AuthUsersModule,
    BlacklistedTokensModule,
    SessionsModule,
    EmailModule,
  ],
  providers: [AuthService, JwtTokenService, PrismaService],
  controllers: [AuthController],
})
export class AuthModule {}
