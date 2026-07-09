import { IsNotEmpty, IsString } from 'class-validator';

export class SendWinkDto {
  @IsString()
  @IsNotEmpty()
  toUserId!: string;
}

export class WinkResponseDto {
  id!: string;
  fromUserId!: string;
  toUserId!: string;
  isRead!: boolean;
  readAt?: Date;
  createdAt!: Date;

  fromUserNickname?: string;
  fromUserProfilePictureUrl?: string;
  toUserNickname?: string;
  toUserProfilePictureUrl?: string;
}

export class WinksListResponseDto {
  winks!: WinkResponseDto[];
  total!: number;
  unreadCount!: number;
}

export class WinkCheckDto {
  @IsString()
  @IsNotEmpty()
  userId!: string;
}

export class WinkCheckResponseDto {
  exists!: boolean;
  wink?: WinkResponseDto;
}
