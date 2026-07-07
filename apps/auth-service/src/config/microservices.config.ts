import { registerAs } from '@nestjs/config';

const normalizeLocalhost = (host: string) =>
  host === 'localhost' ? '127.0.0.1' : host;

export default registerAs('microservices', () => ({
  user: {
    host: normalizeLocalhost(process.env.USER_SERVICE_HOST ?? 'localhost'),
    port: parseInt(process.env.USER_SERVICE_PORT ?? '3004', 10),
  },
}));
