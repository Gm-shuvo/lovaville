import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import userConfig from './config/user.config';
import { validationSchema } from './config/validation.schema';
import { CitiesModule } from './cities/cities.module';
import { PaymentModule } from './payment/payment.module';
import { PhotoModule } from './photo/photo.module';
import { ProfileModule } from './profile/profile.module';
import { ProfileReportModule } from './profile-report/profile-report.module';
import { RelationshipTagModule } from './relationship-tag/relationship-tag.module';
import { UsersModule } from './users/users.module';
import { ValidationQueueModule } from './validation-queue/validation-queue.module';
import { WherebyModule } from './whereby/whereby.module';
import { StripeIdentityModule } from './stripe-identity/stripe-identity.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [userConfig],
      validationSchema,
      validationOptions: {
        abortEarly: true,
      },
      envFilePath: ['.env.development', 'apps/user-service/.env.development', 'apps/user-service/.env'],
    }),
    ScheduleModule.forRoot(),
    UsersModule,
    ProfileModule,
    PhotoModule,
    RelationshipTagModule,
    PaymentModule,
    ProfileReportModule,
    CitiesModule,
    ValidationQueueModule,
    WherebyModule,
    StripeIdentityModule,
  ],
})
export class AppModule {}
