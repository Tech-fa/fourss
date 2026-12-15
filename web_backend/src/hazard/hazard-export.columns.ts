import type { ExportColumn } from '../export/export.types';

export type HazardExportRow = {
  name: string;
  hazardTypeName: string;
  description: string;
  linkedAssessmentsCount: number;
  createdByName: string;
  createdAt: number;
};

export const HAZARD_EXPORT_COLUMNS: ExportColumn<HazardExportRow>[] = [
  { key: 'name', header: 'columns.hazard.name', type: 'string', width: 24 },
  {
    key: 'hazardTypeName',
    header: 'columns.hazard.hazardType',
    type: 'string',
    width: 18,
  },
  {
    key: 'description',
    header: 'columns.hazard.description',
    type: 'string',
    width: 40,
  },
  {
    key: 'linkedAssessmentsCount',
    header: 'columns.hazard.linkedAssessmentsCount',
    type: 'number',
    width: 12,
  },
  {
    key: 'createdByName',
    header: 'columns.hazard.createdBy',
    type: 'string',
    width: 20,
  },
  {
    key: 'createdAt',
    header: 'columns.hazard.createdAt',
    type: 'datetime',
    width: 18,
  },
];