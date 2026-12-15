import { DateTime } from 'luxon'

export const DEFAULT_SITE_TIME_ZONE = 'America/Toronto'

const localeTag = (locale: string) => {
    if (locale === 'ar') return 'ar'
    if (locale === 'fr') return 'fr'
    return 'en'
}

/**
 * Format an epoch-ms instant in a site's IANA zone for display (date + zone abbreviation).
 */
export function formatSiteTimestamp(
    timestampMs: number,
    timeZone: string = DEFAULT_SITE_TIME_ZONE,
    locale: string = 'en'
): string {
    const dt = DateTime.fromMillis(timestampMs, { zone: 'utc' })
        .setZone(timeZone || DEFAULT_SITE_TIME_ZONE)
        .setLocale(localeTag(locale))

    const datePart = dt.toLocaleString({
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    })
    const abbr = dt.setLocale('en').toFormat('ZZZZ')
    return `${datePart} (${abbr})`
}