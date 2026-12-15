import {
  IsArray,
  IsEnum,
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
import { IdReferenceDTO } from '../common/pagination';
import { RiskStatus } from './entities/risk.entity';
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

  @IsUUID('4')
  @IsOptional()
  siteId?: string | null;

  @IsUUID('4')
  @IsOptional()
  siteAreaId?: string | null;

  @IsUUID('4')
  @IsOptional()
  issueId?: string | null;

  @IsUUID('4')
  @IsOptional()
  interestedPartyId?: string | null;
}

export class RiskDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsArray()
  causes: string[];

  @IsArray()
  effects: string[];
}

export class UpdateRiskStatusDto {
  @IsEnum(RiskStatus)
  status: RiskStatus;
}

export class AssignRpnDto {
  @IsEnum(['initial', 'residual'] as const)
  type: 'initial' | 'residual';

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

export class RiskDetailDto extends RiskDto {
  id: string;
  status: RiskStatus;
  initialRpn?: RpnViewDto | null;
  residualRpn?: RpnViewDto | null;
}