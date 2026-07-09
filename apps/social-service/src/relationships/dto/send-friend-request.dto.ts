import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class SendFriendRequestDto {
  @IsNotEmpty()
  @IsString()
  @IsUUID()
  fromUserId!: string;

  @IsNotEmpty()
  @IsString()
  @IsUUID()
  toUserId!: string;

  @IsOptional()
  @IsString()
  message?: string;
}
