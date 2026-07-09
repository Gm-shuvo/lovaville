import { INotificationConfig } from '@app/common';
import { registerAs } from '@nestjs/config';

export default registerAs('notification', (): INotificationConfig => {
  console.log('🔧 Notification Config Loaded:');
  console.log('  NODE_ENV:', process.env.NODE_ENV);
  console.log(
    '  DATABASE_URL:',
    process.env.DATABASE_URL ? '✅ Found' : '❌ Missing',
  );

  return {
    port: parseInt(process.env.NOTIFICATION_SERVICE_PORT ?? '3008', 10),
    environment: process.env.NODE_ENV as INotificationConfig['environment'],
    databaseUrl:
      process.env.DATABASE_URL ??
      'postgresql://user:password@localhost:5433/circle_of_friends_dev',
  };
});
