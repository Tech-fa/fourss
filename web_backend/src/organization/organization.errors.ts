import { catalogHttpError } from '../common/errors/catalog-http-error';

export const ORG_ERROR_MAP = {
  ORG_001: { message: 'Organization profile not found' },
  ORG_002: { message: 'Invalid WSIB firm number' },
  ORG_003: { message: 'Invalid WSIB rate group number' },
  ORG_004: { message: 'Invalid effective headcount' },
  ORG_005: { message: 'Invalid shift definition' },
  ORG_006: { message: 'Invalid risk complexity' },
  ORG_007: { message: 'OH&S scope not found' },
  ORG_008: { message: 'Scope exclusion requires justification of at least 10 characters' },
  ORG_009: { message: 'Document not found' },
  ORG_010: { message: 'One or more sites are invalid or inactive' },
} as const;

export const CONTEXT_ERROR_MAP = {
  CONTEXT_001: { message: 'Context issue not found' },
  CONTEXT_002: { message: 'Interested party not found' },
  CONTEXT_003: { message: 'A climate change determination already exists' },
  CONTEXT_004: { message: 'Invalid context issue fields for kind' },
  CONTEXT_005: { message: 'Linked context record is not accessible' },
} as const;

export type OrgErrorCode = keyof typeof ORG_ERROR_MAP;
export type ContextErrorCode = keyof typeof CONTEXT_ERROR_MAP;

export function orgHttpError(
  code: OrgErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(ORG_ERROR_MAP, code, options);
}

export function contextHttpError(
  code: ContextErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(CONTEXT_ERROR_MAP, code, options);
}