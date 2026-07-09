import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  UPLOAD_SERVICE_PORT: Joi.number().default(3005),

  // AWS S3 Configuration
  AWS_S3_BUCKET_NAME: Joi.string().required(),
  AWS_REGION: Joi.string().default('us-east-1'),
  AWS_ACCESS_KEY_ID: Joi.string().required(),
  AWS_SECRET_ACCESS_KEY: Joi.string().required(),
  AWS_S3_SIGNED_URL_EXPIRATION: Joi.number().default(3600), // 1 hour
});
