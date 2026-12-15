import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  ContextIssueCategory,
  ContextIssueEffect,
  ContextIssueKind,
  ContextIssueType,
  ContextRegisterStatus,
} from './entities/context-issue.entity';
import {
  OrganizationRiskComplexity,
  type OrganizationShift,
  type WsibRateGroup,
} from './entities/organization-profile.entity';
import type { ScopeExclusion } from './entities/ohs-scope.entity';
import {
  InterestedPartyCategory,
  InterestedPartyType,
  LegalRequirementStatus,
} from './entities/interested-party.entity';

export class WsibRateGroupDto implements WsibRateGroup {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  number: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description: string;
}

export class OrganizationShiftDto implements OrganizationShift {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: '08:00' })
  @IsString()
  @IsNotEmpty()
  startTime: string;

  @ApiProperty({ example: '17:00' })
  @IsString()
  @IsNotEmpty()
  endTime: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  days: string[];

  @ApiProperty()
  @IsInt()
  @Min(0)
  workers: number;
}

export class UpdateOrganizationProfileDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  legalName: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  operatingName?: string | null;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(12)
  wsibFirmNumber?: string | null;

  @ApiPropertyOptional({ type: [WsibRateGroupDto] })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => WsibRateGroupDto)
  wsibRateGroups?: WsibRateGroupDto[] | null;

  @ApiPropertyOptional()
  @IsInt()
  @Min(0)
  @IsOptional()
  effectiveHeadcount?: number | null;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  headcountAsOf?: number | null;

  @ApiPropertyOptional({ type: [OrganizationShiftDto] })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => OrganizationShiftDto)
  shifts?: OrganizationShiftDto[] | null;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  sector?: string | null;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(10)
  naicsCode?: string | null;

  @ApiPropertyOptional({ enum: OrganizationRiskComplexity })
  @IsEnum(OrganizationRiskComplexity)
  @IsOptional()
  riskComplexity?: OrganizationRiskComplexity | null;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  mainContactUserId?: string | null;
}

export class ActiveSiteSummaryDto {
  id: string;
  name: string;
  code: string | null;
}

export class OrganizationProfileResponseDto {
  id: string;
  legalName: string;
  operatingName: string | null;
  wsibFirmNumber: string | null;
  wsibRateGroups: WsibRateGroup[] | null;
  effectiveHeadcount: number | null;
  headcountAsOf: number | null;
  shifts: OrganizationShift[] | null;
  sector: string | null;
  naicsCode: string | null;
  riskComplexity: OrganizationRiskComplexity | null;
  mainContactUserId: string | null;
  activeSites: ActiveSiteSummaryDto[];
  updatedAt: number;
}

export class ScopeExclusionDto implements ScopeExclusion {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  justification: string;
}

export class UpdateOhsScopeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  statement: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  activities: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  boundaries?: string | null;

  @ApiPropertyOptional({ type: [ScopeExclusionDto] })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ScopeExclusionDto)
  exclusions?: ScopeExclusionDto[] | null;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  documentId?: string | null;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  siteIds: string[];
}

export class PublishedDocumentVersionDto {
  id: string;
  versionNumber: number;
}

export class OhsScopeResponseDto {
  id: string;
  statement: string;
  activities: string;
  boundaries: string | null;
  exclusions: ScopeExclusion[] | null;
  documentId: string | null;
  siteIds: string[];
  publishedVersion: PublishedDocumentVersionDto | null;
  noPublishedVersion: boolean;
  updatedAt: number;
}

export class ContextIssueFilterDto {
  @IsString()
  @IsOptional()
  search?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  teamId?: number;

  @IsEnum(ContextIssueKind)
  @IsOptional()
  kind?: ContextIssueKind;

  @IsEnum(ContextRegisterStatus)
  @IsOptional()
  status?: ContextRegisterStatus;
}

export class CreateContextIssueDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  teamId: number;

  @IsEnum(ContextIssueKind)
  kind: ContextIssueKind;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsEnum(ContextIssueType)
  @IsOptional()
  issueType?: ContextIssueType | null;

  @IsEnum(ContextIssueCategory)
  @IsOptional()
  category?: ContextIssueCategory | null;

  @IsEnum(ContextIssueEffect)
  @IsOptional()
  effect?: ContextIssueEffect | null;

  @IsBoolean()
  @IsOptional()
  climateRelevant?: boolean | null;

  @IsString()
  @IsNotEmpty()
  ownerId: string;

  @IsNumber()
  reviewDate: number;

  @IsEnum(ContextRegisterStatus)
  @IsOptional()
  status?: ContextRegisterStatus;
}

export class UpdateContextIssueDto extends CreateContextIssueDto {}

export class UserRefDto {
  id: string;
  fname?: string;
  lname?: string;
}

export class ContextIssueResponseDto {
  id: string;
  teamId: number;
  kind: ContextIssueKind;
  title: string;
  description: string;
  issueType: ContextIssueType | null;
  category: ContextIssueCategory | null;
  effect: ContextIssueEffect | null;
  climateRelevant: boolean | null;
  ownerId: string;
  owner?: UserRefDto;
  reviewDate: number;
  status: ContextRegisterStatus;
  createdById: string;
  createdAt: number;
  updatedAt: number;
}

export class InterestedPartyFilterDto {
  @IsString()
  @IsOptional()
  search?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  teamId?: number;

  @IsEnum(ContextRegisterStatus)
  @IsOptional()
  status?: ContextRegisterStatus;
}

export class CreateInterestedPartyDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  teamId: number;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEnum(InterestedPartyType)
  partyType: InterestedPartyType;

  @IsEnum(InterestedPartyCategory)
  category: InterestedPartyCategory;

  @IsString()
  @IsNotEmpty()
  needsExpectations: string;

  @IsEnum(LegalRequirementStatus)
  legalRequirement: LegalRequirementStatus;

  @IsString()
  @IsOptional()
  howAddressed?: string | null;

  @IsString()
  @IsNotEmpty()
  ownerId: string;

  @IsNumber()
  reviewDate: number;

  @IsEnum(ContextRegisterStatus)
  @IsOptional()
  status?: ContextRegisterStatus;
}

export class UpdateInterestedPartyDto extends CreateInterestedPartyDto {}

export class InterestedPartyResponseDto {
  id: string;
  teamId: number;
  name: string;
  partyType: InterestedPartyType;
  category: InterestedPartyCategory;
  needsExpectations: string;
  legalRequirement: LegalRequirementStatus;
  howAddressed: string | null;
  ownerId: string;
  owner?: UserRefDto;
  reviewDate: number;
  status: ContextRegisterStatus;
  createdById: string;
  createdAt: number;
  updatedAt: number;
}

export class ContextRecordRefDto {
  id: string;
  name: string;
}