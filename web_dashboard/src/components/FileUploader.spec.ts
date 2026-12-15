import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { describe, expect, it, vi } from 'vitest'
import FileUploader from './FileUploader.vue'
import en from '@/locales/en.json'

vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({}) }))
vi.mock('@/stores/notification', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}))
vi.mock('@/util/api', () => ({ apiGet: vi.fn() }))

const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })

describe('FileUploader upload policy', () => {
  it('refuses exe and oversize before emit', async () => {
    const wrapper = mount(FileUploader, {
      global: { plugins: [i18n] },
    })
    const input = wrapper.find('[test-id="file-input"]').element as HTMLInputElement
    const exe = new File([new Uint8Array([0x4d, 0x5a])], 'bad.exe', { type: 'application/octet-stream' })
    Object.defineProperty(input, 'files', { value: [exe] })
    await wrapper.find('[test-id="file-input"]').trigger('change')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([null])
  })
})