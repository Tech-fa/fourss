import { describe, expect, it } from 'vitest'
import { organizationProfileSchema, validateOrganizationProfile } from './profile-validation'

describe('organization profile validation (AC-8)', () => {
    it('rejects non-numeric WSIB firm number and invalid rate groups', async () => {
        await expect(
            organizationProfileSchema.validate({
                legalName: 'Acme',
                wsibFirmNumber: 'ABC',
            })
        ).rejects.toThrow()

        await expect(
            organizationProfileSchema.validate({
                legalName: 'Acme',
                wsibRateGroups: [{ number: '1234567', description: 'x' }],
            })
        ).rejects.toThrow()
    })

    it('accepts a valid minimal profile', async () => {
        const errors = await validateOrganizationProfile({
            legalName: 'Acme Inc.',
            wsibFirmNumber: '12345',
            wsibRateGroups: [{ number: '123', description: 'Construction' }],
            effectiveHeadcount: 10,
        })
        expect(errors).toEqual({})
    })
})