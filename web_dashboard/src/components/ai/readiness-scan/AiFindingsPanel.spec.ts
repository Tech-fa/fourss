import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import AiFindingsPanel from './AiFindingsPanel.vue'

const sample = {
    id: 'f-1',
    gapItemId: 'item-1',
    clauseId: 'c-1',
    aspect: 'documented' as const,
    proposedResult: 'conforming',
    findingText: 'Policy describes the process.',
    status: 'pending',
    searchedSourceIds: null,
    citations: [
        {
            id: 'cit-1',
            sourceType: 'document',
            documentId: 'doc-1',
            documentTitle: 'OH&S Manual',
            page: 4,
            passage: 'We maintain documented procedures.',
            recordType: null,
            recordId: null,
        },
    ],
}

describe('AiFindingsPanel (AC-7)', () => {
    it('shows proposed result, text, citations, and accessible decision buttons', () => {
        const wrapper = mount(AiFindingsPanel, {
            props: { findings: [sample] },
            global: {
                plugins: [i18n],
                stubs: { AppButton: { template: '<button><slot /></button>' } },
            },
        })
        const text = wrapper.text()
        expect(text).toContain('conforming')
        expect(text).toContain(sample.findingText)
        expect(text).toContain('OH&S Manual')
        expect(text).toContain('4')
        expect(text).toContain(sample.citations[0].passage)
        expect(wrapper.find('[test-id="readiness-finding-accept"]').exists()).toBe(true)
        expect(wrapper.find('[test-id="readiness-finding-reject"]').exists()).toBe(true)
        expect(
            wrapper.find('[aria-label*="Accept AI documented finding"]').exists(),
        ).toBe(true)
    })
})