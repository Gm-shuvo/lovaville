import { IsOptional, IsString } from 'class-validator';

export class UpdateSessionActivityDto {
  @IsString()
  sessionToken: string;

  @IsOptional()
  @IsString()
  location?: string;
}
