import { UserRole } from '@app/common';
import { SetMetadata, UseGuards, applyDecorators } from '@nestjs/common';
import { JwtGuard } from '../guards/jwt/jwt.guard';
import { RolesGuard } from '../guards/roles/roles.guard';

// This is if we were to have all the routes protected by default and we want to make some routes public
// export const Roles = (...roles: UserRole[]) => SetMetadata('roles', roles);

export const ROLES_KEY = 'roles';
export const RequireRoles = (...roles: UserRole[]) =>
  applyDecorators(
    SetMetadata(ROLES_KEY, roles),
    UseGuards(JwtGuard, RolesGuard),
  );
