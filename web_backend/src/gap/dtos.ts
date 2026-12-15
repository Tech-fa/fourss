import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { GapAssessmentStatus } from './entities/gap-assessment.entity';
import { GapItemPriority } from './entities/gap-item.entity';
import { GapTemplateStatus } from './entities/gap-template.entity';

export class GapScaleLevelDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty()
  @IsInt()
  value: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  key?: string | null;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  label: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  scorePercent?: number | null;

  @ApiProperty()
  @IsBoolean()
  isGap: boolean;

  @ApiProperty()
  @IsBoolean()
  isNotApplicable: boolean;

  @ApiProperty()
  @IsString()
  color: string;

  @ApiProperty()
  @IsInt()
  sortOrder: number;
}

export class CreateGapScaleDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ type: [GapScaleLevelDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GapScaleLevelDto)
  levels: GapScaleLevelDto[];
}

export class UpdateGapScaleDto extends CreateGapScaleDto {}

export class GapScaleLevelResponseDto extends GapScaleLevelDto {
  @ApiProperty()
  @IsUUID()
  declare id: string;
}

export class GapScaleResponseDto {
  @ApiProperty()
  id: string;

  @ApiPropertyOptional({ nullable: true })
  key: string | null;

  @ApiProperty()
  name: string;

  @ApiProperty()
  builtIn: boolean;

  @ApiProperty({ type: [GapScaleLevelResponseDto] })
  levels: GapScaleLevelResponseDto[];
}

export class CreateGapTemplateDto {
  @ApiProperty()
  @IsUUID()
  standardVersionId: string;

  @ApiProperty()
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiProperty()
  @IsUUID()
  scaleId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  twoPart?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  implementedWindowMonths?: number;
}

export class UpdateGapTemplateDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  scaleId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  twoPart?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  implementedWindowMonths?: number;
}

export class GapTemplateStatusDto {
  @ApiProperty({ enum: GapTemplateStatus })
  @IsEnum(GapTemplateStatus)
  status: GapTemplateStatus;
}

export class GapTemplateResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  standardVersionId: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional({ nullable: true })
  description: string | null;

  @ApiProperty()
  scaleId: string;

  @ApiProperty()
  twoPart: boolean;

  @ApiProperty()
  implementedWindowMonths: number;

  @ApiProperty({ enum: GapTemplateStatus })
  status: GapTemplateStatus;

  @ApiProperty()
  builtIn: boolean;
}

export class CreateGapQuestionDto {
  @ApiProperty()
  @IsUUID()
  clauseId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  clauseDocumentedInformationId?: string | null;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  text: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  guidance?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class UpdateGapQuestionDto extends CreateGapQuestionDto {}

export class GapQuestionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  templateId: string;

  @ApiProperty()
  clauseId: string;

  @ApiPropertyOptional({ nullable: true })
  clauseDocumentedInformationId: string | null;

  @ApiProperty()
  text: string;

  @ApiPropertyOptional({ nullable: true })
  guidance: string | null;

  @ApiProperty()
  sortOrder: number;
}

export class GapAssessmentFilterDto {
  @ApiPropertyOptional({ enum: GapAssessmentStatus })
  @IsOptional()
  @IsEnum(GapAssessmentStatus)
  status?: GapAssessmentStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  teamId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  siteId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  standardVersionId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  perPage?: number;
}

export class CreateGapAssessmentDto {
  @ApiProperty()
  @IsUUID()
  templateId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  teamId: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  siteId?: string | null;

  @ApiProperty()
  @IsString()
  leadAssessorId: string;
}

export class UpdateGapAssessmentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  siteId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  leadAssessorId?: string;
}

export class GapAssessmentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  templateId: string;

  @ApiProperty()
  standardVersionId: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  teamId: number;

  @ApiPropertyOptional({ nullable: true })
  siteId: string | null;

  @ApiProperty()
  leadAssessorId: string;

  @ApiProperty({ enum: GapAssessmentStatus })
  status: GapAssessmentStatus;

  @ApiPropertyOptional({ nullable: true })
  startedAt: number | null;

  @ApiPropertyOptional({ nullable: true })
  completedAt: number | null;
}

export class GapItemFilterDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  clauseId?: string;
}

export class UpdateGapItemDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  documentedLevelId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  implementedLevelId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notApplicableJustification?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gapDescription?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  recommendedAction?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ownerId?: string | null;

  @ApiPropertyOptional({ enum: GapItemPriority })
  @IsOptional()
  @IsEnum(GapItemPriority)
  priority?: GapItemPriority | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  targetDate?: number | null;
}

export class GapItemResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  assessmentId: string;

  @ApiProperty()
  questionId: string;

  @ApiProperty()
  clauseId: string;

  @ApiPropertyOptional({ nullable: true })
  documentedLevelId: string | null;

  @ApiPropertyOptional({ nullable: true })
  implementedLevelId: string | null;

  @ApiPropertyOptional({ nullable: true })
  notApplicableJustification: string | null;

  @ApiPropertyOptional({ nullable: true })
  gapDescription: string | null;

  @ApiPropertyOptional({ nullable: true })
  recommendedAction: string | null;

  @ApiPropertyOptional({ nullable: true })
  ownerId: string | null;

  @ApiPropertyOptional({ enum: GapItemPriority, nullable: true })
  priority: GapItemPriority | null;

  @ApiPropertyOptional({ nullable: true })
  targetDate: number | null;

  @ApiPropertyOptional({ nullable: true })
  scorePercent: number | null;

  @ApiProperty()
  isGap: boolean;

  @ApiPropertyOptional()
  linkedEvidenceInWindow?: number;

  @ApiProperty()
  twoPart: boolean;
}

export class CreateGapItemEvidenceDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  recordType?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  recordId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  recordVersionId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string | null;
}

export class GapItemIntervieweeDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  jobRoleId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  roleText?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  count?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string | null;
}

export class UpdateGapItemIntervieweesDto {
  @ApiProperty({ type: [GapItemIntervieweeDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GapItemIntervieweeDto)
  interviewees: GapItemIntervieweeDto[];
}