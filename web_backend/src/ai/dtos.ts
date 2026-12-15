import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { AiFeatureKey } from './ai-features';
import { AiCitationSourceType } from './entities/ai-citation.entity';

export class AiStatusResponseDto {
  @ApiProperty()
  envLocked: boolean;

  @ApiProperty()
  agent_helper: boolean;

  @ApiProperty()
  document_text: boolean;

  @ApiProperty()
  clause_suggestions: boolean;

  @ApiProperty()
  readiness_scan: boolean;
}

export class AiSettingsResponseDto {
  @ApiProperty()
  enabled: boolean;

  @ApiProperty({ type: [String], enum: AiFeatureKey })
  disabledFeatures: AiFeatureKey[];

  @ApiProperty()
  envLocked: boolean;

  @ApiProperty()
  crossBorderAcknowledged: boolean;

  @ApiPropertyOptional()
  crossBorderAcknowledgedBy: string | null;

  @ApiPropertyOptional()
  crossBorderAcknowledgedAt: number | null;
}

export class UpdateAiSettingsDto {
  @ApiProperty()
  @IsBoolean()
  enabled: boolean;

  @ApiProperty({ type: [String], enum: AiFeatureKey })
  @IsArray()
  disabledFeatures: AiFeatureKey[];

  @ApiPropertyOptional({
    description:
      'Record or clear cross-border AI acknowledgement when Canadian residency applies.',
  })
  @IsOptional()
  @IsBoolean()
  crossBorderAcknowledged?: boolean;
}

export class AiCallLogsQueryDto {
  @ApiPropertyOptional({ enum: AiFeatureKey })
  @IsOptional()
  @IsEnum(AiFeatureKey)
  feature?: AiFeatureKey;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  model?: string;

  @ApiPropertyOptional({ description: 'Start of called_at range (ms epoch).' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  from?: number;

  @ApiPropertyOptional({ description: 'End of called_at range (ms epoch).' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  to?: number;

  @ApiPropertyOptional({ default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 50 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  perPage: number = 50;
}

export class AiCallLogItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: AiFeatureKey })
  feature: AiFeatureKey;

  @ApiPropertyOptional()
  userId: string | null;

  @ApiProperty()
  model: string;

  @ApiPropertyOptional()
  client: string | null;

  @ApiProperty()
  httpMethod: string;

  @ApiProperty()
  route: string;

  @ApiPropertyOptional()
  recordType: string | null;

  @ApiPropertyOptional()
  recordId: string | null;

  @ApiProperty()
  outcome: string;

  @ApiProperty()
  statusCode: number;

  @ApiProperty()
  durationMs: number;

  @ApiProperty()
  calledAt: number;
}

export class AiCallLogsPageDto {
  @ApiProperty({ type: [AiCallLogItemDto] })
  items: AiCallLogItemDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  perPage: number;
}

export class RecordContextPageDto {
  @ApiProperty()
  number: number;

  @ApiProperty()
  text: string;
}

export class RecordContextAttachmentDto {
  @ApiProperty()
  fileId: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  text: string;
}

export class CandidateClauseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  number: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  kind: string;

  @ApiProperty()
  standardKey: string;

  @ApiProperty()
  versionLabel: string;
}

export class RecordContextResponseDto {
  @ApiProperty()
  recordType: string;

  @ApiProperty()
  recordId: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  text: string;

  @ApiPropertyOptional()
  versionId?: string;

  @ApiPropertyOptional({ type: [RecordContextPageDto] })
  pages?: RecordContextPageDto[];

  @ApiProperty({ type: [RecordContextAttachmentDto] })
  attachments: RecordContextAttachmentDto[];

  @ApiProperty({ type: [CandidateClauseDto] })
  candidateClauses: CandidateClauseDto[];
}

export class AiCitationDto {
  @ApiProperty({ enum: AiCitationSourceType })
  @IsEnum(AiCitationSourceType)
  sourceType: AiCitationSourceType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  documentId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  documentVersionId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  recordType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  recordId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fileId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiProperty()
  @IsString()
  @MaxLength(1000)
  passage: string;
}

export class ClauseSuggestionInputDto {
  @ApiProperty()
  @IsUUID()
  clauseId: string;

  @ApiProperty()
  @IsString()
  @MaxLength(8000)
  rationale: string;

  @ApiProperty({ type: AiCitationDto })
  @ValidateNested()
  @Type(() => AiCitationDto)
  citation: AiCitationDto;
}

export class CreateClauseSuggestionsDto {
  @ApiProperty()
  @IsString()
  recordType: string;

  @ApiProperty()
  @IsString()
  recordId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  recordVersionId?: string;

  @ApiProperty({ type: [ClauseSuggestionInputDto] })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ClauseSuggestionInputDto)
  suggestions: ClauseSuggestionInputDto[];
}

export class ClauseSuggestionDecisionDto {
  @ApiProperty({ enum: ['accepted', 'rejected'] })
  @IsString()
  decision: 'accepted' | 'rejected';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  rejectReason?: string;
}

export class ClauseSuggestionCitationDto {
  @ApiProperty()
  passage: string;

  @ApiPropertyOptional()
  page: number | null;

  @ApiProperty()
  sourceType: string;
}

export class ClauseSuggestionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  recordType: string;

  @ApiProperty()
  recordId: string;

  @ApiProperty()
  clauseId: string;

  @ApiProperty()
  clauseNumber: string;

  @ApiProperty()
  clauseTitle: string;

  @ApiProperty()
  rationale: string;

  @ApiProperty()
  status: string;

  @ApiPropertyOptional()
  rejectReason: string | null;

  @ApiProperty({ type: ClauseSuggestionCitationDto })
  citation: ClauseSuggestionCitationDto;

  @ApiPropertyOptional()
  evidenceLinkId: string | null;
}

export class ReindexPdfsResponseDto {
  @ApiProperty()
  queued: number;
}