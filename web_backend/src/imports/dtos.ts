import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { ImportBatchStatus, ImportBatchSummary } from './import-batch.entity';
import type { ImportRowError, ImportRowResult } from './import-kind.registry';

export class ImportColumnDto {
  @ApiProperty()
  name: string;

  @ApiProperty()
  required: boolean;

  @ApiProperty()
  description: string;
}

export class ImportKindPermissionDto {
  @ApiProperty()
  subject: string;

  @ApiProperty({ type: [String] })
  actions: string[];
}

export class ImportKindDto {
  @ApiProperty()
  kind: string;

  @ApiProperty()
  labelKey: string;

  @ApiProperty({ type: ImportKindPermissionDto })
  permission: ImportKindPermissionDto;

  @ApiProperty({ type: [ImportColumnDto] })
  columns: ImportColumnDto[];
}

export class ImportKindsResponseDto {
  @ApiProperty({ type: [ImportKindDto] })
  kinds: ImportKindDto[];
}

export class ImportRowErrorDto implements ImportRowError {
  @ApiProperty()
  column: string;

  @ApiProperty()
  code: string;

  @ApiPropertyOptional({ type: Object, additionalProperties: { type: 'string' } })
  params?: Record<string, string>;
}

export class ImportRowResultDto implements ImportRowResult {
  @ApiProperty()
  row: number;

  @ApiProperty({ type: Object, additionalProperties: { type: 'string' } })
  data: Record<string, string>;

  @ApiProperty({ type: [ImportRowErrorDto] })
  errors: ImportRowErrorDto[];
}

export class ImportBatchSummaryDto implements ImportBatchSummary {
  @ApiProperty()
  created: number;

  @ApiProperty()
  updated: number;

  @ApiProperty()
  unchanged: number;
}

export class ImportBatchResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  kind: string;

  @ApiProperty({ enum: ['preview', 'committed', 'discarded', 'expired'] })
  status: ImportBatchStatus;

  @ApiProperty()
  fileName: string;

  @ApiProperty()
  rowCount: number;

  @ApiProperty()
  errorCount: number;

  @ApiProperty({ type: [ImportRowResultDto] })
  rows: ImportRowResultDto[];

  @ApiPropertyOptional({ type: ImportBatchSummaryDto })
  summary: ImportBatchSummaryDto | null;

  @ApiProperty()
  createdById: string;

  @ApiProperty()
  createdAt: number;

  @ApiPropertyOptional()
  committedAt: number | null;

  @ApiProperty()
  expiresAt: number;
}

export class ImportCommitResultDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: ['committed'] })
  status: 'committed';

  @ApiProperty({ type: ImportBatchSummaryDto })
  summary: ImportBatchSummaryDto;

  @ApiProperty()
  committedAt: number;
}