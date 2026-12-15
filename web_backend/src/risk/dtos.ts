import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IdReferenceDTO } from '../common/pagination';
import { ExposedGroup, RiskActivityType, RiskStatus } from './entities/risk.entity';
import { HIERARCHY_LEVELS, type HierarchyLevel } from '../common/actions/hierarchy';
import { ReviewPeriod } from './entities/risk-setting.entity';
import { ImmediateActionStatus } from '../common/immediate-action.entity';

export class RiskFactorScaleDto {
  @IsString()
  @IsOptional()
  id?: string;

  @IsNumber()
  scale: number;

  @IsString()
  scaleName: string;
}

export class RiskFactorDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RiskFactorScaleDto)
  scales: RiskFactorScaleDto[];
}

export class RiskRangeDto {
  @IsString()
  @IsOptional()
  id?: string;

  @IsString()
  title: string;

  @IsString()
  colour: string;
}

export class RiskRangeScaleDto {
  @IsString()
  @IsOptional()
  id?: string;

  @ValidateNested()
  @Type(() => RiskRangeDto)
  range: RiskRangeDto;

  @IsNumber()
  min: number;

  @IsNumber()
  max: number;
}

export class RiskSettingTeamDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id: number;
}

export class CreateRiskSettingDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsEnum(ReviewPeriod)
  review: ReviewPeriod;

  @IsNumber()
  operationThreshold: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => IdReferenceDTO)
  riskFactorScales: (IdReferenceDTO & { factor: { weight: number } })[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RiskRangeScaleDto)
  riskRanges: RiskRangeScaleDto[];

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => RiskSettingTeamDto)
  teams?: RiskSettingTeamDto[];
}

export class RiskSettingDto extends CreateRiskSettingDto {
  @IsString()
  id: string;
}

export class ActivityTeamDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id: number;
}

export class ActivityDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ActivityTeamDto)
  teams?: ActivityTeamDto[];
}

export class CreateRiskTypeDto {
  @IsString()
  @IsNotEmpty()
  name: string;
}

export class UpdateRiskTypeDto {
  @IsString()
  @IsOptional()
  name?: string;
}

export class RiskTypeDto {
  id: string;
  name: string;
}

export class RiskAssessmentParticipantDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  nonManagerial?: boolean;
}

const EXPOSED_GROUPS = ['workers', 'contractors', 'visitors', 'public'] as const;
const RPN_STAGES = [
  'inherent',
  'current',
  'residual',
  'initial',
] as const;
const HIERARCHY_LEVELS_DTO = [
  'elimination',
  'substitution',
  'engineering',
  'administrative',
  'ppe',
] as const;

export class RiskAssessmentDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @ValidateNested()
  @Type(() => IdReferenceDTO)
  activity: IdReferenceDTO;

  @ValidateNested()
  @Type(() => IdReferenceDTO)
  riskSetting: IdReferenceDTO;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  teamId: number;

  @IsNumber()
  assessmentDate: number;

  @ValidateNested()
  @Type(() => IdReferenceDTO)
  @IsOptional()
  riskType?: IdReferenceDTO;

  @IsArray()
  @IsOptional()
  @IsUUID('4', { each: true })
  hazardIds?: string[];

  @ApiProperty()
  @IsUUID('4')
  @IsNotEmpty()
  siteId: string;

  @ApiPropertyOptional()
  @IsUUID('4')
  @IsOptional()
  siteAreaId?: string | null;

  @ApiPropertyOptional({ type: [RiskAssessmentParticipantDto] })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => RiskAssessmentParticipantDto)
  participants?: RiskAssessmentParticipantDto[];

  @IsUUID('4')
  @IsOptional()
  issueId?: string | null;

  @IsUUID('4')
  @IsOptional()
  interestedPartyId?: string | null;
}

export class RiskDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  causes: string[];

  @ApiProperty({ type: [String] })
  @IsArray()
  effects: string[];

  @ApiPropertyOptional({
    type: [String],
    enum: EXPOSED_GROUPS,
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsIn(EXPOSED_GROUPS, { each: true })
  @IsOptional()
  exposedGroups?: ExposedGroup[];

  @ApiPropertyOptional()
  @IsInt()
  @Min(0)
  @IsOptional()
  exposedCount?: number | null;

  @ApiPropertyOptional({ enum: RiskActivityType })
  @IsEnum(RiskActivityType)
  @IsOptional()
  activityType?: RiskActivityType;

  @ApiPropertyOptional()
  @IsUUID('4')
  @IsOptional()
  siteAreaId?: string | null;

  @ApiPropertyOptional()
  @IsUUID('4')
  @IsOptional()
  hazardId?: string | null;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  jobRoleIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  legalRequirementIds?: string[];
}

export class CreateRiskControlDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ enum: HIERARCHY_LEVELS_DTO })
  @IsIn(HIERARCHY_LEVELS_DTO)
  hierarchyLevel: HierarchyLevel;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  legalRequirementIds?: string[];
}

export class UpdateRiskControlDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ enum: HIERARCHY_LEVELS_DTO })
  @IsIn(HIERARCHY_LEVELS_DTO)
  @IsOptional()
  hierarchyLevel?: HierarchyLevel;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  legalRequirementIds?: string[];
}

export class UpdateRiskStatusDto {
  @IsEnum(RiskStatus)
  status: RiskStatus;
}

export class AssignRpnDto {
  @ApiProperty({ enum: RPN_STAGES })
  @IsIn(RPN_STAGES)
  type: 'inherent' | 'current' | 'residual' | 'initial';

  @IsArray()
  @IsUUID('4', { each: true })
  scaleIds: string[];

  @IsNumber()
  @IsOptional()
  score?: number;
}

export class CreateRiskImmediateActionDto {
  @IsString()
  description: string;

  @IsString()
  assigned_to_id: string;

  @IsString()
  verifier_id: string;

  @IsNumber()
  @IsOptional()
  due_date?: number;

  @IsOptional()
  priority?: 'low' | 'medium' | 'high';

  @IsOptional()
  hierarchy_level?:
    | 'elimination'
    | 'substitution'
    | 'engineering'
    | 'administrative'
    | 'ppe';

  @IsString()
  @IsOptional()
  hierarchy_justification?: string;
}

export class UpdateRiskImmediateActionDto {
  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  assigned_to_id?: string;

  @IsNumber()
  @IsOptional()
  due_date?: number;

  @IsEnum(ImmediateActionStatus)
  @IsOptional()
  status?: ImmediateActionStatus;

  @IsString()
  @IsOptional()
  rejectionExplanation?: string;
}

export class ScoreBandDto {
  title: string;
  colour: string;
  aboveThreshold: boolean;
}

export class RpnViewDto {
  score: number;
  scaleIds: string[];
  band: ScoreBandDto | null;
  factors: { factorTitle: string; scaleName: string; scaleValue: number; weight: number }[];
}

export class RiskControlViewDto {
  id: string;
  description: string;
  hierarchyLevel: HierarchyLevel;
  legalRequirementIds: string[];
}

export class RiskDetailDto extends RiskDto {
  id: string;
  status: RiskStatus;
  inherentRpn?: RpnViewDto | null;
  currentRpn?: RpnViewDto | null;
  residualRpn?: RpnViewDto | null;
  scoreWarnings?: string[];
  controls?: RiskControlViewDto[];
  declare jobRoleIds?: string[];
  declare legalRequirementIds?: string[];
}