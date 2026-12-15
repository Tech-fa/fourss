import {
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsString,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ImmediateActionStatus } from './immediate-action.entity';

const MUTABLE_ACTION_STATUSES = [
  ImmediateActionStatus.OPEN,
  ImmediateActionStatus.READY_FOR_VERIFICATION,
] as const;

export class UpdateImmediateActionStatusDto {
  @ApiProperty({ enum: MUTABLE_ACTION_STATUSES })
  @IsIn(MUTABLE_ACTION_STATUSES)
  @IsNotEmpty()
  status: (typeof MUTABLE_ACTION_STATUSES)[number];
}

export class CreateImmediateActionCommentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  text: string;
}
