import { IUploadConfig } from '@app/common';
import { registerAs } from '@nestjs/config';

export default registerAs('upload', (): IUploadConfig => {
  console.log('🔧 Upload Config Loaded:');
  console.log(
    '  UPLOAD_SERVICE_PORT:',
    process.env.UPLOAD_SERVICE_PORT ?? '❌ Missing',
  );
  console.log('  NODE_ENV:', process.env.NODE_ENV);
  console.log(
    '  AWS_S3_BUCKET_NAME:',
    process.env.AWS_S3_BUCKET_NAME ? '✅ Configured' : '❌ Missing',
  );
  console.log('  AWS_REGION:', process.env.AWS_REGION ?? '❌ Missing');
  console.log(
    '  AWS_ACCESS_KEY_ID:',
    process.env.AWS_ACCESS_KEY_ID ? '✅ Configured' : '❌ Missing',
  );
  console.log(
    '  AWS_SECRET_ACCESS_KEY:',
    process.env.AWS_SECRET_ACCESS_KEY ? '✅ Configured' : '❌ Missing',
  );
  console.log(
    '  CLOUDFRONT_DOMAIN:',
    process.env.CLOUDFRONT_DOMAIN ? '✅ Configured' : '❌ Missing',
  );

  return {
    port: parseInt(process.env.UPLOAD_SERVICE_PORT ?? '3005', 10),
    environment: process.env.NODE_ENV as 'development' | 'production' | 'test',
    s3: {
      bucketName: process.env.AWS_S3_BUCKET_NAME ?? '',
      region: process.env.AWS_REGION ?? 'us-east-1',
      accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? '',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? '',
      signedUrlExpiration: parseInt(
        process.env.AWS_S3_SIGNED_URL_EXPIRATION ?? '3600',
        10,
      ), // 1 hour default
    },
    cloudfront: {
      domain: process.env.CLOUDFRONT_DOMAIN ?? '',
    },
  };
});
