import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ConsultationIsoItem, ConsultationMethod } from './consultation.enums';

export class ConsultationParticipantDto {
  @ApiPropertyOptional({ description: 'User id when the participant is a system user.' })
  @IsOptional()
  @IsString()
  userId?: string | null;

  @ApiPropertyOptional({ description: 'Display name when the participant is not a user.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string | null;

  @ApiProperty({ description: 'True when the participant is a non-managerial worker.' })
  @IsBoolean()
  nonManagerial: boolean;

  @ApiPropertyOptional({ description: 'JHSC member or health and safety representative.' })
  @IsOptional()
  @IsBoolean()
  workerRepresentative?: boolean;

  @ApiPropertyOptional({ description: 'Optional role note, for example worker co-chair.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  roleNote?: string | null;
}

export class CreateConsultationRecordDto {
  @ApiProperty({ description: 'Registered parent record type.', example: 'risk_assessment' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  recordType: string;

  @ApiProperty({ description: 'Parent record id.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(36)
  recordId: string;

  @ApiProperty({ description: 'Short topic of the consultation.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  topic: string;

  @ApiProperty({ enum: ConsultationIsoItem })
  @IsEnum(ConsultationIsoItem)
  isoItem: ConsultationIsoItem;

  @ApiProperty({ enum: ConsultationMethod })
  @IsEnum(ConsultationMethod)
  method: ConsultationMethod;

  @ApiProperty({ description: 'When the consultation was held (epoch ms).' })
  @IsInt()
  heldAt: number;

  @ApiPropertyOptional({ description: 'Optional site id.' })
  @IsOptional()
  @IsString()
  siteId?: string | null;

  @ApiPropertyOptional({ description: 'Input received from workers.' })
  @IsOptional()
  @IsString()
  inputReceived?: string | null;

  @ApiPropertyOptional({ description: 'How the input was used or answered.' })
  @IsOptional()
  @IsString()
  response?: string | null;

  @ApiProperty({ type: [ConsultationParticipantDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ConsultationParticipantDto)
  participants: ConsultationParticipantDto[];
}

export class UpdateConsultationRecordDto extends CreateConsultationRecordDto {}

export class ConsultationParticipantResponseDto {
  @ApiProperty()
  id: string;

  @ApiPropertyOptional()
  userId?: string | null;

  @ApiPropertyOptional()
  name?: string | null;

  @ApiProperty()
  nonManagerial: boolean;

  @ApiProperty()
  workerRepresentative: boolean;

  @ApiPropertyOptional()
  roleNote?: string | null;
}

export class ConsultationRecordResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  recordType: string;

  @ApiProperty()
  recordId: string;

  @ApiProperty()
  topic: string;

  @ApiProperty({ enum: ConsultationIsoItem })
  isoItem: ConsultationIsoItem;

  @ApiProperty({ enum: ConsultationMethod })
  method: ConsultationMethod;

  @ApiProperty()
  heldAt: number;

  @ApiPropertyOptional()
  siteId?: string | null;

  @ApiPropertyOptional()
  inputReceived?: string | null;

  @ApiPropertyOptional()
  response?: string | null;

  @ApiProperty()
  teamId: number;

  @ApiProperty()
  createdById: string;

  @ApiProperty()
  createdAt: number;

  @ApiProperty()
  updatedAt: number;

  @ApiProperty({ type: [ConsultationParticipantResponseDto] })
  participants: ConsultationParticipantResponseDto[];
}

export class ConsultationTypeResponseDto {
  @ApiProperty()
  type: string;

  @ApiProperty()
  labelKey: string;

  @ApiProperty()
  participationTracked: boolean;
}

export class ParticipationReportRowDto {
  @ApiProperty()
  recordType: string;

  @ApiProperty()
  labelKey: string;

  @ApiProperty()
  totalInPeriod: number;

  @ApiProperty()
  withWorkerParticipation: number;

  @ApiPropertyOptional({ description: 'Share in percent, one decimal; omitted when total is zero.' })
  participationPercent?: number | null;

  @ApiProperty({ type: [Object] })
  withoutParticipation: Array<{
    id: string;
    title: string | null;
    link: string;
    createdAt: number;
  }>;
}

export class ParticipationReportResponseDto {
  @ApiProperty()
  from: number;

  @ApiProperty()
  to: number;

  @ApiPropertyOptional()
  siteId?: string | null;

  @ApiProperty({ type: [ParticipationReportRowDto] })
  rows: ParticipationReportRowDto[];
}

export class ListConsultationQueryDto {
  @ApiProperty({ description: 'Registered parent record type.' })
  @IsString()
  @IsNotEmpty()
  recordType: string;

  @ApiProperty({ description: 'Parent record id.' })
  @IsString()
  @IsNotEmpty()
  recordId: string;
}

export class ParticipationReportQueryDto {
  @ApiProperty({ description: 'Period start (epoch ms).' })
  @IsInt()
  from: number;

  @ApiProperty({ description: 'Period end (epoch ms).' })
  @IsInt()
  to: number;

  @ApiPropertyOptional({ description: 'Optional site filter.' })
  @IsOptional()
  @IsString()
  siteId?: string | null;
}