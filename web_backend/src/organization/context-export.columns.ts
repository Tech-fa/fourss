import type { ExportColumn } from '../export/export.types';

export type ContextIssueExportRow = {
  kind: string;
  title: string;
  issueType: string;
  category: string;
  effect: string;
  climateRelevant: string;
  teamName: string;
  ownerName: string;
  reviewDate: number;
  status: string;
};

export type InterestedPartyExportRow = {
  name: string;
  partyType: string;
  category: string;
  needsExpectations: string;
  legalRequirement: string;
  howAddressed: string;
  teamName: string;
  ownerName: string;
  reviewDate: number;
  status: string;
};

export const CONTEXT_ISSUE_EXPORT_COLUMNS: ExportColumn<ContextIssueExportRow>[] =
  [
    { key: 'kind', header: 'columns.contextIssue.kind', type: 'string', width: 22 },
    { key: 'title', header: 'columns.contextIssue.title', type: 'string', width: 28 },
    {
      key: 'issueType',
      header: 'columns.contextIssue.issueType',
      type: 'string',
      width: 14,
    },
    {
      key: 'category',
      header: 'columns.contextIssue.category',
      type: 'string',
      width: 16,
    },
    { key: 'effect', header: 'columns.contextIssue.effect', type: 'string', width: 14 },
    {
      key: 'climateRelevant',
      header: 'columns.contextIssue.climateRelevant',
      type: 'string',
      width: 14,
    },
    { key: 'teamName', header: 'columns.contextIssue.team', type: 'string', width: 18 },
    { key: 'ownerName', header: 'columns.contextIssue.owner', type: 'string', width: 20 },
    {
      key: 'reviewDate',
      header: 'columns.contextIssue.reviewDate',
      type: 'datetime',
      width: 18,
    },
    { key: 'status', header: 'columns.contextIssue.status', type: 'string', width: 12 },
  ];

export const INTERESTED_PARTY_EXPORT_COLUMNS: ExportColumn<InterestedPartyExportRow>[] =
  [
    { key: 'name', header: 'columns.interestedParty.name', type: 'string', width: 24 },
    {
      key: 'partyType',
      header: 'columns.interestedParty.partyType',
      type: 'string',
      width: 14,
    },
    {
      key: 'category',
      header: 'columns.interestedParty.category',
      type: 'string',
      width: 20,
    },
    {
      key: 'needsExpectations',
      header: 'columns.interestedParty.needsExpectations',
      type: 'string',
      width: 36,
    },
    {
      key: 'legalRequirement',
      header: 'columns.interestedParty.legalRequirement',
      type: 'string',
      width: 16,
    },
    {
      key: 'howAddressed',
      header: 'columns.interestedParty.howAddressed',
      type: 'string',
      width: 28,
    },
    {
      key: 'teamName',
      header: 'columns.interestedParty.team',
      type: 'string',
      width: 18,
    },
    {
      key: 'ownerName',
      header: 'columns.interestedParty.owner',
      type: 'string',
      width: 20,
    },
    {
      key: 'reviewDate',
      header: 'columns.interestedParty.reviewDate',
      type: 'datetime',
      width: 18,
    },
    {
      key: 'status',
      header: 'columns.interestedParty.status',
      type: 'string',
      width: 12,
    },
  ];