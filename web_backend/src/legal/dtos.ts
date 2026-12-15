import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  LegalInstrumentType,
  LegalJurisdiction,
} from './entities/legal-instrument.entity';
import { LegalApplicability } from './entities/legal-requirement.entity';

export class CreateLegalInstrumentDto {
  @ApiProperty({ enum: LegalJurisdiction })
  @IsEnum(LegalJurisdiction)
  jurisdiction: LegalJurisdiction;

  @ApiProperty({ enum: LegalInstrumentType })
  @IsEnum(LegalInstrumentType)
  instrumentType: LegalInstrumentType;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  citation: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(255)
  issuer?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(1000)
  sourceUrl?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(100)
  versionLabel?: string;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  effectiveDate?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateLegalInstrumentDto {
  @ApiPropertyOptional({ enum: LegalJurisdiction })
  @IsEnum(LegalJurisdiction)
  @IsOptional()
  jurisdiction?: LegalJurisdiction;

  @ApiPropertyOptional({ enum: LegalInstrumentType })
  @IsEnum(LegalInstrumentType)
  @IsOptional()
  instrumentType?: LegalInstrumentType;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(255)
  citation?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(255)
  issuer?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(1000)
  sourceUrl?: string | null;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(100)
  versionLabel?: string | null;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  effectiveDate?: number | null;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string | null;
}

export class LegalInstrumentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: LegalJurisdiction })
  jurisdiction: LegalJurisdiction;

  @ApiProperty({ enum: LegalInstrumentType })
  instrumentType: LegalInstrumentType;

  @ApiProperty()
  title: string;

  @ApiProperty()
  citation: string;

  @ApiPropertyOptional()
  issuer?: string | null;

  @ApiPropertyOptional()
  sourceUrl?: string | null;

  @ApiPropertyOptional()
  versionLabel?: string | null;

  @ApiPropertyOptional()
  effectiveDate?: number | null;

  @ApiPropertyOptional()
  notes?: string | null;

  @ApiPropertyOptional()
  requirementCount?: number;

  @ApiPropertyOptional()
  visibleRequirementCount?: number;
}

export class RequirementSiteInputDto {
  @ApiProperty()
  @IsUUID()
  siteId: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  siteAreaId?: string | null;
}

export class CreateLegalRequirementDto {
  @ApiProperty()
  @IsUUID()
  instrumentId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  section: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  summary: string;

  @ApiProperty()
  @IsUUID()
  topicId: string;

  @ApiProperty({ enum: LegalApplicability })
  @IsEnum(LegalApplicability)
  applicability: LegalApplicability;

  @ApiPropertyOptional()
  @ValidateIf(
    (o: CreateLegalRequirementDto) =>
      o.applicability === LegalApplicability.PARTLY ||
      o.applicability === LegalApplicability.NOT_APPLICABLE,
  )
  @IsString()
  @IsNotEmpty()
  applicabilityRationale?: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  allSites?: boolean;

  @ApiPropertyOptional({ type: [RequirementSiteInputDto] })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => RequirementSiteInputDto)
  sites?: RequirementSiteInputDto[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsOptional()
  @IsUUID('4', { each: true })
  jobRoleIds?: string[];

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  ownerId: string;

  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  teamId: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  complianceMethod?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  evidenceExpected?: string;
}

export class UpdateLegalRequirementDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(100)
  section?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  summary?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  topicId?: string;

  @ApiPropertyOptional({ enum: LegalApplicability })
  @IsEnum(LegalApplicability)
  @IsOptional()
  applicability?: LegalApplicability;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  applicabilityRationale?: string | null;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  allSites?: boolean;

  @ApiPropertyOptional({ type: [RequirementSiteInputDto] })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => RequirementSiteInputDto)
  sites?: RequirementSiteInputDto[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsOptional()
  @IsUUID('4', { each: true })
  jobRoleIds?: string[];

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  ownerId?: string;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  teamId?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  complianceMethod?: string | null;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  evidenceExpected?: string | null;
}

export class LegalRequirementListQueryDto {
  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  instrumentId?: string;

  @ApiPropertyOptional({ enum: LegalJurisdiction })
  @IsEnum(LegalJurisdiction)
  @IsOptional()
  jurisdiction?: LegalJurisdiction;

  @ApiPropertyOptional({ enum: LegalInstrumentType })
  @IsEnum(LegalInstrumentType)
  @IsOptional()
  instrumentType?: LegalInstrumentType;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  topicId?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  siteId?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  siteAreaId?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  jobRoleId?: string;

  @ApiPropertyOptional({ enum: LegalApplicability })
  @IsEnum(LegalApplicability)
  @IsOptional()
  applicability?: LegalApplicability;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  ownerId?: string;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  teamId?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  perPage?: number;
}

export class LegalTopicResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  sortOrder: number;
}

export class CreateLegalTopicDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  sortOrder?: number;
}

export class UpdateLegalTopicDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  sortOrder?: number;
}

export class LegalRequirementLinkInputDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  recordType: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  recordId: string;
}

export class ReplaceLegalRequirementLinksDto {
  @ApiProperty({ type: [LegalRequirementLinkInputDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LegalRequirementLinkInputDto)
  links: LegalRequirementLinkInputDto[];
}

export class ResolvedLegalLinkDto {
  @ApiProperty()
  recordType: string;

  @ApiProperty()
  recordId: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  link: string;
}

export class LegalRequirementLinksResponseDto {
  @ApiProperty({ type: [ResolvedLegalLinkDto] })
  links: ResolvedLegalLinkDto[];

  @ApiProperty()
  hiddenCount: number;
}

export class LegalRequirementByRecordQueryDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  recordType: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  recordId: string;
}

export class LegalRequirementSummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  section: string;

  @ApiProperty()
  summary: string;

  @ApiProperty()
  instrumentId: string;

  @ApiProperty()
  instrumentTitle: string;

  @ApiProperty()
  instrumentCitation: string;
}

export class LoadOntarioPackDto {
  @ApiProperty({
    type: [String],
    enum: ['industrial', 'construction'],
    description: 'Sectors to load in addition to rows tagged for all workplaces',
  })
  @IsArray()
  @IsIn(['industrial', 'construction'], { each: true })
  sectors: Array<'industrial' | 'construction'>;
}

export class LegalPackStatusDto {
  @ApiProperty()
  packId: string;

  @ApiProperty()
  packVersion: string;

  @ApiProperty({ type: [String] })
  sectors: string[];

  @ApiProperty()
  loaded: number;

  @ApiProperty()
  pending: number;

  @ApiProperty()
  accepted: number;

  @ApiProperty()
  rejected: number;
}

export class RejectLegalRequirementDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class PendingLegalRequirementDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  section: string;

  @ApiProperty()
  summary: string;

  @ApiProperty()
  sector: string | null;

  @ApiPropertyOptional()
  reviewNote: string | null;

  @ApiProperty()
  topicId: string;

  @ApiProperty()
  topicName: string;
}

export class PendingLegalRequirementsByInstrumentDto {
  @ApiProperty({ type: LegalInstrumentResponseDto })
  instrument: LegalInstrumentResponseDto;

  @ApiProperty({ type: [PendingLegalRequirementDto] })
  requirements: PendingLegalRequirementDto[];
}