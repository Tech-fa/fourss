import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { coverageCellPresentation } from './program-coverage-cells'
import {
    getAuditProgramCoverage,
    getAuditFrequencySuggestions,
    recordAuditFrequencyDecision
} from './endpoints'

vi.mock('@/util/api', () => ({
    apiGet: vi.fn(),
    apiPost: vi.fn(),
    apiPut: vi.fn(),
    apiDelete: vi.fn()
}))

vi.mock('../standards/endpoints', () => ({
    fetchStandardsLibrary: vi.fn().mockResolvedValue([
        {
            id: 'std-1',
            name: 'ISO 45001',
            versions: [{ id: 'ver-1', label: '2018', year: 2018, status: 'active', key: 'iso' }]
        }
    ])
}))

describe('program coverage', () => {
    it('maps cell status to icon, label, and color class', () => {
        const t = (key: string) =>
            ({
                'audit.coverage.status_audited': 'Audited',
                'audit.coverage.status_planned': 'Planned',
                'audit.coverage.status_not_covered': 'Not covered'
            })[key] || key

        expect(coverageCellPresentation('audited', t).label).toBe('Audited')
        expect(coverageCellPresentation('planned', t).icon).toContain('calendar')
        expect(coverageCellPresentation('not_covered', t).className).toContain('neutral')
    })

    it('calls coverage and planning endpoints', async () => {
        const { apiGet, apiPost } = await import('@/util/api')
        ;(apiGet as any).mockResolvedValue({ years: [2025], clauseRows: [], siteRows: [], processRows: [], summary: {} })
        ;(apiPost as any).mockResolvedValue({ decision: { id: 'd1' } })

        const auth = { state: { token: 't' } } as any
        await getAuditProgramCoverage('prog-1', 'ver-1', auth)
        expect(apiGet).toHaveBeenCalledWith(
            '/audits/programs/prog-1/coverage?standardVersionId=ver-1',
            auth
        )

        await getAuditFrequencySuggestions('prog-1', auth)
        expect(apiGet).toHaveBeenCalledWith('/audits/programs/prog-1/frequency-suggestions', auth)

        await recordAuditFrequencyDecision(
            'prog-1',
            { subjectType: 'site', siteId: 's1', decision: 'accepted' },
            auth
        )
        expect(apiPost).toHaveBeenCalledWith(
            '/audits/programs/prog-1/frequency-decisions',
            { subjectType: 'site', siteId: 's1', decision: 'accepted' },
            auth
        )
    })

    it('mounts coverage view with version selector', async () => {
        const { default: ProgramCoverage } = await import('./program-coverage.vue')
        const { apiGet } = await import('@/util/api')
        ;(apiGet as any).mockResolvedValue({
            years: [2025],
            clauseRows: [],
            siteRows: [],
            processRows: [],
            summary: {
                applicableLeafClauses: 1,
                applicableLeafClausesAuditedInCycle: 0,
                applicableLeafClauseAuditedPercent: 0,
                activeSites: 1,
                sitesAuditedAtLeastOnceInCycle: 0,
                siteAuditedPercent: 0
            }
        })

        const wrapper = mount(ProgramCoverage, {
            props: { programId: 'prog-1' },
            global: { plugins: [createPinia(), i18n] }
        })

        await vi.waitFor(() => {
            expect(wrapper.find('[test-id="coverage-standard-version-select"]').exists()).toBe(true)
        })
    })
})