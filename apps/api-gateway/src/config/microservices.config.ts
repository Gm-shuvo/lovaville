import { ConfigService } from '@nestjs/config';
import { ClientsModuleOptions, Transport } from '@nestjs/microservices';
import { normalizeLocalhost } from './normalize-host.util';

export const getMicroservicesConfig = (
  configService: ConfigService,
): ClientsModuleOptions => [
  {
    name: 'AUTH_SERVICE',
    transport: Transport.TCP,
    options: {
      host: normalizeLocalhost(
        configService.get<string>('AUTH_SERVICE_HOST', 'localhost')
      ),
      port: configService.get<number>('AUTH_SERVICE_PORT', 3002),
    },
  },
  {
    name: 'USER_SERVICE',
    transport: Transport.TCP,
    options: {
      host: normalizeLocalhost(
        configService.get<string>('USER_SERVICE_HOST', 'localhost')
      ),
      port: configService.get<number>('USER_SERVICE_PORT', 3004),
    },
  },
  {
    name: 'UPLOAD_SERVICE',
    transport: Transport.TCP,
    options: {
      host: normalizeLocalhost(
        configService.get<string>('UPLOAD_SERVICE_HOST', 'localhost')
      ),
      port: configService.get<number>('UPLOAD_SERVICE_PORT', 3005),
    },
  },
  {
    name: 'SOCIAL_SERVICE',
    transport: Transport.TCP,
    options: {
      host: normalizeLocalhost(
        configService.get<string>('SOCIAL_SERVICE_HOST', 'localhost')
      ),
      port: configService.get<number>('SOCIAL_SERVICE_PORT', 3006),
    },
  },
  {
    name: 'NOTIFICATION_SERVICE',
    transport: Transport.TCP,
    options: {
      host: normalizeLocalhost(
        configService.get<string>('NOTIFICATION_SERVICE_HOST', 'localhost')
      ),
      port: configService.get<number>('NOTIFICATION_SERVICE_PORT', 3008),
    },
  },
];
