import 'reflect-metadata';

import { AllExceptionsFilter } from '@app/common/filters/all-exceptions.filter';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import * as cookieParser from 'cookie-parser';
import { json } from 'express';
import { IncomingMessage } from 'http';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const configService = app.get(ConfigService);

  // Get configuration values
  const port = configService.get<number>('api-gateway.port') ?? 3003;
  const frontendUrl =
    configService.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
  const corsOriginEnv = configService.get<string>('CORS_ORIGIN');
  const corsOrigins = corsOriginEnv
    ? corsOriginEnv
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
    : [frontendUrl];

  console.log('🔧 API Gateway Configuration:');
  console.log(`  Port: ${port}`);
  console.log(`  Frontend URL: ${frontendUrl}`);
  console.log(`  Environment: ${process.env.NODE_ENV ?? 'development'}`);

  // Enable CORS with credentials for cookie support
  app.enableCors({
    origin: [
      ...corsOrigins,
      'http://localhost:3000',
      'http://192.168.142.158:3000',
      'http://dev.lovaville.com',
      'https://dev.lovaville.com',
      'https://lovaville.com',
      'https://www.lovaville.com',
      'http://lovaville.com',
      'http://www.lovaville.com',
      'http://10.16.165.158:3000',
    ],
    credentials: true, // Important for cookies
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  });

  // Cookie parser middleware for HTTP-only cookies
  app.use(cookieParser());

  // JSON body parser - skip for webhook routes to preserve rawBody
  app.use(
    json({
      verify: (req: IncomingMessage & { rawBody?: Buffer }, _res, buf) => {
        // Preserve raw body for Stripe webhook signature verification
        if (req.url === '/payment/webhook' || req.url === '/webhooks/stripe/identity') {
          req.rawBody = buf;
        }
      },
    }),
  );

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Global exception filter
  app.useGlobalFilters(new AllExceptionsFilter());

  await app.listen(port, '0.0.0.0');

  console.log(`🚀 API Gateway running on port ${port} (all interfaces)`);
  console.log(`🍪 Cookie support enabled for secure refresh tokens`);
  console.log(`🌍 CORS enabled for: ${frontendUrl}`);
}

void bootstrap();
