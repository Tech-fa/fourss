import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { ContentType } from '@/util/interfaces'
import CompareVersions from './compare-versions.vue'

const apiGet = vi.fn()
vi.mock('@/util/api', () => ({
    apiGet: (...args: unknown[]) => apiGet(...args)
}))

const routeQuery = vi.fn(() => ({} as Record<string, string>))
vi.mock('vue-router', () => ({
    useRoute: () => ({
        params: { id: 'doc-1' },
        get query() {
            return routeQuery()
        }
    })
}))

vi.mock('@/stores/auth', () => ({
    useAuthStore: () => ({ state: { userDetails: { fname: 'A', lname: 'B', email: 'a@b.com' } } })
}))

vi.mock('@/stores/notification', () => ({
    useToast: () => ({ showToast: vi.fn() })
}))

vi.mock('@/components/SuperDocEditor.vue', () => ({
    default: {
        name: 'SuperDocEditor',
        template: '<div />',
        methods: {
            runDiff: vi.fn()
        }
    }
}))

const i18n = createI18n({
    legacy: false,
    locale: 'en',
    messages: {
        en: {
            nav: { documents: 'Documents' },
            common: { error: 'Error' },
            document: {
                view: { breadcrumb_fallback: 'Document', version_by: 'By {fname} {lname}' },
                version_change: {
                    reason_label: 'Reason',
                    summary_label: 'Summary',
                    revision_kind_label: 'Kind',
                    revision_major: 'Major',
                    revision_minor: 'Minor',
                    initial_issue: 'Initial issue'
                },
                compare: {
                    version_a: 'A',
                    version_b: 'B',
                    select_placeholder: 'Select',
                    arrow_compare_title: 'Arrow',
                    compare_button: 'Compare',
                    editor_only: 'Editor only',
                    breadcrumb: 'Compare',
                    author_label: 'Author',
                    version_a_meta: 'Version {n}',
                    version_b_meta: 'Version {n}',
                    redline_unavailable_note: 'Note',
                    empty_state: 'Empty',
                    legend_removed: 'Removed',
                    legend_added: 'Added',
                    changes_only_tab: 'Changes',
                    full_redline_tab: 'Redline',
                    change_count: '{groups} / {paragraphs}',
                    change_group_label: 'Group {n}',
                    changes_only_error: 'Err',
                    no_changes_detected: 'None'
                },
                main: { status_labels: { published: 'Published', pending: 'Pending' } }
            }
        }
    }
})

const baseVersions = [
    {
        id: 1,
        versionNumber: 2,
        reasonForChange: 'Reason two',
        changes: 'Summary two',
        revisionKind: 'minor',
        createdAt: 1,
        createdBy: { id: 'u1', fname: 'Ann', lname: 'Lee' },
        status: 'published',
        content: 'x.docx',
        file: ''
    },
    {
        id: 2,
        versionNumber: 5,
        reasonForChange: 'Reason five',
        changes: 'Summary five',
        revisionKind: 'major',
        createdAt: 2,
        createdBy: { id: 'u2', fname: 'Bob', lname: 'Kay' },
        status: 'published',
        content: 'y.docx',
        file: ''
    }
]

describe('compare-versions.vue', () => {
    beforeEach(() => {
        apiGet.mockReset()
        routeQuery.mockReturnValue({})
    })

    it('preselects versions from query and shows metadata for editor documents', async () => {
        routeQuery.mockReturnValue({ a: '2', b: '5' })
        apiGet.mockResolvedValueOnce({
            id: 'doc-1',
            title: 'Fire procedure',
            contentType: ContentType.EDITOR,
            currentVersion: 5,
            versions: baseVersions
        })

        const wrapper = mount(CompareVersions, {
            global: { plugins: [i18n], stubs: { BreadCrums: true, Can: true, AppButton: true, Select2: true, Spinner: true } }
        })
        await flushPromises()

        const meta = wrapper.find('[test-id="compare-version-metadata"]')
        expect(meta.exists()).toBe(true)
        expect(meta.text()).toContain('Reason two')
        expect(meta.text()).toContain('Summary five')
        expect(meta.text()).toContain('Ann')
        expect(meta.text()).toContain('Bob')
    })

    it('shows editor-only note and metadata for file documents', async () => {
        routeQuery.mockReturnValue({ a: '2', b: '5' })
        apiGet.mockResolvedValueOnce({
            id: 'doc-1',
            title: 'Policy PDF',
            contentType: ContentType.FILE,
            currentVersion: 5,
            versions: baseVersions
        })

        const wrapper = mount(CompareVersions, {
            global: { plugins: [i18n], stubs: { BreadCrums: true, Can: true, AppButton: true, Select2: true, Spinner: true } }
        })
        await flushPromises()

        expect(wrapper.text()).toContain('Editor only')
        expect(wrapper.find('[test-id="compare-version-metadata"]').exists()).toBe(true)
    })
})