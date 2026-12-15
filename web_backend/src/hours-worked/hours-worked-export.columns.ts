import type { ExportColumn } from '../export/export.types';

export type HoursWorkedExportRow = {
  siteName: string;
  siteCode: string;
  period: string;
  employeeHours: number;
  contractorHours: number;
  totalHours: number;
  source: string;
  note: string;
};

export const HOURS_WORKED_EXPORT_COLUMNS: ExportColumn<HoursWorkedExportRow>[] =
  [
    {
      key: 'siteName',
      header: 'columns.hoursWorked.siteName',
      type: 'string',
      width: 20,
    },
    {
      key: 'siteCode',
      header: 'columns.hoursWorked.siteCode',
      type: 'string',
      width: 12,
    },
    {
      key: 'period',
      header: 'columns.hoursWorked.period',
      type: 'string',
      width: 14,
    },
    {
      key: 'employeeHours',
      header: 'columns.hoursWorked.employeeHours',
      type: 'number',
      width: 12,
    },
    {
      key: 'contractorHours',
      header: 'columns.hoursWorked.contractorHours',
      type: 'number',
      width: 12,
    },
    {
      key: 'totalHours',
      header: 'columns.hoursWorked.totalHours',
      type: 'number',
      width: 12,
    },
    {
      key: 'source',
      header: 'columns.hoursWorked.source',
      type: 'string',
      width: 14,
    },
    {
      key: 'note',
      header: 'columns.hoursWorked.note',
      type: 'string',
      width: 30,
    },
  ];