import 'reflect-metadata';

import { MicroserviceExceptionFilter, ResponseInterceptor } from '@app/common';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import * as cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { UserPresenceService } from './presence/user-presence.service';

async function bootstrap() {
  // Create the main HTTP application (needed for WebSocket support)
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Get configuration values
  const httpPort = configService.get<number>('socket.port') ?? 3007;
  const tcpPort = httpPort + 1000; // TCP on port 4007 (3007 + 1000)
  const environment =
    configService.get<string>('socket.environment') ?? 'development';
  const frontendUrl =
    configService.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';

  console.log('🔧 Socket Service Configuration:');
  console.log(`  HTTP/WebSocket Port: ${httpPort}`);
  console.log(`  TCP Microservice Port: ${tcpPort}`);
  console.log(`  Environment: ${environment}`);
  console.log(`  Frontend URL: ${frontendUrl}`);

  // Enable CORS for WebSocket connections
  app.enableCors({
    origin: [
      frontendUrl,
      'http://localhost:3000',
      'http://192.168.142.158:3000',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  });

  // Cookie parser middleware for potential cookie-based auth
  app.use(cookieParser());

  // Global validation pipe for HTTP endpoints (if any)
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

  // Add TCP microservice as hybrid application
  const tcpMicroservice = app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.TCP,
    options: {
      port: tcpPort,
      host: '0.0.0.0', // Listen on all interfaces in Docker
      retryAttempts: 5,
      retryDelay: 1000,
    },
  });

  // Apply microservice-specific middleware to the TCP transport
  tcpMicroservice.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );
  tcpMicroservice.useGlobalInterceptors(new ResponseInterceptor());
  tcpMicroservice.useGlobalFilters(new MicroserviceExceptionFilter());

  // Start all microservices
  await app.startAllMicroservices();

  // Start the main HTTP application (which will host WebSocket gateways)
  await app.listen(httpPort);

  // Development-only: periodic presence cleanup to clear stale socket tracking
  if (environment === 'development') {
    const presenceService = app.get(UserPresenceService);
    setInterval(() => {
      presenceService.cleanupExpiredPresence().catch(() => undefined);
    }, 60_000);
  }

  console.log(`🚀 Socket Service is running!`);
  console.log(`📡 WebSocket Server: http://localhost:${httpPort}`);
  console.log(`🔌 TCP Microservice: tcp://localhost:${tcpPort}`);
  console.log(`🌍 CORS enabled for: ${frontendUrl}`);
  console.log(
    `🎯 Ready to handle socket connections and microservice requests!`,
  );
}

void bootstrap().catch((error) => {
  console.error('❌ Error starting Socket Service:', error);
  process.exit(1);
});
