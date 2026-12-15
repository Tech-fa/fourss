import { describe, expect, it } from 'vitest'
import { CONSULTATION_RECORD_TYPES } from './consultation-record-types'

// Mirror backend registered types for panel prop contract.
const REGISTERED = Object.values(CONSULTATION_RECORD_TYPES)

describe('ConsultationPanel record types', () => {
    it('supports all five registered parent types', () => {
        for (const type of [
            'document',
            'risk_assessment',
            'hazard',
            'audit_programme',
            'nc_investigation'
        ]) {
            expect(REGISTERED).toContain(type)
        }
        expect(REGISTERED).toHaveLength(5)
    })
})