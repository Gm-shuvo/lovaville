import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { BioApprovalStatus } from './profile.dto';

export class ApproveBioDto {
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @IsEnum(BioApprovalStatus)
  @IsNotEmpty()
  status!: BioApprovalStatus;
}

export class PendingBioApprovalDto {
  userId!: string;
  nickname!: string;
  fullName!: string;
  currentBio?: string;
  pendingBio!: string;
  profilePictureUrl?: string;
  createdAt!: Date;
}
