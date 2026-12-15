import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export const EXPORT_FORMATS = ['xlsx', 'pdf'] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export class ExportFormatQueryDto {
  @ApiProperty({ enum: EXPORT_FORMATS, description: 'Export file format.' })
  @IsIn(EXPORT_FORMATS)
  format: ExportFormat;
}