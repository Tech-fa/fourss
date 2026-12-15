import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import CorImportDialog from './cor-import-dialog.vue'

vi.mock('./endpoints', () => ({
    downloadCorQuestionTemplate: vi.fn(),
    importCorQuestions: vi.fn()
}))

describe('cor-import-dialog', () => {
    beforeEach(() => {
        setActivePinia(createPinia())
    })

    it('labels the template, file and import controls', () => {
        const wrapper = mount(CorImportDialog, {
            props: { open: true },
            global: { plugins: [i18n] }
        })
        expect(wrapper.text()).toContain('Download question template')
        expect(wrapper.text()).toContain('COR question file (CSV or XLSX)')
        expect(wrapper.text()).toContain('Import questions')
        expect(wrapper.find('input#cor-import-file').attributes('name')).toBe('corQuestionFile')
    })
})