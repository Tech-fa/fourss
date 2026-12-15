import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { JobRoleCategory } from './entities/job-role.entity';

export class CreateJobRoleDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiPropertyOptional({ enum: JobRoleCategory })
  @IsOptional()
  @IsEnum(JobRoleCategory)
  category?: JobRoleCategory;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateJobRoleDto extends CreateJobRoleDto {}

export class JobRoleListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  perPage?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;
}

export class JobRoleResponseDto {
  id: string;
  name: string;
  description: string | null;
  category: JobRoleCategory;
  active: boolean;
  createdAt: number;
  updatedAt: number;
}

export class JobRolePersonDto {
  id: string;
  fname: string;
  lname: string;
  email: string;
}