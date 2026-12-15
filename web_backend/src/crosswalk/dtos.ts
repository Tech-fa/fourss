import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  CrosswalkOrigin,
  CrosswalkRelation,
} from './entities/clause-crosswalk.entity';
import { CorEquivalencyDocumentKind } from './entities/cor-equivalency-document.entity';
import { StandardTransitionStatus } from './entities/standard-transition.entity';
import { TransitionItemDecision } from './entities/standard-transition-item.entity';
import { TransitionReportRow } from './transition';

export class CrosswalkQueryDto {
  @ApiProperty({ description: 'Source standard version id.' })
  @IsUUID()
  sourceVersionId: string;

  @ApiProperty({ description: 'Target standard version id.' })
  @IsUUID()
  targetVersionId: string;
}

export class CreateCrosswalkDto {
  @ApiProperty()
  @IsUUID()
  sourceClauseId: string;

  @ApiProperty()
  @IsUUID()
  targetClauseId: string;

  @ApiProperty({ enum: CrosswalkRelation })
  @IsEnum(CrosswalkRelation)
  relation: CrosswalkRelation;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string;
}

export class UpdateCrosswalkDto {
  @ApiPropertyOptional({ enum: CrosswalkRelation })
  @IsOptional()
  @IsEnum(CrosswalkRelation)
  relation?: CrosswalkRelation;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string | null;
}

export class CrosswalkResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  sourceClauseId: string;

  @ApiProperty()
  sourceNumber: string;

  @ApiProperty()
  sourceTitle: string;

  @ApiProperty()
  targetClauseId: string;

  @ApiProperty()
  targetNumber: string;

  @ApiProperty()
  targetTitle: string;

  @ApiProperty({ enum: CrosswalkRelation })
  relation: CrosswalkRelation;

  @ApiPropertyOptional()
  note: string | null;

  @ApiProperty({ enum: CrosswalkOrigin })
  origin: CrosswalkOrigin;

  @ApiProperty()
  createdAt: number;

  @ApiProperty()
  updatedAt: number;
}

export class CrosswalkMappedClauseDto {
  @ApiProperty()
  clauseId: string;

  @ApiProperty()
  number: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ enum: CrosswalkRelation })
  relation: CrosswalkRelation;

  @ApiProperty()
  crosswalkId: string;
}

export class CrosswalkImportRowErrorDto {
  @ApiProperty()
  row: number;

  @ApiProperty()
  reason: string;
}

export class CrosswalkImportResultDto {
  @ApiProperty({ type: CrosswalkResponseDto, isArray: true })
  created: CrosswalkResponseDto[];

  @ApiProperty({ type: CrosswalkImportRowErrorDto, isArray: true })
  skipped: CrosswalkImportRowErrorDto[];

  @ApiProperty({ type: CrosswalkImportRowErrorDto, isArray: true })
  errors: CrosswalkImportRowErrorDto[];
}

export class CrosswalkImportBodyDto {
  @ApiProperty({ description: 'Source standard version id for CSV columns.' })
  @IsUUID()
  sourceVersionId: string;

  @ApiProperty({ description: 'Target standard version id for CSV columns.' })
  @IsUUID()
  targetVersionId: string;
}

export class TransitionVersionQueryDto {
  @ApiProperty({ description: 'From standard version id.' })
  @IsUUID()
  fromVersionId: string;
}

export class TransitionReportDto {
  @ApiProperty()
  fromVersionId: string;

  @ApiProperty()
  toVersionId: string;

  @ApiProperty()
  fromVersionLabel: string;

  @ApiProperty()
  toVersionLabel: string;

  @ApiProperty({ isArray: true })
  rows: TransitionReportRow[];
}

export class CreateTransitionDto {
  @ApiProperty()
  @IsUUID()
  fromVersionId: string;

  @ApiProperty()
  @IsUUID()
  toVersionId: string;
}

export class RemapTransitionItemDto {
  @ApiProperty({ description: 'New clause id in the target version.' })
  @IsUUID()
  newClauseId: string;
}

export class DismissTransitionItemDto {
  @ApiProperty({ description: 'Reason the references need no remap.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  note: string;
}

export class TransitionItemResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  oldClauseId: string;

  @ApiProperty()
  oldNumber: string;

  @ApiProperty()
  oldTitle: string;

  @ApiPropertyOptional()
  suggestedClauseId: string | null;

  @ApiPropertyOptional()
  suggestedNumber: string | null;

  @ApiPropertyOptional()
  newClauseId: string | null;

  @ApiPropertyOptional()
  newNumber: string | null;

  @ApiProperty()
  classification: string;

  @ApiProperty()
  referenceCounts: Record<string, number>;

  @ApiProperty({ enum: TransitionItemDecision })
  decision: TransitionItemDecision;

  @ApiPropertyOptional()
  note: string | null;

  @ApiPropertyOptional()
  decidedById: string | null;

  @ApiPropertyOptional()
  decidedAt: number | null;
}

export class TransitionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  fromVersionId: string;

  @ApiProperty()
  toVersionId: string;

  @ApiProperty({ enum: StandardTransitionStatus })
  status: StandardTransitionStatus;

  @ApiProperty()
  createdAt: number;

  @ApiProperty()
  updatedAt: number;

  @ApiProperty({ type: TransitionItemResponseDto, isArray: true })
  items: TransitionItemResponseDto[];
}

export class BulkRemapResultDto {
  @ApiProperty()
  remapped: number;
}

export class CreateCorEquivalencyDocumentDto {
  @ApiProperty({ enum: CorEquivalencyDocumentKind })
  @IsEnum(CorEquivalencyDocumentKind)
  kind: CorEquivalencyDocumentKind;

  @ApiProperty()
  @IsUUID()
  documentId: string;

  @ApiPropertyOptional()
  @IsOptional()
  coversOntario?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  issuedOn?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  expiresOn?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string | null;
}

export class UpdateCorEquivalencyDocumentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  documentId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  coversOntario?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  issuedOn?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  expiresOn?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string | null;
}

export class CorEquivalencyDocumentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: CorEquivalencyDocumentKind })
  kind: CorEquivalencyDocumentKind;

  @ApiProperty()
  documentId: string;

  @ApiProperty()
  documentTitle: string;

  @ApiProperty()
  coversOntario: boolean;

  @ApiPropertyOptional()
  issuedOn: number | null;

  @ApiPropertyOptional()
  expiresOn: number | null;

  @ApiPropertyOptional()
  note: string | null;

  @ApiProperty()
  createdAt: number;

  @ApiProperty()
  updatedAt: number;
}

export class CorEquivalencySlotDto {
  @ApiProperty({ enum: CorEquivalencyDocumentKind })
  kind: CorEquivalencyDocumentKind;

  @ApiProperty({
    enum: ['complete', 'missing', 'expired', 'not_ontario'],
  })
  status: string;

  @ApiPropertyOptional({ type: CorEquivalencyDocumentResponseDto })
  document: CorEquivalencyDocumentResponseDto | null;
}

export class CorEquivalencyOverviewDto {
  @ApiProperty({ type: CorEquivalencySlotDto, isArray: true })
  slots: CorEquivalencySlotDto[];
}