import { ISocketConfig } from '@app/common';
import { registerAs } from '@nestjs/config';
import { normalizeLocalhost } from './normalize-host.util';

export default registerAs('socket', (): ISocketConfig => {
  console.log('🔧 Socket Config Loaded:');
  console.log(
    '  SOCKET_URL:',
    process.env.SOCKET_URL ? '✅ Found' : '❌ Missing',
  );
  console.log('  NODE_ENV:', process.env.NODE_ENV);
  console.log(
    '  JWT_SECRET:',
    process.env.JWT_SECRET ? '✅ Found' : '❌ Missing',
  );
  console.log(
    '  REDIS_HOST:',
    process.env.REDIS_HOST ? '✅ Found' : '❌ Missing',
  );
  console.log(
    '  SOCIAL_SERVICE_HOST:',
    process.env.SOCIAL_SERVICE_HOST ? '✅ Found' : '❌ Missing',
  );
  console.log(
    '  SOCIAL_SERVICE_PORT:',
    process.env.SOCIAL_SERVICE_PORT ? '✅ Found' : '❌ Missing',
  );

  return {
    port: parseInt(process.env.SOCKET_SERVICE_PORT ?? '3007', 10),
    environment: process.env.NODE_ENV as ISocketConfig['environment'],
    socketUrl: process.env.SOCKET_URL ?? 'ws://localhost:3007',
    redis: {
      host: normalizeLocalhost(process.env.REDIS_HOST ?? 'localhost'),
      port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
      password: process.env.REDIS_PASSWORD ?? undefined,
    },
    jwt: {
      secret: process.env.JWT_SECRET ?? '',
      refreshSecret: process.env.JWT_REFRESH_SECRET ?? '',
      expiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
      refreshTokenExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN ?? '7d',
    },
    microservices: {
      auth: {
        host: normalizeLocalhost(process.env.AUTH_SERVICE_HOST ?? 'localhost'),
        port: parseInt(process.env.AUTH_SERVICE_PORT ?? '4002', 10),
      },
      user: {
        host: normalizeLocalhost(process.env.USER_SERVICE_HOST ?? 'localhost'),
        port: parseInt(process.env.USER_SERVICE_PORT ?? '4004', 10),
      },
      social: {
        host: normalizeLocalhost(
          process.env.SOCIAL_SERVICE_HOST ?? 'localhost',
        ),
        port: parseInt(process.env.SOCIAL_SERVICE_PORT ?? '3006', 10),
      },
    },
  };
});
