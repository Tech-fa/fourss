import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export class EvidenceBinderSummaryQueryDto {
  @ApiProperty({ description: 'Standard version id.' })
  @IsString()
  standardVersionId: string;

  @ApiPropertyOptional({ description: 'Return only stale clauses.' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  staleOnly?: boolean;

  @ApiPropertyOptional({ description: 'Return only clauses without an owner.' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  withoutOwner?: boolean;
}

export class BinderOwnerDto {
  @ApiProperty()
  userId: string;

  @ApiProperty()
  name: string;
}

export class BinderAuditResultDto {
  @ApiProperty({ example: 'minor_nc' })
  gradeCode: string;

  @ApiProperty()
  auditInstanceId: string;

  @ApiProperty({ description: 'Audit instance end date (ms).' })
  endDate: number;
}

export class EvidenceBinderSummaryRowDto {
  @ApiProperty()
  clauseId: string;

  @ApiProperty()
  number: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  kind: string;

  @ApiProperty()
  depth: number;

  @ApiProperty()
  parentId: string | null;

  @ApiProperty()
  applicable: boolean;

  @ApiPropertyOptional({ type: BinderOwnerDto, nullable: true })
  owner: BinderOwnerDto | null;

  @ApiProperty()
  controllingDocumentCount: number;

  @ApiProperty()
  recordCount: number;

  @ApiPropertyOptional({ nullable: true })
  latestRecordDate: number | null;

  @ApiProperty({ type: BinderAuditResultDto })
  latestInternalAuditResult: BinderAuditResultDto;

  @ApiPropertyOptional({ nullable: true })
  openNonconformityCount: number | null;

  @ApiProperty()
  stale: boolean;

  @ApiProperty()
  candidateCount: number;
}

export class EvidenceBinderSummaryDto {
  @ApiProperty({ type: EvidenceBinderSummaryRowDto, isArray: true })
  rows: EvidenceBinderSummaryRowDto[];

  @ApiProperty()
  staleMonths: number;

  @ApiProperty({
    description: 'True when a ClauseFindingsProvider is registered.',
  })
  openNonconformitiesAvailable: boolean;
}

export class BinderControllingDocumentDto {
  @ApiProperty()
  linkId: string;

  @ApiProperty()
  recordType: string;

  @ApiProperty()
  documentCode: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  versionLabel: string;

  @ApiProperty()
  status: string;

  @ApiPropertyOptional({ nullable: true })
  nextReviewDate: number | null;

  @ApiProperty()
  href: string;
}

export class BinderRecordDto {
  @ApiProperty()
  linkId: string;

  @ApiProperty()
  recordType: string;

  @ApiProperty()
  title: string;

  @ApiPropertyOptional({ nullable: true })
  date: number | null;

  @ApiProperty()
  href: string;
}

export class BinderOpenNcDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  status: string;
}

export class BinderCandidateDto {
  @ApiProperty()
  linkId: string;

  @ApiProperty()
  recordType: string;

  @ApiProperty()
  title: string;

  @ApiPropertyOptional({ nullable: true })
  date: number | null;

  @ApiProperty()
  sourceClauseNumber: string;

  @ApiProperty()
  crosswalkRelation: string;

  @ApiProperty()
  href: string;
}

export class EvidenceBinderClauseDetailDto {
  @ApiProperty()
  clauseId: string;

  @ApiProperty()
  number: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  applicable: boolean;

  @ApiPropertyOptional({ type: BinderOwnerDto, nullable: true })
  owner: BinderOwnerDto | null;

  @ApiProperty({ type: BinderControllingDocumentDto, isArray: true })
  controllingDocuments: BinderControllingDocumentDto[];

  @ApiProperty({ type: BinderRecordDto, isArray: true })
  records: BinderRecordDto[];

  @ApiProperty({ type: BinderAuditResultDto })
  latestInternalAuditResult: BinderAuditResultDto;

  @ApiPropertyOptional({ type: BinderOpenNcDto, isArray: true, nullable: true })
  openNonconformities: BinderOpenNcDto[] | null;

  @ApiProperty()
  stale: boolean;

  @ApiProperty({ type: BinderCandidateDto, isArray: true })
  candidates: BinderCandidateDto[];
}

export class SetClauseOwnerDto {
  @ApiProperty()
  @IsString()
  userId: string;
}

export class DismissCandidateDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class EvidenceBinderSettingsDto {
  @ApiProperty({ minimum: 1, maximum: 60 })
  staleMonths: number;
}

export class UpdateEvidenceBinderSettingsDto {
  @ApiProperty({ minimum: 1, maximum: 60 })
  @IsInt()
  @Min(1)
  @Max(60)
  staleMonths: number;
}