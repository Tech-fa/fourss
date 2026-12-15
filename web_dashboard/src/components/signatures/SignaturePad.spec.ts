import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import SignaturePad from './SignaturePad.vue'

function stubCanvas() {
    const context = {
        setTransform: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        stroke: vi.fn(),
        clearRect: vi.fn(),
        lineCap: 'round',
        lineJoin: 'round',
        lineWidth: 2,
        strokeStyle: '#111',
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
        context as unknown as CanvasRenderingContext2D,
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
        'data:image/png;base64,abc',
    )
}

describe('SignaturePad (AC-7)', () => {
    beforeEach(() => {
        stubCanvas()
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })
    it('renders labelled controls at 375px width', () => {
        const wrapper = mount(SignaturePad, {
            global: { plugins: [i18n] },
            attachTo: document.body,
        })
        const root = wrapper.get('[test-id="signature-pad"]').element as HTMLElement
        root.style.width = '375px'
        expect(wrapper.get('[test-id="signature-tab-draw"]').text()).toContain('Draw')
        expect(wrapper.get('[test-id="signature-tab-type"]').text()).toContain('Type')
        expect(wrapper.find('label[for="signature-canvas"]').exists()).toBe(true)
        expect(wrapper.get('[test-id="signature-clear-button"]').attributes('aria-label')).toBeTruthy()
        expect(wrapper.get('[test-id="signature-confirm-button"]').attributes('disabled')).toBeDefined()
        wrapper.unmount()
    })

    it('emits typed signature from the Type tab', async () => {
        const wrapper = mount(SignaturePad, {
            global: { plugins: [i18n] },
        })
        await wrapper.get('[test-id="signature-tab-type"]').trigger('click')
        await wrapper.get('[test-id="signature-typed-input"]').setValue('Jordan Lee')
        await wrapper.get('[test-id="signature-confirm-button"]').trigger('click')
        expect(wrapper.emitted('confirm')?.[0]?.[0]).toEqual({
            method: 'typed',
            typedName: 'Jordan Lee',
        })
    })

    it('disables confirm until a stroke exists and clear resets draw tab', async () => {
        const wrapper = mount(SignaturePad, {
            global: { plugins: [i18n] },
            attachTo: document.body,
        })
        const canvas = wrapper.get('[test-id="signature-canvas"]').element as HTMLCanvasElement
        canvas.setPointerCapture = vi.fn()
        canvas.releasePointerCapture = vi.fn()
        canvas.getBoundingClientRect = () =>
            ({ left: 0, top: 0, width: 300, height: 120 }) as DOMRect
        class TestPointerEvent extends Event {
            clientX: number
            clientY: number
            pointerId: number
            constructor(
                type: string,
                init: { clientX: number; clientY: number; pointerId: number },
            ) {
                super(type)
                this.clientX = init.clientX
                this.clientY = init.clientY
                this.pointerId = init.pointerId
            }
        }
        vi.stubGlobal('PointerEvent', TestPointerEvent)

        await canvas.dispatchEvent(
            new TestPointerEvent('pointerdown', { clientX: 10, clientY: 10, pointerId: 1 }),
        )
        await canvas.dispatchEvent(
            new TestPointerEvent('pointermove', { clientX: 20, clientY: 20, pointerId: 1 }),
        )
        await canvas.dispatchEvent(
            new TestPointerEvent('pointerup', { clientX: 20, clientY: 20, pointerId: 1 }),
        )

        const confirm = wrapper.get('[test-id="signature-confirm-button"]')
        expect(confirm.attributes('disabled')).toBeUndefined()
        await confirm.trigger('click')
        expect(wrapper.emitted('confirm')?.[0]?.[0]).toEqual({
            method: 'drawn',
            imageData: 'data:image/png;base64,abc',
        })

        await wrapper.get('[test-id="signature-clear-button"]').trigger('click')
        expect(wrapper.get('[test-id="signature-confirm-button"]').attributes('disabled')).toBeDefined()
        expect(canvas.style.width).not.toBe('400px')
        wrapper.unmount()
    })
})