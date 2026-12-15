import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  OhsOpportunityBenefitLevel,
  OhsOpportunityStatus,
} from './entities/ohs-opportunity.entity';

export class OhsOpportunityOwnerDto {
  @ApiProperty()
  id: string;

  @ApiPropertyOptional()
  fname?: string;

  @ApiPropertyOptional()
  lname?: string;
}

export class OhsOpportunityResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ maxLength: 255 })
  title: string;

  @ApiPropertyOptional()
  description?: string | null;

  @ApiProperty()
  benefit: string;

  @ApiProperty({ enum: OhsOpportunityBenefitLevel })
  benefitLevel: OhsOpportunityBenefitLevel;

  @ApiProperty()
  ownerId: string;

  @ApiPropertyOptional({ type: OhsOpportunityOwnerDto })
  owner?: OhsOpportunityOwnerDto;

  @ApiProperty()
  teamId: number;

  @ApiPropertyOptional({ format: 'uuid' })
  riskAssessmentId?: string | null;

  @ApiPropertyOptional({ description: 'Epoch milliseconds' })
  targetDate?: number | null;

  @ApiProperty({ enum: OhsOpportunityStatus })
  status: OhsOpportunityStatus;

  @ApiPropertyOptional()
  statusReason?: string | null;

  @ApiPropertyOptional({ description: 'Epoch milliseconds when closed' })
  closedAt?: number | null;

  @ApiProperty()
  createdById: string;

  @ApiProperty()
  createdAt: number;

  @ApiProperty()
  updatedAt: number;
}

export class OhsOpportunityListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: OhsOpportunityStatus })
  @IsOptional()
  @IsEnum(OhsOpportunityStatus)
  status?: OhsOpportunityStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => (value != null && value !== '' ? Number(value) : undefined))
  @IsInt()
  teamId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ownerId?: string;

  @ApiPropertyOptional({ enum: OhsOpportunityBenefitLevel })
  @IsOptional()
  @IsEnum(OhsOpportunityBenefitLevel)
  benefitLevel?: OhsOpportunityBenefitLevel;
}

export class OhsOpportunityListResponseDto {
  @ApiProperty({ type: [OhsOpportunityResponseDto] })
  data: OhsOpportunityResponseDto[];

  @ApiProperty()
  currentPage: number;

  @ApiProperty()
  perPage: number;

  @ApiProperty()
  totalCount: number;
}

export class CreateOhsOpportunityDto {
  @ApiProperty({ maxLength: 255, example: 'Reduce manual lifting' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'Fewer strains and faster handling' })
  @IsString()
  @IsNotEmpty()
  benefit: string;

  @ApiProperty({ enum: OhsOpportunityBenefitLevel })
  @IsEnum(OhsOpportunityBenefitLevel)
  benefitLevel: OhsOpportunityBenefitLevel;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  ownerId: string;

  @ApiProperty()
  @Transform(({ value }) => Number(value))
  @IsInt()
  teamId: number;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  riskAssessmentId?: string;

  @ApiPropertyOptional({ description: 'Epoch milliseconds' })
  @IsOptional()
  @Transform(({ value }) => (value != null && value !== '' ? Number(value) : undefined))
  targetDate?: number;
}

export class UpdateOhsOpportunityDto extends CreateOhsOpportunityDto {}

export class UpdateOhsOpportunityStatusDto {
  @ApiProperty({ enum: OhsOpportunityStatus })
  @IsEnum(OhsOpportunityStatus)
  status: OhsOpportunityStatus;

  @ApiPropertyOptional({ description: 'Required when status is not_pursued' })
  @IsOptional()
  @IsString()
  statusReason?: string;
}

export class OhsOpportunityIdResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;
}

export class CatalogErrorResponseDto {
  @ApiProperty()
  message: string;

  @ApiPropertyOptional()
  code?: string;
}