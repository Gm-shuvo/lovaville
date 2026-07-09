import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),

  PORT: Joi.number().default(3002),

  DATABASE_URL: Joi.string().required().messages({
    'string.empty': 'DATABASE_URL is required',
    'any.required': 'DATABASE_URL is required',
  }),

  JWT_SECRET: Joi.string().min(32).required().messages({
    'string.min': 'JWT_SECRET must be 32 characters long',
    'any.required': 'JWT_SECRET is required',
  }),

  JWT_EXPIRES_IN: Joi.string().default('15m'),

  JWT_REFRESH_SECRET: Joi.string().min(32).required().messages({
    'string.min': 'JWT_REFRESH_SECRET must be 32 characters long',
    'any.required': 'JWT_REFRESH_SECRET is required',
  }),

  REFRESH_TOKEN_EXPIRES_IN: Joi.string().default('7d'),

  BCRYPT_SALT_ROUNDS: Joi.number().min(10).max(15).default(12).messages({
    'number.min': 'BCRYPT_SALT_ROUNDS must be greater than 10',
    'number.max': 'BCRYPT_SALT_ROUNDS must be less than 30',
    'any.required': 'BCRYPT_SALT_ROUNDS is required',
  }),
});
