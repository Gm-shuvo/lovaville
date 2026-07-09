import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import uploadConfig from './config/upload.config';
import { validationSchema } from './config/validation.schema';
import { UploadModule } from './upload/upload.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [uploadConfig],
      validationSchema,
      validationOptions: {
        abortEarly: true,
      },
      envFilePath: ['.env.development', 'apps/upload-service/.env.development', 'apps/upload-service/.env'],
    }),
    UploadModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
