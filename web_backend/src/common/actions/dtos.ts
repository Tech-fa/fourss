import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';
import {
  ActionHierarchyLevel,
  ActionPriority,
  ImmediateActionEvidenceType,
  ImmediateActionStatus,
} from '../immediate-action.entity';
import { BaseUserDTO } from '../../user/user.dto';
import {
  ImmediateActionCommentResponse,
  ImmediateActionEvidenceResponse,
} from '../immediate-action-common.service';

export class ActionParentRefDto {
  @ApiProperty({ example: 'nc' })
  parentType: string;

  @ApiProperty({ format: 'uuid' })
  parentId: string;

  @ApiPropertyOptional()
  parentTitle?: string | null;

  @ApiPropertyOptional()
  parentLink?: string | null;
}

export class ActionResponseDto extends ActionParentRefDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ type: () => BaseUserDTO })
  assignedTo: BaseUserDTO;

  @ApiProperty({ type: () => BaseUserDTO })
  createdBy: BaseUserDTO;

  @ApiPropertyOptional({ type: () => BaseUserDTO })
  verifier?: BaseUserDTO | null;

  @ApiPropertyOptional({ description: 'Unix time in milliseconds.' })
  dueDate?: number;

  @ApiProperty({ enum: ActionPriority })
  priority: ActionPriority;

  @ApiPropertyOptional({ enum: ActionHierarchyLevel })
  hierarchyLevel?: ActionHierarchyLevel | null;

  @ApiPropertyOptional()
  hierarchyJustification?: string | null;

  @ApiPropertyOptional()
  verificationNote?: string | null;

  @ApiProperty({ enum: ImmediateActionStatus })
  status: ImmediateActionStatus;

  @ApiProperty({ enum: ImmediateActionEvidenceType })
  evidenceType: ImmediateActionEvidenceType;

  @ApiPropertyOptional({ type: () => BaseUserDTO })
  verifiedBy?: BaseUserDTO;

  @ApiPropertyOptional()
  verifiedAt?: number;

  @ApiPropertyOptional()
  closedAt?: number;

  @ApiPropertyOptional()
  appliedAt?: number;

  @ApiPropertyOptional()
  rejectionExplanation?: string;

  @ApiProperty()
  createdAt: number;

  @ApiProperty({ type: [ImmediateActionEvidenceResponse] })
  evidences: ImmediateActionEvidenceResponse[];

  @ApiProperty({ type: [ImmediateActionCommentResponse] })
  comments: ImmediateActionCommentResponse[];

  @ApiPropertyOptional()
  parentEntityId?: string;
}

export class ListActionsQueryDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  parentType?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsUUID()
  @IsOptional()
  parentId?: string;

  @ApiPropertyOptional({ enum: ImmediateActionStatus })
  @IsEnum(ImmediateActionStatus)
  @IsOptional()
  status?: ImmediateActionStatus;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  assigneeId?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  verifierId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  overdue?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  page?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  perPage?: number;
}

export class CreateActionDto {
  @ApiProperty({ example: 'nc' })
  @IsString()
  @IsNotEmpty()
  parentType: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  @IsNotEmpty()
  parentId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  assigneeUserId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  verifierUserId: string;

  @ApiPropertyOptional({ description: 'Unix time in milliseconds.' })
  @IsNumber()
  @IsOptional()
  dueDate?: number;

  @ApiPropertyOptional({ enum: ActionPriority })
  @IsEnum(ActionPriority)
  @IsOptional()
  priority?: ActionPriority;

  @ApiPropertyOptional({ enum: ActionHierarchyLevel })
  @IsEnum(ActionHierarchyLevel)
  @IsOptional()
  hierarchyLevel?: ActionHierarchyLevel;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  hierarchyJustification?: string;

  @ApiPropertyOptional({ enum: ImmediateActionEvidenceType })
  @IsEnum(ImmediateActionEvidenceType)
  @IsOptional()
  evidenceType?: ImmediateActionEvidenceType;
}

export class UpdateActionDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  assigneeUserId?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  verifierUserId?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  dueDate?: number;

  @ApiPropertyOptional({ enum: ActionPriority })
  @IsEnum(ActionPriority)
  @IsOptional()
  priority?: ActionPriority;

  @ApiPropertyOptional({ enum: ActionHierarchyLevel })
  @IsEnum(ActionHierarchyLevel)
  @IsOptional()
  hierarchyLevel?: ActionHierarchyLevel | null;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  hierarchyJustification?: string | null;

  @ApiPropertyOptional({ enum: ImmediateActionEvidenceType })
  @IsEnum(ImmediateActionEvidenceType)
  @IsOptional()
  evidenceType?: ImmediateActionEvidenceType;
}

export class UpdateActionStatusDto {
  @ApiProperty({ enum: [ImmediateActionStatus.OPEN, ImmediateActionStatus.READY_FOR_VERIFICATION] })
  @IsIn([ImmediateActionStatus.OPEN, ImmediateActionStatus.READY_FOR_VERIFICATION])
  status: ImmediateActionStatus.OPEN | ImmediateActionStatus.READY_FOR_VERIFICATION;
}

export class VerifyActionDto {
  @ApiProperty({ enum: [ImmediateActionStatus.VERIFIED, ImmediateActionStatus.REJECTED] })
  @IsIn([ImmediateActionStatus.VERIFIED, ImmediateActionStatus.REJECTED])
  outcome: ImmediateActionStatus.VERIFIED | ImmediateActionStatus.REJECTED;

  @ApiPropertyOptional({ minLength: 10 })
  @IsString()
  @IsOptional()
  @MinLength(10)
  verificationNote?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  rejectionExplanation?: string;
}