import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { IdReferenceDTO } from '../common/pagination';

export class CreateHazardTypeDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsUUID('4')
  @IsOptional()
  parentId?: string;
}

export class UpdateHazardTypeDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsUUID('4')
  @IsOptional()
  parentId?: string | null;
}

export class HazardTypeResponseDTO {
  id: string;
  name: string;
  code?: string | null;
  parentId?: string | null;
  isSystem?: boolean;
  children?: HazardTypeResponseDTO[];
}

export class CreateHazardDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsUUID()
  @IsNotEmpty()
  hazardTypeId: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  teamId: number;

  @IsArray()
  @IsOptional()
  @IsUUID('4', { each: true })
  riskAssessmentIds?: string[];
}

export class UpdateHazardDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsUUID()
  @IsOptional()
  hazardTypeId?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  teamId?: number;

  @IsArray()
  @IsOptional()
  @IsUUID('4', { each: true })
  riskAssessmentIds?: string[];
}

export class HazardTypeSummaryDTO {
  id: string;
  name: string;
}

export class RiskAssessmentSummaryDTO {
  id: string;
  name: string;
}

export class HazardResponseDTO {
  id: string;
  name: string;
  description: string | null;
  hazardType: HazardTypeSummaryDTO;
  teamId: number;
  riskAssessments: RiskAssessmentSummaryDTO[];
}

export class HazardFilterDto {
  @IsString()
  @IsOptional()
  search?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  teamId?: number;

  @IsUUID()
  @IsOptional()
  hazardTypeId?: string;
}