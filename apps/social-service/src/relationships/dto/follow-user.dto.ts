import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class FollowUserDto {
  @IsNotEmpty()
  @IsString()
  @IsUUID()
  fromUserId!: string;

  @IsNotEmpty()
  @IsString()
  @IsUUID()
  toUserId!: string;
}
