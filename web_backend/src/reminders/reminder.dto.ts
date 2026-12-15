import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  Min,
  IsIn,
} from 'class-validator';
import {
  ESCALATION_RECIPIENT_KEYS,
  type EscalationRecipientKey,
} from './reminder.logic';

export enum ReminderDirectionDto {
  BEFORE = 'before',
  AFTER = 'after',
}

export class SaveReminderRuleDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  sourceKey: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  anchorKey: string;

  @ApiProperty({ minimum: 0, maximum: 365 })
  @IsInt()
  @Min(0)
  @Max(365)
  offsetDays: number;

  @ApiProperty({ enum: ReminderDirectionDto })
  @IsEnum(ReminderDirectionDto)
  direction: ReminderDirectionDto;

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  recipientKeys: string[];

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  statusKeys: string[];

  @ApiProperty()
  @IsBoolean()
  enabled: boolean;
}

export class SaveReminderEscalationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  sourceKey: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  anchorKey: string;

  @ApiProperty({ enum: [1, 2] })
  @IsInt()
  @Min(1)
  @Max(2)
  level: number;

  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  overdueDays: number;

  @ApiProperty({ type: [String], enum: ESCALATION_RECIPIENT_KEYS })
  @IsArray()
  @ArrayNotEmpty()
  @IsIn(ESCALATION_RECIPIENT_KEYS, { each: true })
  recipientKeys: EscalationRecipientKey[];

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  statusKeys: string[];

  @ApiProperty()
  @IsBoolean()
  enabled: boolean;
}

export class ReminderSentQueryDto {
  @ApiPropertyOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional()
  @IsString()
  recipient?: string;

  @ApiPropertyOptional({ enum: ['reminder', 'escalation'] })
  @IsString()
  kind?: 'reminder' | 'escalation';

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  from?: number;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  to?: number;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  page?: number;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  perPage?: number;
}
