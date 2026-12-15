import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import AuditStatusReasonDialog from './audit-status-reason-dialog.vue'

describe('audit postpone dialog', () => {
  it('requires a reason before confirm', async () => {
    const onConfirm = vi.fn()
    const wrapper = mount(AuditStatusReasonDialog, {
      props: {
        mode: 'cancel',
        onConfirm,
        onCancel: () => {}
      },
      global: { plugins: [createPinia(), i18n] }
    })

    await wrapper.find('form').trigger('submit.prevent')
    expect(onConfirm).not.toHaveBeenCalled()
    expect(wrapper.find('.text-red-600').text()).toContain('required')
  })
})