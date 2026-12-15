import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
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
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  OhsMeetingFormat,
  OhsMeetingStatus,
} from './entities/ohs-meeting.entity';
import { OhsMeetingAttendanceMode } from './entities/ohs-meeting-attendee.entity';
import { SignatureMethod } from '../signatures/signature.entity';

export class CatalogErrorResponseDto {
  @ApiProperty()
  errorCode: string;

  @ApiProperty()
  message: string;
}

export class OhsMeetingUserSummaryDto {
  @ApiProperty()
  id: string;

  @ApiPropertyOptional()
  fname?: string;

  @ApiPropertyOptional()
  lname?: string;
}

export class OhsMeetingAgendaItemDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  sortOrder: number;

  @ApiProperty()
  topic: string;

  @ApiPropertyOptional()
  presenter?: string | null;

  @ApiPropertyOptional()
  minutesAllotted?: number | null;
}

export class OhsMeetingAttendeeDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiPropertyOptional()
  userId?: string | null;

  @ApiPropertyOptional({ type: OhsMeetingUserSummaryDto })
  user?: OhsMeetingUserSummaryDto;

  @ApiPropertyOptional()
  externalName?: string | null;

  @ApiProperty()
  invited: boolean;

  @ApiProperty()
  attended: boolean;

  @ApiPropertyOptional({ enum: OhsMeetingAttendanceMode })
  attendanceMode?: OhsMeetingAttendanceMode | null;

  @ApiProperty()
  signed: boolean;

  @ApiPropertyOptional({ description: 'Epoch ms when attendee signed in' })
  signedAt?: number | null;
}

export class OhsMeetingInputDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiPropertyOptional()
  raisedByUserId?: string | null;

  @ApiPropertyOptional()
  raisedByName?: string | null;

  @ApiProperty()
  anonymous: boolean;

  @ApiProperty()
  isWorker: boolean;

  @ApiProperty()
  input: string;

  @ApiPropertyOptional()
  response?: string | null;

  @ApiPropertyOptional()
  respondedById?: string | null;

  @ApiProperty()
  hasAction: boolean;
}

export class OhsMeetingResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  year: number;

  @ApiProperty({ description: 'Epoch milliseconds' })
  meetingDate: number;

  @ApiProperty()
  location: string;

  @ApiPropertyOptional({ format: 'uuid' })
  siteId?: string | null;

  @ApiProperty()
  teamId: number;

  @ApiProperty({ enum: OhsMeetingFormat })
  format: OhsMeetingFormat;

  @ApiProperty()
  leaderId: string;

  @ApiPropertyOptional({ type: OhsMeetingUserSummaryDto })
  leader?: OhsMeetingUserSummaryDto;

  @ApiProperty({ enum: OhsMeetingStatus })
  status: OhsMeetingStatus;

  @ApiPropertyOptional()
  minutes?: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  minutesFileId?: string | null;

  @ApiPropertyOptional()
  approvedById?: string | null;

  @ApiPropertyOptional({ description: 'Epoch milliseconds' })
  approvedAt?: number | null;

  @ApiProperty()
  createdById: string;

  @ApiProperty()
  createdAt: number;

  @ApiProperty()
  updatedAt: number;

  @ApiPropertyOptional({ type: [OhsMeetingAgendaItemDto] })
  agendaItems?: OhsMeetingAgendaItemDto[];

  @ApiPropertyOptional({ type: [OhsMeetingAttendeeDto] })
  attendees?: OhsMeetingAttendeeDto[];

  @ApiPropertyOptional({ type: [OhsMeetingInputDto] })
  inputs?: OhsMeetingInputDto[];

  @ApiPropertyOptional({ description: 'Percent attended of invited, two decimals' })
  attendanceRate?: number | null;

  @ApiPropertyOptional({ description: 'Count invited' })
  invitedCount?: number;

  @ApiPropertyOptional({ description: 'Count attended' })
  attendedCount?: number;
}

export class OhsMeetingListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: OhsMeetingStatus })
  @IsOptional()
  @IsEnum(OhsMeetingStatus)
  status?: OhsMeetingStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => (value != null && value !== '' ? Number(value) : undefined))
  @IsInt()
  teamId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => (value != null && value !== '' ? Number(value) : undefined))
  @IsInt()
  year?: number;
}

export class OhsMeetingListResponseDto {
  @ApiProperty({ type: [OhsMeetingResponseDto] })
  data: OhsMeetingResponseDto[];

  @ApiProperty()
  currentPage: number;

  @ApiProperty()
  perPage: number;

  @ApiProperty()
  totalCount: number;
}

export class CreateOhsMeetingDto {
  @ApiProperty({ maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiProperty({ description: 'Epoch milliseconds date and time' })
  @IsNumber()
  meetingDate: number;

  @ApiProperty({ maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  location: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  siteId?: string | null;

  @ApiProperty()
  @IsInt()
  teamId: number;

  @ApiProperty({ enum: OhsMeetingFormat })
  @IsEnum(OhsMeetingFormat)
  format: OhsMeetingFormat;

  @ApiProperty({ description: 'Senior management user id' })
  @IsString()
  @IsNotEmpty()
  leaderId: string;
}

export class UpdateOhsMeetingDto {
  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  meetingDate?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  siteId?: string | null;

  @ApiPropertyOptional({ enum: OhsMeetingFormat })
  @IsOptional()
  @IsEnum(OhsMeetingFormat)
  format?: OhsMeetingFormat;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  leaderId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  minutes?: string;
}

export class OhsMeetingIdResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;
}

export class UpdateOhsMeetingAgendaDto {
  @ApiProperty({ type: [OhsMeetingAgendaItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AgendaItemInputDto)
  items: AgendaItemInputDto[];
}

export class AgendaItemInputDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  topic: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  presenter?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  minutesAllotted?: number;
}

export enum BulkInviteMode {
  ALL = 'all',
  SITE = 'site',
  TEAMS = 'teams',
}

export class BulkInviteAttendeesDto {
  @ApiProperty({ enum: BulkInviteMode })
  @IsEnum(BulkInviteMode)
  mode: BulkInviteMode;

  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  teamIds?: number[];
}

export class AddExternalAttendeeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  externalName: string;
}

export class UpdateAttendeeDto {
  @ApiProperty()
  @IsBoolean()
  attended: boolean;

  @ApiPropertyOptional({ enum: OhsMeetingAttendanceMode })
  @IsOptional()
  @IsEnum(OhsMeetingAttendanceMode)
  attendanceMode?: OhsMeetingAttendanceMode;
}

export class OhsMeetingSignInDto {
  @ApiProperty({ enum: [SignatureMethod.TYPED, SignatureMethod.DRAWN] })
  @IsEnum(SignatureMethod)
  method: SignatureMethod.TYPED | SignatureMethod.DRAWN;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  typedName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  imageData?: string;

  @ApiPropertyOptional({ enum: OhsMeetingAttendanceMode })
  @IsOptional()
  @IsEnum(OhsMeetingAttendanceMode)
  attendanceMode?: OhsMeetingAttendanceMode;
}

export class ApproveOhsMeetingMinutesDto {
  @ApiProperty({ enum: [SignatureMethod.TYPED, SignatureMethod.DRAWN] })
  @IsEnum(SignatureMethod)
  method: SignatureMethod.TYPED | SignatureMethod.DRAWN;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  typedName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  imageData?: string;
}

export class CreateOhsMeetingInputDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  raisedByUserId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  raisedByName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  anonymous?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isWorker?: boolean;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  input: string;
}

export class UpdateOhsMeetingInputDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  response?: string;
}

export class OhsMeetingAnnualStatusEntryDto {
  @ApiProperty()
  year: number;

  @ApiPropertyOptional({ format: 'uuid' })
  siteId?: string | null;

  @ApiProperty()
  held: boolean;

  @ApiPropertyOptional()
  lastMeetingId?: string | null;

  @ApiPropertyOptional()
  monthsSinceLast?: number | null;

  @ApiProperty()
  warning: boolean;
}

export class OhsMeetingAnnualStatusResponseDto {
  @ApiProperty({ type: [OhsMeetingAnnualStatusEntryDto] })
  entries: OhsMeetingAnnualStatusEntryDto[];

  @ApiPropertyOptional()
  monthsSinceLast?: number | null;

  @ApiProperty()
  warning: boolean;
}

export class OhsMeetingAnnualStatusQueryDto {
  @ApiPropertyOptional({ description: 'Epoch ms reference date (default now)' })
  @IsOptional()
  @Transform(({ value }) => (value != null && value !== '' ? Number(value) : undefined))
  @IsNumber()
  asOf?: number;
}