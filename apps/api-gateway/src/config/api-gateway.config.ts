import { IApiGatewayConfig } from '@app/common';
import { registerAs } from '@nestjs/config';

export default registerAs('api-gateway', (): IApiGatewayConfig => {
  console.log('🔧 API Gateway Config Loaded:');
  console.log(
    '  API_GATEWAY_PORT:',
    process.env.API_GATEWAY_PORT ?? '❌ Missing',
  );
  console.log('  FRONTEND_URL:', process.env.FRONTEND_URL ?? '❌ Missing');
  console.log('  CORS_ORIGIN:', process.env.CORS_ORIGIN ?? '❌ Missing');
  console.log(
    '  JWT_SECRET:',
    process.env.JWT_SECRET ? '✅ Found' : '❌ Missing',
  );
  console.log(
    '  JWT_REFRESH_SECRET:',
    process.env.JWT_REFRESH_SECRET ? '✅ Found' : '❌ Missing',
  );
  console.log('  JWT_EXPIRES_IN:', process.env.JWT_EXPIRES_IN ?? '❌ Missing');
  console.log(
    '  REFRESH_TOKEN_EXPIRES_IN:',
    process.env.REFRESH_TOKEN_EXPIRES_IN ?? '❌ Missing',
  );

  return {
    jwtSecret: process.env.JWT_SECRET ?? 'default-secret',
    jwtRefreshSecret:
      process.env.JWT_REFRESH_SECRET ?? 'default-refresh-secret',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
    refreshTokenExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN ?? '7d',
    port: parseInt(process.env.API_GATEWAY_PORT ?? '3003', 10),
    environment: process.env.NODE_ENV as 'development' | 'production' | 'test',
    frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:3000',
  };
});
