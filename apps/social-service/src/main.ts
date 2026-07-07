import 'reflect-metadata';

import { MicroserviceExceptionFilter, ResponseInterceptor } from '@app/common';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';

async function bootstrap() {
  const tempApp = await NestFactory.create(AppModule);
  const configService = tempApp.get(ConfigService);

  const port = configService.get<number>('social.port') ?? 3006;
  const environment =
    configService.get<string>('social.environment') ?? 'development';

  console.log('🔧 Social Service Configuration:');
  console.log(`  Port: ${port}`);
  console.log(`  Environment: ${environment}`);

  await tempApp.close();

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.TCP,
      options: {
        port,
        host: '0.0.0.0', // Listen on all interfaces in Docker
        retryAttempts: 5,
        retryDelay: 1000,
      },
    },
  );

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new MicroserviceExceptionFilter());

  await app.listen();

  console.log(`🔐 Social Service is running on port ${port}`);
  console.log(`📍 Environment: ${environment}`);
  console.log(`🎯 Ready to handle social requests!`);
}
void bootstrap().catch((error) => {
  console.error('❌ Error starting Social Service:', error);
  process.exit(1);
});
