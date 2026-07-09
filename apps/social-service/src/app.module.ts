import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AdminVideosModule } from './admin-videos/admin-videos.module';
import { CleanupModule } from './cleanup/cleanup.module';
import socialConfig, { microservicesConfig } from './config/social.config';
import { validationSchema } from './config/validation';
import { MessagingModule } from './messaging/messaging.module';
import { ModerationModule } from './moderation/moderation.module';
import { PostsModule } from './posts/posts.module';
import { RatingModule } from './rating/rating.module';
import { RelationshipsModule } from './relationships/relationships.module';
import { WinksModule } from './winks/winks.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [socialConfig, microservicesConfig],
      validationSchema,
      validationOptions: {
        abortEarly: true,
      },
      envFilePath: [
        '.env.development',
        'apps/social-service/.env.development',
        'apps/social-service/.env',
      ],
    }),
    RelationshipsModule,
    PostsModule,
    ModerationModule,
    MessagingModule,
    RatingModule,
    WinksModule,
    CleanupModule,
    AdminVideosModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
