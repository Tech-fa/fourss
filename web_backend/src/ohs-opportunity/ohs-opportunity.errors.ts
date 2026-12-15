import { catalogHttpError } from '../common/errors/catalog-http-error';

export const OPP_ERROR_MAP = {
  OPP_001: { message: 'OH&S opportunity not found' },
  OPP_002: { message: 'Title is required and benefit level must be low, medium, or high' },
  OPP_003: { message: 'Owner must be a member of the owning team' },
  OPP_004: { message: 'Source risk assessment is not accessible' },
  OPP_005: { message: 'All actions must be verified before marking realized' },
  OPP_006: { message: 'A reason is required when status is not pursued' },
  OPP_007: { message: 'Team not found' },
} as const;

export type OppErrorCode = keyof typeof OPP_ERROR_MAP;

export function oppHttpError(
  code: OppErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(OPP_ERROR_MAP, code, options);
}