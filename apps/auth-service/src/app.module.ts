import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { BlacklistedTokensModule } from './blacklisted-tokens/blacklisted-tokens.module';
import authConfig from './config/auth.config';
import microservicesConfig from './config/microservices.config';
import { validationSchema } from './config/validation.schema';
import { RefreshTokensModule } from './refresh-tokens/refresh-tokens.module';
import { SessionsModule } from './sessions/sessions.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [authConfig, microservicesConfig],
      validationSchema,
      validationOptions: {
        abortEarly: true,
      },
      envFilePath: ['.env.development', 'apps/auth-service/.env.development', 'apps/auth-service/.env'],
    }),
    AuthModule,
    RefreshTokensModule,
    BlacklistedTokensModule,
    SessionsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
