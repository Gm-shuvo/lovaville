import { IsString } from 'class-validator';

export class DeviceInfo {
  @IsString()
  deviceId: string;

  @IsString()
  ipAddress: string;

  @IsString()
  userAgent: string;
}
