import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsArray, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class PurgeListQueryDto {
  @ApiProperty({ required: false, default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiProperty({ required: false, default: 20 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  perPage: number = 20;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  search?: string;
}

export class PurgeRequestDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('4', { each: true })
  ids: string[];

  @ApiProperty()
  @IsString()
  reason: string;
}

export class PurgeResultItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: ['purged', 'blocked', 'not_deleted', 'not_found'] })
  status: 'purged' | 'blocked' | 'not_deleted' | 'not_found';

  @ApiProperty({ required: false })
  reasonKey?: string;
}

export class PurgeLogItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  recordType: string;

  @ApiProperty()
  recordId: string;

  @ApiProperty()
  titleSnapshot: string;

  @ApiProperty()
  reason: string;

  @ApiProperty()
  purgedById: string;

  @ApiProperty()
  purgedAt: number;

  @ApiProperty()
  filesRemoved: number;
}