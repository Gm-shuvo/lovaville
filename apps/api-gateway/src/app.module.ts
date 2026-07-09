import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AdminVideosModule } from './admin-videos/admin-videos.module';
import { AuthModule } from './auth/auth.module';
import { CitiesModule } from './cities/cities.module';
import apiGatewayConfig from './config/api-gateway.config';
import jwtConfig from './config/jwt.config';
import { validationSchema } from './config/validation.schema';
import { HealthController } from './health/health.controller';
import { MessagingModule } from './messaging/messaging.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PaymentModule } from './payment/payment.module';
import { PhotosModule } from './photos/photos.module';
import { ProfileReportsModule } from './profile-reports/profile-reports.module';
import { ProfilesModule } from './profiles/profiles.module';
import { RatingsModule } from './ratings/ratings.module';
import { RelationshipTagsModule } from './relationship-tags/relationship-tags.module';
import { SocialModule } from './social/social.module';
import { UploadsModule } from './uploads/uploads.module';
import { UsersModule } from './users/users.module';
import { ValidationModule } from './validation/validation.module';
import { StripeIdentityWebhookController } from './webhooks/stripe-identity-webhook.controller';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { MICROSERVICE_TOKENS } from '@app/microservices';
import { normalizeLocalhost } from './config/normalize-host.util';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [apiGatewayConfig, jwtConfig],
      validationSchema,
      envFilePath: [
        '.env.development',
        'apps/api-gateway/.env.development',
        'apps/api-gateway/.env',
      ],
    }),
    AuthModule,
    UsersModule,
    ProfilesModule,
    PhotosModule,
    RatingsModule,
    RelationshipTagsModule,
    SocialModule,
    UploadsModule,
    NotificationsModule,
    MessagingModule,
    PaymentModule,
    ProfileReportsModule,
    CitiesModule,
    ValidationModule,
    AdminVideosModule,
    ClientsModule.register([
      {
        name: MICROSERVICE_TOKENS.USER_SERVICE,
        transport: Transport.TCP,
        options: {
          host: normalizeLocalhost(process.env.USER_SERVICE_HOST ?? 'localhost'),
          port: parseInt(process.env.USER_SERVICE_PORT ?? '3004', 10),
        },
      },
    ]),
  ],
  controllers: [HealthController, StripeIdentityWebhookController],
  providers: [],
})
export class AppModule {}
