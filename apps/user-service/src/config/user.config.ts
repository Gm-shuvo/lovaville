import { IUserConfig } from '@app/common';
import { registerAs } from '@nestjs/config';

export default registerAs('user', (): IUserConfig => {
  console.log('🔧 User Config Loaded:');
  console.log(
    '  USER_SERVICE_PORT:',
    process.env.USER_SERVICE_PORT ?? '❌ Missing',
  );
  console.log(
    '  DATABASE_URL:',
    process.env.DATABASE_URL ? '✅ Found' : '❌ Missing',
  );
  console.log('  NODE_ENV:', process.env.NODE_ENV);

  return {
    databaseUrl:
      process.env.DATABASE_URL ??
      'postgresql://user:password@localhost:5433/circle_of_friends_dev',
    port: parseInt(process.env.USER_SERVICE_PORT ?? '3004', 10),
    environment: process.env.NODE_ENV as 'development' | 'production' | 'test',
  };
});
