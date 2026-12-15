import type { ExportColumn } from '../export/export.types';

export type NonConformityExportRow = {
  name: string;
  problemStatement: string;
  teamName: string;
  typeName: string;
  categoryName: string;
  riskLevelName: string;
  status: string;
  dateReported: number;
  dueDate: number;
  responsibleName: string;
  representativeName: string;
  needsInvestigation: boolean;
  immediateActionsOpen: number;
  correctiveActionsOpen: number;
  createdAt: number;
};

export const NON_CONFORMITY_EXPORT_COLUMNS: ExportColumn<NonConformityExportRow>[] =
  [
    {
      key: 'name',
      header: 'columns.nc.reference',
      type: 'string',
      width: 14,
    },
    {
      key: 'problemStatement',
      header: 'columns.nc.problemStatement',
      type: 'string',
      width: 36,
    },
    {
      key: 'teamName',
      header: 'columns.nc.team',
      type: 'string',
      width: 18,
    },
    {
      key: 'typeName',
      header: 'columns.nc.type',
      type: 'string',
      width: 16,
    },
    {
      key: 'categoryName',
      header: 'columns.nc.category',
      type: 'string',
      width: 16,
    },
    {
      key: 'riskLevelName',
      header: 'columns.nc.riskLevel',
      type: 'string',
      width: 14,
    },
    {
      key: 'status',
      header: 'columns.nc.status',
      type: 'enum',
      enumPrefix: 'enums.ncStatus',
      width: 12,
    },
    {
      key: 'dateReported',
      header: 'columns.nc.dateReported',
      type: 'date',
      width: 14,
    },
    {
      key: 'dueDate',
      header: 'columns.nc.dueDate',
      type: 'date',
      width: 14,
    },
    {
      key: 'responsibleName',
      header: 'columns.nc.responsiblePerson',
      type: 'string',
      width: 20,
    },
    {
      key: 'representativeName',
      header: 'columns.nc.representative',
      type: 'string',
      width: 20,
    },
    {
      key: 'needsInvestigation',
      header: 'columns.nc.needsInvestigation',
      type: 'boolean',
      width: 12,
    },
    {
      key: 'immediateActionsOpen',
      header: 'columns.nc.immediateActionsOpen',
      type: 'number',
      width: 12,
    },
    {
      key: 'correctiveActionsOpen',
      header: 'columns.nc.correctiveActionsOpen',
      type: 'number',
      width: 12,
    },
    {
      key: 'createdAt',
      header: 'columns.nc.createdAt',
      type: 'datetime',
      width: 18,
    },
  ];