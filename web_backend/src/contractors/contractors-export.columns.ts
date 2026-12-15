import type { ExportColumn } from '../export/export.types';
import type { CertificateStatus } from './certificate-status';

export type ContractorExportRow = {
  name: string;
  trade: string;
  status: string;
  sites: string;
  wsibClearanceNumber: string;
  wsibExpiry: number | null;
  wsibStatus: CertificateStatus;
  insurer: string;
  insuranceExpiry: number | null;
  insuranceStatus: CertificateStatus;
  corStatus: string;
  corExpiry: number | null;
  prequalificationResult: string;
  ownerName: string;
  primaryContact: string;
};

export const CONTRACTOR_EXPORT_COLUMNS: ExportColumn<ContractorExportRow>[] = [
  { key: 'name', header: 'columns.contractor.name', type: 'string', width: 24 },
  { key: 'trade', header: 'columns.contractor.trade', type: 'string', width: 18 },
  { key: 'status', header: 'columns.contractor.status', type: 'string', width: 12 },
  { key: 'sites', header: 'columns.contractor.sites', type: 'string', width: 28 },
  {
    key: 'wsibClearanceNumber',
    header: 'columns.contractor.wsibClearanceNumber',
    type: 'string',
    width: 18,
  },
  {
    key: 'wsibExpiry',
    header: 'columns.contractor.wsibExpiry',
    type: 'datetime',
    width: 16,
  },
  {
    key: 'wsibStatus',
    header: 'columns.contractor.wsibStatus',
    type: 'enum',
    enumPrefix: 'certificateStatus',
    width: 14,
  },
  { key: 'insurer', header: 'columns.contractor.insurer', type: 'string', width: 18 },
  {
    key: 'insuranceExpiry',
    header: 'columns.contractor.insuranceExpiry',
    type: 'datetime',
    width: 16,
  },
  {
    key: 'insuranceStatus',
    header: 'columns.contractor.insuranceStatus',
    type: 'enum',
    enumPrefix: 'certificateStatus',
    width: 14,
  },
  {
    key: 'corStatus',
    header: 'columns.contractor.corStatus',
    type: 'enum',
    enumPrefix: 'cor_status',
    width: 18,
  },
  {
    key: 'corExpiry',
    header: 'columns.contractor.corExpiry',
    type: 'datetime',
    width: 16,
  },
  {
    key: 'prequalificationResult',
    header: 'columns.contractor.prequalificationResult',
    type: 'enum',
    enumPrefix: 'prequalification_result',
    width: 22,
  },
  { key: 'ownerName', header: 'columns.contractor.owner', type: 'string', width: 20 },
  {
    key: 'primaryContact',
    header: 'columns.contractor.primaryContact',
    type: 'string',
    width: 22,
  },
];