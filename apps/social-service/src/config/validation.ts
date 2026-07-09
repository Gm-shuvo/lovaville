import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3006),
  SOCIAL_SERVICE_PORT: Joi.number().default(3006),
  DATABASE_URL: Joi.string().required(),
});
