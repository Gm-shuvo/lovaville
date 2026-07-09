import { IUser } from './user.interface';

export interface IAuthResponse {
  accessToken: string;
  refreshToken: string;
  user: Pick<IUser, 'id' | 'email' | 'fullName' | 'nickname' | 'roles'>;
}
