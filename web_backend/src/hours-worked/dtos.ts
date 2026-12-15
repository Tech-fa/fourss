import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { YEAR_MONTH } from '../util/deadline';
import { HoursWorkedSource } from './entities/hours-worked.entity';

export class HoursWorkedPeriodQueryDto {
  @ApiProperty({ example: '2026-01', description: 'Start month YYYY-MM' })
  @IsString()
  @Matches(YEAR_MONTH, { message: 'from must be YYYY-MM' })
  from: string;

  @ApiProperty({ example: '2026-12', description: 'End month YYYY-MM' })
  @IsString()
  @Matches(YEAR_MONTH, { message: 'to must be YYYY-MM' })
  to: string;

  @ApiPropertyOptional({ description: 'Filter to one site' })
  @IsOptional()
  @IsUUID()
  siteId?: string;
}

export class HoursWorkedListQueryDto extends HoursWorkedPeriodQueryDto {}

export class CreateHoursWorkedDto {
  @ApiProperty({ description: 'Site id' })
  @IsUUID()
  siteId: string;

  @ApiProperty({ example: '2026-06', description: 'Calendar month YYYY-MM' })
  @IsString()
  @Matches(YEAR_MONTH)
  period: string;

  @ApiProperty({ example: 1200.5, description: 'Employee hours (max 2 decimals)' })
  employeeHours: number | string;

  @ApiProperty({ example: 300, description: 'Contractor hours (max 2 decimals)' })
  contractorHours: number | string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  note?: string | null;
}

export class UpdateHoursWorkedDto {
  @ApiProperty({ example: 1200.5 })
  employeeHours: number | string;

  @ApiProperty({ example: 300 })
  contractorHours: number | string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  note?: string | null;
}

export class HoursWorkedResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  siteId: string;

  @ApiProperty()
  period: string;

  @ApiProperty()
  employeeHours: number;

  @ApiProperty()
  contractorHours: number;

  @ApiProperty()
  totalHours: number;

  @ApiProperty({ enum: HoursWorkedSource })
  source: HoursWorkedSource;

  @ApiPropertyOptional()
  note?: string | null;

  @ApiProperty()
  createdAt: number;

  @ApiProperty()
  updatedAt: number;
}

export class HoursTotalsBucketDto {
  @ApiProperty()
  employeeHours: number;

  @ApiProperty()
  contractorHours: number;

  @ApiProperty()
  totalHours: number;
}

export class HoursWorkedSummaryDto {
  @ApiProperty({ type: HoursTotalsBucketDto })
  overall: HoursTotalsBucketDto;

  @ApiProperty({
    description: 'Totals keyed by site id',
    additionalProperties: { type: 'object' },
  })
  bySite: Record<string, HoursTotalsBucketDto>;

  @ApiProperty({
    description: 'Totals keyed by YYYY-MM',
    additionalProperties: { type: 'object' },
  })
  byMonth: Record<string, HoursTotalsBucketDto>;

  @ApiProperty({
    description: 'Totals keyed by site id then YYYY-MM',
  })
  bySiteMonth: Record<string, Record<string, HoursTotalsBucketDto>>;
}

export class HoursWorkedSiteMonthKeyDto {
  @ApiProperty()
  @IsNotEmpty()
  siteId: string;

  @ApiProperty()
  @IsString()
  @Matches(YEAR_MONTH)
  period: string;
}