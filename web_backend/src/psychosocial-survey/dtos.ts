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
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class PsyQuestionDto {
  @ApiProperty({ example: 'workload_q1' })
  @IsString()
  code: string;

  @ApiProperty({ example: 'I often have more work than I can finish in my hours' })
  @IsString()
  text: string;

  @ApiProperty({ example: false })
  @IsBoolean()
  reverse: boolean;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class PsyDimensionDto {
  @ApiProperty({ example: 'workload' })
  @IsString()
  code: string;

  @ApiProperty({ example: 'Workload' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Hazard type id from the hazard register.' })
  @IsString()
  hazardTypeId: string;

  @ApiProperty({ example: 60 })
  @IsNumber()
  adverseThreshold: number;

  @ApiProperty({ type: [PsyQuestionDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PsyQuestionDto)
  questions: PsyQuestionDto[];

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class CreatePsyTemplateDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ type: [PsyDimensionDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PsyDimensionDto)
  dimensions: PsyDimensionDto[];
}

export class UpdatePsyTemplateDto extends CreatePsyTemplateDto {}

export class PsyAudienceDto {
  @ApiPropertyOptional({ description: 'Team id; omit for site-only row.' })
  @IsOptional()
  @IsInt()
  teamId?: number;

  @ApiPropertyOptional({ description: 'Site id; omit for team-only row.' })
  @IsOptional()
  @IsInt()
  siteId?: string;
}

export class CreatePsySurveyDto {
  @ApiProperty()
  @IsString()
  templateId: string;

  @ApiProperty()
  @IsString()
  title: string;

  @ApiProperty({ description: 'Opens at (epoch ms).' })
  @IsNumber()
  opensAt: number;

  @ApiProperty({ description: 'Closes at (epoch ms).' })
  @IsNumber()
  closesAt: number;

  @ApiPropertyOptional({ default: 5, minimum: 3, maximum: 20 })
  @IsOptional()
  @IsInt()
  @Min(3)
  @Max(20)
  minGroupSize?: number;

  @ApiProperty({ type: [PsyAudienceDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PsyAudienceDto)
  audiences: PsyAudienceDto[];
}

export class UpdatePsySurveyDto extends CreatePsySurveyDto {}

export class PsyAnswerItemDto {
  @ApiProperty()
  @IsString()
  questionId: string;

  @ApiProperty({ minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  value: number;
}

export class SubmitPsyResponseDto {
  @ApiPropertyOptional({ description: 'Required when the user belongs to several audience teams.' })
  @IsOptional()
  @IsInt()
  teamId?: number;

  @ApiProperty({ type: [PsyAnswerItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PsyAnswerItemDto)
  answers: PsyAnswerItemDto[];
}

export class PsyResultsQueryDto {
  @ApiProperty({ enum: ['site', 'team'] })
  @IsEnum(['site', 'team'])
  groupBy: 'site' | 'team';
}

export class PsySignalsQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  hazardTypeId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  teamId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  siteId?: string;
}

export class IdResponseDto {
  @ApiProperty()
  id: string;
}
