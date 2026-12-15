import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import QuestionModal from './question-modal.vue'

vi.mock('@/components/standards/endpoints', () => ({
  searchClauses: vi.fn(async (q: string) =>
    q.includes('6.1')
      ? [{ id: 'c-612', number: '6.1.2', title: 'Hazard identification' }]
      : []
  )
}))

vi.mock('@/util/api', () => ({
  apiGet: vi.fn()
}))

describe('question modal clause picker', () => {
  it('renders clause multiselect and passes clauseIds on submit', async () => {
    const onSubmit = vi.fn()
    const wrapper = mount(QuestionModal, {
      props: {
        questionTypes: [{ id: 1, name: 'Yes/No/NA' }],
        onClose: () => {},
        onSubmit
      },
      global: { plugins: [createPinia(), i18n] }
    })

    expect(wrapper.find('[test-id="question-clauses-multiselect"]').exists()).toBe(true)

    const { searchClauses } = await import('@/components/standards/endpoints')
    await (wrapper.vm as any).searchClauses('6.1')
    await new Promise((r) => setTimeout(r, 300))
    expect(searchClauses).toHaveBeenCalled()

    ;(wrapper.vm as any).formData.questionType = { name: 'Yes/No/NA' }
    ;(wrapper.vm as any).selectedClauses = [
      { id: 'c-612', number: '6.1.2', title: 'Hazard identification' }
    ]

    ;(wrapper.vm as any).handleSubmit({
      questionText: 'Is the process documented?',
      guidanceNotes: '',
      reference: 'Clause 6.1.2'
    })

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        clauseIds: ['c-612'],
        reference: 'Clause 6.1.2'
      })
    )
  })
})