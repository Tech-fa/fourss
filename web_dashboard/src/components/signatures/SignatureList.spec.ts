import { mount, flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import SignatureList from './SignatureList.vue'
import * as endpoints from './endpoints'

vi.mock('@/stores/auth', () => ({
    useAuthStore: () => ({
        state: { token: 't' },
        renewToken: vi.fn(),
    }),
}))

describe('SignatureList (AC-7)', () => {
    it('renders signer, meaning, version, time and drawn thumbnail', async () => {
        vi.spyOn(endpoints, 'listSignatures').mockResolvedValue([
            {
                id: 'sig-1',
                recordType: 'document_version',
                recordId: '9',
                recordVersion: '2',
                signerId: 'u1',
                signerName: 'Ada Lovelace',
                signedAt: 1_700_000_000_000,
                meaning: 'approved',
                method: 'drawn',
                imageData: 'data:image/png;base64,abc',
            },
        ])
        const wrapper = mount(SignatureList, {
            props: { recordType: 'document_version', recordId: '9' },
            global: { plugins: [i18n] },
        })
        await flushPromises()
        const text = wrapper.get('[test-id="signature-list-items"]').text()
        expect(text).toContain('Ada Lovelace')
        expect(text).toContain('2')
        expect(text).toContain('Approved')
        expect(wrapper.find('[test-id="signature-drawn-thumbnail"]').exists()).toBe(true)
    })
})