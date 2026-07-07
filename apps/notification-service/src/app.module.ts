import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CleanupModule } from './cleanup/cleanup.module';
import notificationConfig from './config/notification.config';
import { validationSchema } from './config/validation';
import { DatabaseModule } from './database/database.module';
import { NotificationModule } from './notification/notification.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [notificationConfig],
      validationSchema,
      envFilePath: [
        '.env.development',
        'apps/notification-service/.env.development',
        'apps/notification-service/.env',
      ],
    }),
    DatabaseModule,
    NotificationModule,
    CleanupModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
