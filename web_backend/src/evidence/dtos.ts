import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEmpty,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { EvidenceLinkSource } from './entities/clause-evidence-link.entity';

export class EvidenceLinksQueryDto {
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
  @IsUUID()
  clauseId?: string;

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

export class CreateEvidenceLinksDto {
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

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('4', { each: true })
  clauseIds: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string;

  @ValidateIf((o) => 'source' in o && o.source !== undefined)
  @IsEmpty({ message: 'source must not be sent in the request body' })
  source?: unknown;
}

export class UpdateEvidenceLinkNoteDto {
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string | null;
}

export class PinEvidenceLinkDto {
  @ApiPropertyOptional({ nullable: true, description: 'Null unpins (follow current version).' })
  @IsOptional()
  @IsString()
  recordVersionId?: string | null;
}

export class CreateEvidenceRuleDto {
  @ApiProperty()
  @IsString()
  recordType: string;

  @ApiProperty()
  @IsUUID()
  clauseId: string;
}

export class UpdateEvidenceRuleDto {
  @ApiProperty()
  @IsBoolean()
  enabled: boolean;
}

export class ResolvedEvidenceVersionDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  label: string;

  @ApiProperty()
  pinned: boolean;
}

export class EvidenceLinkResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  clauseId: string;

  @ApiProperty()
  clauseNumber: string;

  @ApiProperty()
  clauseTitle: string;

  @ApiProperty()
  standardVersionId: string;

  @ApiProperty()
  standardVersionLabel: string;

  @ApiProperty()
  recordType: string;

  @ApiProperty()
  recordId: string;

  @ApiPropertyOptional({ nullable: true })
  recordVersionId: string | null;

  @ApiProperty({ enum: EvidenceLinkSource })
  source: EvidenceLinkSource;

  @ApiPropertyOptional({ nullable: true })
  ruleId: string | null;

  @ApiPropertyOptional({ nullable: true })
  note: string | null;

  @ApiPropertyOptional({ type: ResolvedEvidenceVersionDto, nullable: true })
  resolvedVersion: ResolvedEvidenceVersionDto | null;

  @ApiPropertyOptional()
  recordTitle?: string | null;

  @ApiPropertyOptional()
  recordLink?: string;

  @ApiProperty()
  clauseApplicable: boolean;
}

export class EvidenceLinksPageDto {
  @ApiProperty({ type: [EvidenceLinkResponseDto] })
  items: EvidenceLinkResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  perPage: number;
}

export class EvidenceRuleResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  recordType: string;

  @ApiProperty()
  clauseId: string;

  @ApiProperty()
  clauseNumber: string;

  @ApiProperty()
  clauseTitle: string;

  @ApiProperty()
  standardVersionLabel: string;

  @ApiProperty()
  enabled: boolean;

  @ApiProperty()
  seeded: boolean;
}

export class EvidenceRecordTypeDto {
  @ApiProperty()
  type: string;

  @ApiProperty({ type: [String] })
  defaultClauses: string[];

  @ApiProperty()
  permissionSubject: string;
}