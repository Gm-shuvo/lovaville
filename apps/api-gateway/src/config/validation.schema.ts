import * as Joi from 'joi';

export const validationSchema = Joi.object({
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
});
