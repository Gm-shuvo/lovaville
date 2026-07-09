import { Transform } from 'class-transformer';
import { IsArray, IsOptional, IsString, Max, Min } from 'class-validator';

export class SearchUsersDto {
  @IsOptional()
  @IsString()
  query?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  genderIdentities?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  relationshipStatuses?: string[];

  @IsOptional()
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  @Min(18)
  @Max(120)
  minAge?: number;

  @IsOptional()
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  @Min(18)
  @Max(120)
  maxAge?: number;

  @IsOptional()
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @IsOptional()
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  @Min(0)
  offset?: number = 0;

  @IsOptional()
  @IsString()
  excludeUserId?: string; // Exclude current user from results
}
