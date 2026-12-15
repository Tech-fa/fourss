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
    { key: 'siteName', headerKey: 'columns.hoursWorked.siteName' },
    { key: 'siteCode', headerKey: 'columns.hoursWorked.siteCode' },
    { key: 'period', headerKey: 'columns.hoursWorked.period' },
    { key: 'employeeHours', headerKey: 'columns.hoursWorked.employeeHours' },
    {
      key: 'contractorHours',
      headerKey: 'columns.hoursWorked.contractorHours',
    },
    { key: 'totalHours', headerKey: 'columns.hoursWorked.totalHours' },
    { key: 'source', headerKey: 'columns.hoursWorked.source' },
    { key: 'note', headerKey: 'columns.hoursWorked.note' },
  ];