import { ApiProperty } from '@nestjs/swagger';
import type { InboxKind } from './inbox-source.registry';
import type { TaskDueUrgency } from '../user/user-linked-records';

export class InboxItemDto {
  @ApiProperty()
  type: string;

  @ApiProperty({
    enum: ['action', 'approval', 'acknowledgement', 'review', 'training', 'other'],
  })
  kind: InboxKind;

  @ApiProperty()
  labelKey: string;

  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ nullable: true })
  context: string | null;

  @ApiProperty()
  route: string;

  @ApiProperty({ nullable: true })
  dueDate: number | null;

  @ApiProperty({ nullable: true })
  status: string | null;

  @ApiProperty({ nullable: true })
  createdAt: number | null;

  @ApiProperty({
    nullable: true,
    enum: ['overdue', 'due_soon', 'scheduled'],
  })
  urgency: TaskDueUrgency | null;
}

export class InboxListResponseDto {
  @ApiProperty({ type: [InboxItemDto] })
  items: InboxItemDto[];
}

export class InboxSummaryResponseDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  overdue: number;

  @ApiProperty()
  dueSoon: number;
}