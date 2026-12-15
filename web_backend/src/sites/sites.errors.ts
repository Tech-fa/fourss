import { catalogHttpError } from '../common/errors/catalog-http-error';

export const SITE_ERROR_MAP = {
  SITE_001: { message: 'Site not found' },
  SITE_002: { message: 'Duplicate site name' },
  SITE_003: { message: 'Duplicate site code' },
  SITE_004: { message: 'Invalid time zone' },
  SITE_005: { message: 'active_to must be on or after active_from' },
  SITE_006: { message: 'Only one main office is allowed' },
  SITE_007: { message: 'Site is not active or has been deleted' },
  SITE_008: { message: 'Site area not found' },
  SITE_009: { message: 'Site area does not belong to this site' },
  SITE_010: { message: 'Site area is inactive' },
  SITE_011: { message: 'A site area requires a site' },
  SITE_012: { message: 'Duplicate site area name within the site' },
  SITE_013: { message: 'Site cannot be deleted while assigned as a primary site' },
  SITE_014: { message: 'Site area not found under this site' },
} as const;

export type SiteErrorCode = keyof typeof SITE_ERROR_MAP;

export function siteHttpError(
  code: SiteErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(SITE_ERROR_MAP, code, options);
}