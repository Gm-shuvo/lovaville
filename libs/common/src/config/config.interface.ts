export interface IAuthConfig {
  port: number;
  environment: 'development' | 'production' | 'test';
  databaseUrl: string;
  jwtSecret: string;
  jwtRefreshSecret: string;
  jwtExpiresIn: string;
  refreshTokenExpiresIn: string;
  bcryptSaltRounds: number;
}

export interface IUserConfig {
  port: number;
  environment: 'development' | 'production' | 'test';
  databaseUrl: string;
}

export interface ISocialConfig {
  port: number;
  environment: 'development' | 'production' | 'test';
  databaseUrl: string;
}

export interface IUploadConfig {
  port: number;
  environment: 'development' | 'production' | 'test';
  s3: {
    bucketName: string;
    region: string;
    accessKeyId: string;
    secretAccessKey: string;
    signedUrlExpiration: number;
  };
  cloudfront: {
    domain: string;
  };
}

export interface IApiGatewayConfig {
  port: number;
  environment: 'development' | 'production' | 'test';
  frontendUrl: string;
  jwtSecret: string;
  jwtRefreshSecret: string;
  jwtExpiresIn: string;
  refreshTokenExpiresIn: string;
}

export interface ISocketConfig {
  port: number;
  environment: 'development' | 'production' | 'test';
  socketUrl: string;
  redis?: {
    host: string;
    port: number;
    password?: string;
  };
  jwt: {
    secret: string;
    refreshSecret: string;
    expiresIn: string;
    refreshTokenExpiresIn: string;
  };
  microservices: {
    auth: {
      host: string;
      port: number;
    };
    user: {
      host: string;
      port: number;
    };
    social: {
      host: string;
      port: number;
    };
  };
}

export interface IMicroservicesConfig {
  auth: {
    host: string;
    port: number;
  };
  user: {
    host: string;
    port: number;
  };
  social: {
    host: string;
    port: number;
  };
  upload: {
    host: string;
    port: number;
  };
  socket: {
    host: string;
    port: number;
  };
}

export interface INotificationConfig {
  port: number;
  environment: 'development' | 'production' | 'test';
  databaseUrl: string;
}
