import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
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
  InspectionTemplateKind,
} from './entities/inspection-template.entity';
import {
  InspectionTemplateVersionStatus,
} from './entities/inspection-template-version.entity';
import {
  InspectionItemAnswerType,
} from './entities/inspection-template-item.entity';
export { CatalogErrorResponseDto } from '../authentication/auth.dto';

export class InspectionTemplateListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: InspectionTemplateKind })
  @IsOptional()
  @IsEnum(InspectionTemplateKind)
  kind?: InspectionTemplateKind;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  site?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  equipmentType?: string;

  @ApiPropertyOptional({ enum: InspectionTemplateVersionStatus })
  @IsOptional()
  @IsEnum(InspectionTemplateVersionStatus)
  status?: InspectionTemplateVersionStatus;
}

export class CreateInspectionTemplateDto {
  @ApiProperty({ maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: InspectionTemplateKind })
  @IsEnum(InspectionTemplateKind)
  kind: InspectionTemplateKind;
}

export class UpdateInspectionTemplateDto {
  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiPropertyOptional({ enum: InspectionTemplateKind })
  @IsOptional()
  @IsEnum(InspectionTemplateKind)
  kind?: InspectionTemplateKind;
}

export class DraftItemDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  prompt: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  guidance?: string | null;

  @ApiProperty({ enum: InspectionItemAnswerType })
  @IsEnum(InspectionItemAnswerType)
  answerType: InspectionItemAnswerType;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  required?: boolean;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  unit?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  minValue?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  maxValue?: number | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  hazardTypeId?: string | null;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  legalReference?: string | null;

  @ApiProperty()
  @IsInt()
  @Min(0)
  sortOrder: number;
}

export class DraftSectionDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty({ maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiProperty()
  @IsInt()
  @Min(0)
  sortOrder: number;

  @ApiProperty({ type: [DraftItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DraftItemDto)
  items: DraftItemDto[];
}

export class UpdateDraftContentDto {
  @ApiProperty({ type: [DraftSectionDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DraftSectionDto)
  sections: DraftSectionDto[];
}

export class PublishDraftDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  changeNote?: string | null;
}

export class TemplateSiteLinkDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  siteId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  siteAreaId?: string | null;
}

export class UpdateTemplateLinksDto {
  @ApiPropertyOptional({ type: [TemplateSiteLinkDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TemplateSiteLinkDto)
  sites?: TemplateSiteLinkDto[];

  @ApiPropertyOptional({ type: [String], format: 'uuid' })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  equipmentTypeIds?: string[];

  @ApiPropertyOptional({ type: [String], format: 'uuid' })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  clauseIds?: string[];
}

export class InspectionItemResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  prompt: string;

  @ApiPropertyOptional()
  guidance?: string | null;

  @ApiProperty({ enum: InspectionItemAnswerType })
  answerType: InspectionItemAnswerType;

  @ApiProperty()
  required: boolean;

  @ApiPropertyOptional()
  unit?: string | null;

  @ApiPropertyOptional()
  minValue?: number | null;

  @ApiPropertyOptional()
  maxValue?: number | null;

  @ApiPropertyOptional()
  hazardTypeId?: string | null;

  @ApiPropertyOptional()
  legalReference?: string | null;

  @ApiProperty()
  sortOrder: number;

  @ApiPropertyOptional()
  sourceItemId?: string | null;
}

export class InspectionSectionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiPropertyOptional()
  description?: string | null;

  @ApiProperty()
  sortOrder: number;

  @ApiProperty({ type: [InspectionItemResponseDto] })
  items: InspectionItemResponseDto[];
}

export class InspectionVersionSummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  versionNumber: number;

  @ApiProperty({ enum: InspectionTemplateVersionStatus })
  status: InspectionTemplateVersionStatus;

  @ApiPropertyOptional()
  changeNote?: string | null;

  @ApiPropertyOptional()
  publishedAt?: number | null;

  @ApiPropertyOptional()
  publishedById?: string | null;

  @ApiProperty()
  createdAt: number;

  @ApiProperty()
  updatedAt: number;
}

export class InspectionVersionDetailDto extends InspectionVersionSummaryDto {
  @ApiProperty({ type: [InspectionSectionResponseDto] })
  sections: InspectionSectionResponseDto[];
}

export class InspectionTemplateListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  description?: string | null;

  @ApiProperty({ enum: InspectionTemplateKind })
  kind: InspectionTemplateKind;

  @ApiProperty()
  isStarter: boolean;

  @ApiPropertyOptional()
  seedKey?: string | null;

  @ApiPropertyOptional({ enum: InspectionTemplateVersionStatus })
  publishedStatus?: InspectionTemplateVersionStatus | null;

  @ApiPropertyOptional()
  publishedVersionNumber?: number | null;

  @ApiPropertyOptional()
  draftVersionNumber?: number | null;

  @ApiProperty()
  updatedAt: number;
}

export class InspectionTemplateDetailDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  description?: string | null;

  @ApiProperty({ enum: InspectionTemplateKind })
  kind: InspectionTemplateKind;

  @ApiProperty()
  isStarter: boolean;

  @ApiPropertyOptional()
  seedKey?: string | null;

  @ApiProperty()
  createdById: string;

  @ApiProperty()
  createdAt: number;

  @ApiProperty()
  updatedAt: number;

  @ApiProperty({ type: [InspectionVersionSummaryDto] })
  versions: InspectionVersionSummaryDto[];

  @ApiPropertyOptional({ type: InspectionVersionDetailDto })
  draft?: InspectionVersionDetailDto | null;

  @ApiPropertyOptional({ type: InspectionVersionDetailDto })
  published?: InspectionVersionDetailDto | null;

  @ApiProperty({ type: [TemplateSiteLinkDto] })
  sites: TemplateSiteLinkDto[];

  @ApiProperty({ type: [String] })
  equipmentTypeIds: string[];

  @ApiProperty({ type: [String] })
  clauseIds: string[];
}

export class CreateEquipmentTypeDto {
  @ApiProperty({ maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string | null;
}

export class UpdateEquipmentTypeDto {
  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string | null;
}

export class EquipmentTypeResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  description?: string | null;

  @ApiPropertyOptional()
  seedKey?: string | null;

  @ApiProperty()
  createdAt: number;

  @ApiProperty()
  updatedAt: number;
}

export class OkResponseDto {
  @ApiProperty()
  ok: boolean;
}