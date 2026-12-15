import { describe, expect, it } from 'vitest'
import { DEFAULT_SITE_TIME_ZONE, formatSiteTimestamp } from './site-time'

describe('formatSiteTimestamp (AC-7)', () => {
    const vancouverInstant = DateTimeFromIso('2027-01-01T05:00:00Z')

    it('formats Vancouver local date with zone abbreviation in English', () => {
        const text = formatSiteTimestamp(
            vancouverInstant,
            'America/Vancouver',
            'en'
        )
        expect(text).toContain('31')
        expect(text).toContain('December')
        expect(text).toContain('2026')
        expect(text).toMatch(/\(PST|PDT\)/)
    })

    it('defaults to America/Toronto when no site zone is given', () => {
        const text = formatSiteTimestamp(vancouverInstant)
        expect(text).toContain('January')
        expect(text).toContain('2027')
        expect(text).toMatch(/\(EST|EDT\)/)
    })

    it('formats in French', () => {
        const text = formatSiteTimestamp(
            vancouverInstant,
            'America/Vancouver',
            'fr'
        )
        expect(text.toLowerCase()).toMatch(/décembre|decembre/)
        expect(text).toContain('2026')
    })

    it('formats in Arabic', () => {
        const text = formatSiteTimestamp(
            vancouverInstant,
            'America/Vancouver',
            'ar'
        )
        expect(text.length).toBeGreaterThan(5)
        expect(text).toMatch(/\(PST|PDT\)/)
    })

    it('uses DEFAULT_SITE_TIME_ZONE constant', () => {
        expect(DEFAULT_SITE_TIME_ZONE).toBe('America/Toronto')
    })
})

function DateTimeFromIso(iso: string): number {
    return new Date(iso).getTime()
}