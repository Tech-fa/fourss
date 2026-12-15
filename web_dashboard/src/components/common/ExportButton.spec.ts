import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import ExportButton from './ExportButton.vue'

const apiGet = vi.fn()
const showToast = vi.fn()

vi.mock('@/util/api', () => ({
    apiGet: (...args: unknown[]) => apiGet(...args),
}))

vi.mock('@/stores/auth', () => ({
    useAuthStore: () => ({ state: { token: 't' } }),
}))

vi.mock('@/stores/notification', () => ({
    useToast: () => ({ showToast }),
}))

describe('ExportButton', () => {
    const i18n = createI18n({
        legacy: false,
        locale: 'en',
        messages: {
            en: {
                export: {
                    buttonLabel: 'Export',
                    toExcel: 'Export to Excel',
                    toPdf: 'Export to PDF',
                    menuLabel: 'Export formats',
                    failed: 'Export failed',
                },
                common: { error: 'Error' },
                errors: {
                    export: {
                        EXPORT_001: 'Too many rows',
                    },
                },
            },
        },
    });

    beforeEach(() => {
        apiGet.mockReset();
        showToast.mockReset();
    });

    it('requests xlsx with filters and disables while loading (AC-7)', async () => {
        let resolve!: (v: Blob) => void;
        apiGet.mockImplementation(
            () =>
                new Promise<Blob>((r) => {
                    resolve = r;
                }),
        );
        const anchorClick = vi.fn();
        const realCreateElement = document.createElement.bind(document);
        vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
            if (tag === 'a') {
                return { click: anchorClick, href: '', download: '' } as unknown as HTMLAnchorElement;
            }
            return realCreateElement(tag);
        });
        vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:1');
        vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

        const wrapper = mount(ExportButton, {
            global: { plugins: [i18n] },
            props: {
                endpoint: 'non-conformities/export',
                formats: ['xlsx'],
                filenameBase: 'non-conformities',
                filterParams: { status: 'OPEN', search: 'oil' },
            },
        });

        expect(wrapper.text()).toContain('Export to Excel');
        const button = wrapper.get('[data-testid="export-button"]');
        const clickPromise = button.trigger('click');
        await wrapper.vm.$nextTick();
        expect(button.attributes('disabled')).not.toBeUndefined();
        resolve(new Blob(['x']));
        await clickPromise;
        expect(apiGet).toHaveBeenCalledWith(
            'non-conformities/export',
            expect.anything(),
            expect.objectContaining({ format: 'xlsx', status: 'OPEN', search: 'oil' }),
            'blob',
        );
        expect(anchorClick).toHaveBeenCalled();
    });

    it('shows catalogued export errors (AC-7)', async () => {
        apiGet.mockRejectedValue({
            response: { data: { key: 'EXPORT_001', message: 'Too many rows' } },
        });
        const wrapper = mount(ExportButton, {
            global: { plugins: [i18n] },
            props: {
                endpoint: 'hazards/export',
                formats: ['xlsx', 'pdf'],
                filenameBase: 'hazards',
            },
        });
        await wrapper.get('[data-testid="export-button"]').trigger('click');
        expect(wrapper.text()).toContain('Export to Excel');
        expect(wrapper.text()).toContain('Export to PDF');
        await wrapper.get('[data-testid="export-format-xlsx"]').trigger('click');
        await wrapper.vm.$nextTick();
        expect(showToast).toHaveBeenCalledWith(
            'Error',
            'Too many rows',
            'error',
        );
    });
});