import { IJwtPayload } from '@app/common';
import { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  user: IJwtPayload;
}
