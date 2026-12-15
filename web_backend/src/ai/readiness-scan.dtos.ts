import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  AiGapFindingAspect,
  AiGapFindingStatus,
} from './entities/ai-gap-finding.entity';
import { AiReadinessScanStatus } from './entities/ai-readiness-scan.entity';
import { AiCitationSourceType } from './entities/ai-citation.entity';

export class CreateReadinessScanDto {
  @ApiProperty({ example: 'ISO 45001 readiness – Acme Corp' })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  title: string;

  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  teamId: number;

  @ApiProperty()
  @IsUUID()
  templateId: string;

  @ApiProperty()
  @IsUUID()
  standardVersionId: string;

  @ApiProperty({ type: [String], description: 'Document ids the agent should read.' })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  sourceDocumentIds: string[];
}

export class ReadinessScanListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  teamId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  gapAssessmentId?: string;
}

export class ReadinessFindingCitationInputDto {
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
  @Type(() => Number)
  @IsInt()
  page?: number | null;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  passage: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  recordType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  recordId?: string;
}

export class ReadinessFindingInputDto {
  @ApiProperty()
  @IsUUID()
  gapItemId: string;

  @ApiProperty({ enum: AiGapFindingAspect })
  @IsEnum(AiGapFindingAspect)
  aspect: AiGapFindingAspect;

  @ApiProperty({ description: 'Scale level key from the template.' })
  @IsString()
  @MaxLength(64)
  proposedResult: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  findingText: string;

  @ApiPropertyOptional({ type: [ReadinessFindingCitationInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReadinessFindingCitationInputDto)
  citations?: ReadinessFindingCitationInputDto[];

  @ApiPropertyOptional({
    type: [String],
    description: 'Required when proposed result is the lowest scale value and citations are omitted.',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  searchedSourceIds?: string[];
}

export class PostReadinessFindingsDto {
  @ApiProperty({ type: [ReadinessFindingInputDto] })
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ReadinessFindingInputDto)
  findings: ReadinessFindingInputDto[];
}

export class GapFindingDecisionDto {
  @ApiProperty({ enum: ['accepted', 'rejected'] })
  @IsString()
  decision: 'accepted' | 'rejected';
}

export class ReadinessScanSummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  gapAssessmentId: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ enum: AiReadinessScanStatus })
  status: AiReadinessScanStatus;

  @ApiProperty()
  teamId: number;

  @ApiProperty()
  standardVersionId: string;

  @ApiProperty({ type: [String] })
  sourceDocumentIds: string[];

  @ApiPropertyOptional()
  model: string | null;

  @ApiProperty()
  createdAt: number;

  @ApiPropertyOptional()
  findingsPending?: number;

  @ApiPropertyOptional()
  findingsAccepted?: number;

  @ApiPropertyOptional()
  findingsRejected?: number;

  @ApiPropertyOptional()
  sourcesReadable?: number;
}

export class ReadinessSourceContextDto {
  @ApiProperty()
  documentId: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  readable: boolean;

  @ApiPropertyOptional()
  indexStatus: string | null;

  @ApiPropertyOptional()
  pageCount: number | null;

  @ApiPropertyOptional()
  sourceKind: string | null;
}

export class ReadinessScaleLevelDto {
  @ApiProperty()
  key: string;

  @ApiProperty()
  label: string;

  @ApiProperty()
  value: number;

  @ApiProperty()
  isNotApplicable: boolean;
}

export class ReadinessGapItemContextDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  clauseId: string;

  @ApiProperty()
  clauseNumber: string;

  @ApiProperty()
  clauseTitle: string;

  @ApiProperty()
  questionText: string;

  @ApiPropertyOptional()
  notApplicableJustification: string | null;
}

export class ReadinessScanContextDto {
  @ApiProperty()
  scanId: string;

  @ApiProperty()
  gapAssessmentId: string;

  @ApiProperty({ enum: AiReadinessScanStatus })
  status: AiReadinessScanStatus;

  @ApiProperty({ type: [ReadinessSourceContextDto] })
  sources: ReadinessSourceContextDto[];

  @ApiProperty({ type: [ReadinessGapItemContextDto] })
  items: ReadinessGapItemContextDto[];

  @ApiProperty({ type: [ReadinessScaleLevelDto] })
  documentedScale: ReadinessScaleLevelDto[];

  @ApiProperty({ type: [ReadinessScaleLevelDto] })
  implementedScale: ReadinessScaleLevelDto[];

  @ApiProperty()
  implementedWindowStart: number;

  @ApiProperty()
  implementedWindowEnd: number;
}

export class ReadinessFindingCitationDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: AiCitationSourceType })
  sourceType: AiCitationSourceType;

  @ApiPropertyOptional()
  documentId: string | null;

  @ApiPropertyOptional()
  documentTitle: string | null;

  @ApiPropertyOptional()
  page: number | null;

  @ApiProperty()
  passage: string;

  @ApiPropertyOptional()
  recordType: string | null;

  @ApiPropertyOptional()
  recordId: string | null;
}

export class ReadinessFindingDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  gapItemId: string;

  @ApiProperty()
  clauseId: string;

  @ApiProperty({ enum: AiGapFindingAspect })
  aspect: AiGapFindingAspect;

  @ApiProperty()
  proposedResult: string;

  @ApiProperty()
  findingText: string;

  @ApiProperty({ enum: AiGapFindingStatus })
  status: AiGapFindingStatus;

  @ApiPropertyOptional({ type: [String] })
  searchedSourceIds: string[] | null;

  @ApiProperty({ type: [ReadinessFindingCitationDto] })
  citations: ReadinessFindingCitationDto[];
}

export class ReadinessScanDetailDto extends ReadinessScanSummaryDto {
  @ApiProperty({ type: [ReadinessFindingDto] })
  findings: ReadinessFindingDto[];
}