import { UseGuards, applyDecorators } from '@nestjs/common';
import { JwtGuard } from '../guards/jwt/jwt.guard';

export const RequiresAuth = () => applyDecorators(UseGuards(JwtGuard));
