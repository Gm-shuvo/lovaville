import { IJwtPayload, UserRole } from '@app/common';
import { ExecutionContext, createParamDecorator } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
  (
    data: keyof IJwtPayload | undefined,
    context: ExecutionContext,
  ): IJwtPayload | string | UserRole[] | number | boolean | undefined => {
    const request = context.switchToHttp().getRequest<{ user?: IJwtPayload }>();
    const user = request.user;

    if (!user) {
      throw new Error(
        'User not found in request. Ensure route is protected with authentication guard.',
      );
    }

    return data ? user[data] : user;
  },
);
