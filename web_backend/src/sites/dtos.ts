import {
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
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SiteType } from './entities/site.entity';
import { Transform } from 'class-transformer';
import { emptyToNull } from '../util/helper-util';

export class CreateSiteDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(emptyToNull)
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  @MaxLength(32)
  code?: string | null;

  @ApiProperty({ enum: SiteType })
  @IsEnum(SiteType)
  type: SiteType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  addressLine1?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  addressLine2?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  province?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  postalCode?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  timeZone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  activeFrom?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  activeTo?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ownerUserId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isMainOffice?: boolean;
}

export class UpdateSiteDto extends CreateSiteDto {}

export class SiteListQueryDto {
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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: SiteType })
  @IsOptional()
  @IsEnum(SiteType)
  type?: SiteType;

  @ApiPropertyOptional({
    description: 'Epoch ms; return sites active at this instant',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  activeAt?: number;
}

export class SiteRefDto {
  id: string;
  name: string;
  code: string | null;
}

export class SiteAreaRefDto {
  id: string;
  name: string;
}

export class SiteAreaOptionDto {
  id: string;
  name: string;
}

export class SiteOptionDto {
  id: string;
  name: string;
  code: string | null;
  areas: SiteAreaOptionDto[];
}

export class SiteAreaResponseDto {
  id: string;
  name: string;
  description: string | null;
  active: boolean;
}

export class SiteResponseDto {
  id: string;
  name: string;
  code: string | null;
  type: SiteType;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  province: string;
  postalCode: string | null;
  country: string;
  timeZone: string;
  activeFrom: number | null;
  activeTo: number | null;
  ownerUserId: string | null;
  isMainOffice: boolean;
  createdAt: number;
  updatedAt: number;
  areas?: SiteAreaResponseDto[];
}

export class CreateSiteAreaDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateSiteAreaDto extends CreateSiteAreaDto {}

export class SiteAreaIdParamDto {
  @IsUUID('4')
  areaId: string;
}