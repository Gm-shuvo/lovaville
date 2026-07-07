import { IAuthConfig } from '@app/common';
import { registerAs } from '@nestjs/config';

export default registerAs('auth', (): IAuthConfig => {
  console.log('🔧 Auth Config Loaded:');
  console.log(
    '  DATABASE_URL:',
    process.env.DATABASE_URL ? '✅ Found' : '❌ Missing',
  );
  console.log(
    '  JWT_SECRET:',
    process.env.JWT_SECRET ? '✅ Found' : '❌ Missing',
  );
  console.log(
    '  AUTH_SERVICE_PORT:',
    process.env.AUTH_SERVICE_PORT ?? '❌ Missing',
  );
  console.log(
    '  JWT_REFRESH_SECRET:',
    process.env.JWT_REFRESH_SECRET ? '✅ Found' : '❌ Missing',
  );
  console.log(
    '  JWT_EXPIRES_IN:',
    process.env.JWT_EXPIRES_IN
      ? `✅ Found ${process.env.JWT_EXPIRES_IN}`
      : '❌ Missing',
  );
  console.log(
    '  REFRESH_TOKEN_EXPIRES_IN:',
    process.env.REFRESH_TOKEN_EXPIRES_IN ? '✅ Found' : '❌ Missing',
  );
  console.log(
    '  BCRYPT_SALT_ROUNDS:',
    process.env.BCRYPT_SALT_ROUNDS ? '✅ Found' : '❌ Missing',
  );
  console.log('  NODE_ENV:', process.env.NODE_ENV);

  return {
    jwtSecret: process.env.JWT_SECRET ?? 'default-secret',
    jwtRefreshSecret:
      process.env.JWT_REFRESH_SECRET ?? 'default-refresh-secret',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
    refreshTokenExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN ?? '7d',
    bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS ?? '10', 10),
    port: parseInt(process.env.AUTH_SERVICE_PORT ?? '3002', 10),
    environment: process.env.NODE_ENV as 'development' | 'production' | 'test',
    databaseUrl:
      process.env.DATABASE_URL ??
      'postgresql://user:password@localhost:5433/circle_of_friends_dev',
  };
});
