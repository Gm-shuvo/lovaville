import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class AcceptFriendRequestDto {
  @IsNotEmpty()
  @IsString()
  @IsUUID()
  requestId!: string;

  @IsNotEmpty()
  @IsString()
  @IsUUID()
  userId!: string; // User who is accepting the request
}

export class DeclineFriendRequestDto {
  @IsNotEmpty()
  @IsString()
  @IsUUID()
  requestId!: string;

  @IsNotEmpty()
  @IsString()
  @IsUUID()
  userId!: string; // User who is declining the request
}

export class CancelFriendRequestDto {
  @IsNotEmpty()
  @IsString()
  @IsUUID()
  requestId!: string;

  @IsNotEmpty()
  @IsString()
  @IsUUID()
  userId!: string; // User who sent the request and wants to cancel
}

export class UnfriendUserDto {
  @IsNotEmpty()
  @IsString()
  @IsUUID()
  userId!: string;

  @IsNotEmpty()
  @IsString()
  @IsUUID()
  friendId!: string;
}
