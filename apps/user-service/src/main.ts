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
  const port = configService.get<number>('user.port') ?? 3004;
  const databaseUrl = configService.get<string>('user.databaseUrl');

  console.log('🔧 User Service Configuration:');
  console.log(`  Port: ${port}`);
  console.log(
    `  Database URL: ${databaseUrl ? '✅ Configured' : '❌ Missing'}`,
  );
  console.log(`  Environment: ${process.env.NODE_ENV ?? 'development'}`);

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
      },
    },
  );

  // Apply global validation pipe for DTO validation
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Apply global response interceptor for consistent response format
  app.useGlobalInterceptors(new ResponseInterceptor());

  // Apply global exception filter for consistent error handling
  app.useGlobalFilters(new MicroserviceExceptionFilter());

  await app.listen();

  console.log(`🚀 User Service is running on port ${port}`);
  console.log(`💾 Database connection ready`);
  console.log(`🎯 Ready to handle user requests!`);
}
void bootstrap().catch(error => {
  console.error('❌ Error starting User Service:', error);
  process.exit(1);
});
