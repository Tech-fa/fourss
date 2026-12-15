/** Composite audience key when the row is team-only (no site). */
export const PSY_AUDIENCE_NO_SITE = '00000000-0000-0000-0000-000000000000';

export function audienceSiteId(siteId?: string | null): string {
  if (siteId && siteId !== PSY_AUDIENCE_NO_SITE) return siteId;
  return PSY_AUDIENCE_NO_SITE;
}

export function audienceSiteFromStorage(stored: string): string | null {
  return stored === PSY_AUDIENCE_NO_SITE ? null : stored;
}