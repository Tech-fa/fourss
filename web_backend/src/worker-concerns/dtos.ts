import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  WorkerConcernKind,
  WorkerConcernStatus,
} from './entities/worker-concern.entity';

export class CreateWorkerConcernDto {
  @ApiProperty({ enum: WorkerConcernKind })
  @IsEnum(WorkerConcernKind)
  kind: WorkerConcernKind;

  @ApiProperty({ maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  siteId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  siteAreaId?: string;

  @ApiProperty()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  anonymous: boolean;

  @ApiPropertyOptional({
    type: [String],
    description: 'Existing file ids from the upload service.',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  fileIds?: string[];
}

export class TrackWorkerConcernDto {
  @ApiProperty({ description: '12-character tracking code.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  code: string;
}

export class WorkerConcernListQueryDto {
  @ApiPropertyOptional({ enum: WorkerConcernKind })
  @IsOptional()
  @IsEnum(WorkerConcernKind)
  kind?: WorkerConcernKind;

  @ApiPropertyOptional({ enum: WorkerConcernStatus })
  @IsOptional()
  @IsEnum(WorkerConcernStatus)
  status?: WorkerConcernStatus;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  siteId?: string;

  @ApiPropertyOptional({ description: 'Filter created_at >= this epoch ms.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  fromDate?: number;

  @ApiPropertyOptional({ description: 'Filter created_at <= this epoch ms.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  toDate?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  team?: number;
}

export class UpdateWorkerConcernDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  siteId?: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  siteAreaId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  assigneeId?: string | null;
}

export class WorkerConcernStatusDto {
  @ApiProperty({ enum: WorkerConcernStatus })
  @IsEnum(WorkerConcernStatus)
  status: WorkerConcernStatus;
}

export class WorkerConcernResponseDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  response: string;
}

export class WorkerConcernSettingsDto {
  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  handlingTeamId: number;
}

export class WorkerConcernUserSummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  fname: string;

  @ApiProperty()
  lname: string;
}

export class WorkerConcernFileDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  fileId: string;

  @ApiPropertyOptional()
  url?: string;

  @ApiPropertyOptional()
  name?: string;
}

export class WorkerConcernSummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  reference: string;

  @ApiProperty({ enum: WorkerConcernKind })
  kind: WorkerConcernKind;

  @ApiProperty()
  title: string;

  @ApiProperty({ enum: WorkerConcernStatus })
  status: WorkerConcernStatus;

  @ApiProperty()
  anonymous: boolean;

  @ApiPropertyOptional()
  siteId?: string | null;

  @ApiPropertyOptional()
  siteAreaId?: string | null;

  @ApiProperty()
  teamId: number;

  @ApiPropertyOptional()
  assigneeId?: string | null;

  @ApiProperty()
  createdAt: number;

  @ApiPropertyOptional()
  respondedAt?: number | null;

  @ApiPropertyOptional({ type: WorkerConcernUserSummaryDto })
  submittedBy?: WorkerConcernUserSummaryDto | null;
}

export class WorkerConcernDetailDto extends WorkerConcernSummaryDto {
  @ApiProperty()
  description: string;

  @ApiPropertyOptional()
  response?: string | null;

  @ApiPropertyOptional({ type: WorkerConcernUserSummaryDto })
  assignee?: WorkerConcernUserSummaryDto | null;

  @ApiPropertyOptional({ type: WorkerConcernUserSummaryDto })
  respondedBy?: WorkerConcernUserSummaryDto | null;

  @ApiProperty({ type: [WorkerConcernFileDto] })
  files: WorkerConcernFileDto[];
}

export class CreateWorkerConcernResultDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  reference: string;

  @ApiPropertyOptional({
    description: 'Shown once for anonymous submissions only.',
  })
  trackingCode?: string;
}

export class TrackWorkerConcernResultDto {
  @ApiProperty({ enum: WorkerConcernStatus })
  status: WorkerConcernStatus;

  @ApiPropertyOptional()
  response?: string | null;
}

export class WorkerConcernStatusCountsDto {
  @ApiProperty()
  submitted: number;

  @ApiProperty()
  under_review: number;

  @ApiProperty()
  responded: number;

  @ApiProperty()
  closed: number;
}

export class WorkerConcernListResponseDto {
  @ApiProperty({ type: [WorkerConcernSummaryDto] })
  data: WorkerConcernSummaryDto[];

  @ApiProperty()
  currentPage: number;

  @ApiProperty()
  perPage: number;

  @ApiProperty()
  totalCount: number;

  @ApiProperty({ type: WorkerConcernStatusCountsDto })
  statusCounts: WorkerConcernStatusCountsDto;
}

export class WorkerConcernMyListResponseDto {
  @ApiProperty({ type: [WorkerConcernSummaryDto] })
  data: WorkerConcernSummaryDto[];
}

export class WorkerConcernSettingsResponseDto {
  @ApiProperty()
  handlingTeamId: number;
}

export class WorkerConcernIdResponseDto {
  @ApiProperty()
  id: string;
}

export class CatalogErrorResponseDto {
  @ApiProperty()
  key: string;

  @ApiProperty()
  message: string;
}