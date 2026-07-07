import { registerAs } from '@nestjs/config';
import { normalizeLocalhost } from './normalize-host.util';

export default registerAs('social', () => ({
  port: parseInt(
    process.env.SOCIAL_SERVICE_PORT ?? process.env.PORT ?? '3006',
    10,
  ),
  environment: process.env.NODE_ENV ?? 'development',
  databaseUrl: process.env.DATABASE_URL,
}));

export const microservicesConfig = registerAs('microservices', () => ({
  user: {
    host: normalizeLocalhost(process.env.USER_SERVICE_HOST ?? 'localhost'),
    port: parseInt(process.env.USER_SERVICE_PORT ?? '3004', 10),
  },
}));
