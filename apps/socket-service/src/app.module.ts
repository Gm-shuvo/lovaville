import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import socketConfig from './config/socket.config';
import { validationSchema } from './config/validation';
import { SocketModule } from './socket/socket.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [socketConfig],
      validationSchema,
      validationOptions: {
        abortEarly: true,
      },
      envFilePath: [
        '.env.development',
        'apps/socket-service/.env.development',
        'apps/socket-service/.env',
      ],
    }),
    SocketModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
