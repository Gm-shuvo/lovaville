import 'reflect-metadata';

import { MicroserviceExceptionFilter, ResponseInterceptor } from '@app/common';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';

async function bootstrap() {
  // First create a temporary app to access ConfigService
  const tempApp = await NestFactory.create(AppModule);
  const configService = tempApp.get(ConfigService);

  // Get configuration values
  const port = configService.get<number>('auth.port') ?? 3002;
  const environment =
    configService.get<string>('auth.environment') ?? 'development';

  console.log('🔧 Auth Service Configuration:');
  console.log(`  Port: ${port}`);
  console.log(`  Environment: ${environment}`);

  // Close the temporary app
  await tempApp.close();

  // Create the actual microservice with proper configuration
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

  console.log(`🔐 Auth Service is running on port ${port}`);
  console.log(`📍 Environment: ${environment}`);
  console.log(`🎯 Ready to handle authentication requests!`);
}
void bootstrap().catch(error => {
  console.error('❌ Error starting Auth Service:', error);
  process.exit(1);
});
