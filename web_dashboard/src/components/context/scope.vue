<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="p-4 sm:p-6 lg:p-8 space-y-6 max-w-4xl mx-auto">
            <div class="bg-white rounded-lg border shadow-sm">
                <div class="p-6 border-b">
                    <h2 class="text-lg">{{ t('context.scope.title') }}</h2>
                    <p class="text-neutral-500 text-sm">{{ t('context.scope.subtitle') }}</p>
                </div>

                <div v-if="loading" class="p-12 flex justify-center">
                    <Spinner width="8" />
                </div>

                <Form v-else @submit="handleSubmit" :initial-values="formValues" class="p-6 space-y-6">
                    <Notice
                        v-if="scopeRow?.noPublishedVersion && scopeRow?.documentId"
                        level="warning"
                        :description="t('context.scope.no_published_version_warning')"
                        test-id="scope-no-published-warning"
                    />

                    <div
                        v-if="scopeRow?.publishedVersion"
                        class="text-sm text-neutral-600 rounded-md border border-neutral-200 p-3"
                        test-id="scope-published-version"
                    >
                        {{
                            t('context.scope.published_version', {
                                number: scopeRow.publishedVersion.versionNumber,
                            })
                        }}
                    </div>

                    <AppTextareaForm
                        name="statement"
                        :label="t('context.scope.statement')"
                        :placeholder="t('context.scope.statement')"
                        :rules="(v: string) => (!v?.trim() ? t('context.scope.statement_required') : true)"
                        required
                        test-id="scope-statement"
                    />
                    <AppTextareaForm
                        name="activities"
                        :label="t('context.scope.activities')"
                        :placeholder="t('context.scope.activities')"
                        :rules="(v: string) => (!v?.trim() ? t('context.scope.activities_required') : true)"
                        required
                        test-id="scope-activities"
                    />
                    <AppTextareaForm
                        name="boundaries"
                        :label="t('context.scope.boundaries')"
                        :placeholder="t('context.scope.boundaries')"
                        test-id="scope-boundaries"
                    />

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.scope.controlled_document') }}
                        </label>
                        <SearcheableSelect
                            v-model="selectedDocument"
                            :values="documentOptions"
                            :display="(d?: DocumentOption) => d?.name || ''"
                            :placeholder="t('context.scope.document_placeholder')"
                            test-id="scope-document-select"
                        />
                    </div>

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.scope.covered_sites') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <SearcheableMultiSelect
                            v-model="selectedSites"
                            :results="siteOptions"
                            :display="(s?: SiteOption) => s?.name || ''"
                            :placeholder="t('context.scope.sites_placeholder')"
                            test-id="scope-sites-multiselect"
                        />
                        <p v-if="siteValidationError" class="text-xs text-red-600">
                            {{ siteValidationError }}
                        </p>
                    </div>

                    <div class="space-y-3 rounded-md border border-neutral-200 p-4">
                        <div class="flex items-center justify-between gap-2">
                            <label class="text-sm font-medium text-neutral-700">
                                {{ t('context.scope.exclusions') }}
                            </label>
                            <AppButton
                                type="button"
                                buttonStyle="secondary"
                                test-id="scope-add-exclusion"
                                @click="addExclusion"
                            >
                                {{ t('context.scope.add_exclusion') }}
                            </AppButton>
                        </div>
                        <div
                            v-for="(excl, index) in exclusions"
                            :key="index"
                            class="space-y-2 border-b border-neutral-100 pb-4"
                        >
                            <div class="space-y-1">
                                <label class="text-sm text-neutral-700">
                                    {{ t('context.scope.exclusion_description') }}
                                </label>
                                <input
                                    v-model="excl.description"
                                    type="text"
                                    class="block w-full rounded-md border-neutral-300 text-sm"
                                />
                            </div>
                            <div class="space-y-1">
                                <label class="text-sm text-neutral-700">
                                    {{ t('context.scope.exclusion_justification') }}
                                </label>
                                <textarea
                                    v-model="excl.justification"
                                    rows="2"
                                    class="block w-full rounded-md border-neutral-300 text-sm"
                                />
                            </div>
                            <AppButton
                                type="button"
                                buttonStyle="secondary"
                                @click="exclusions.splice(index, 1)"
                            >
                                {{ t('context.scope.remove_exclusion') }}
                            </AppButton>
                        </div>
                    </div>

                    <div class="flex justify-end gap-3 border-t pt-6">
                        <Can subject="ohs_scope" :actions="['update']">
                            <AppButton
                                buttonStyle="primary"
                                type="submit"
                                :loading="saving"
                                test-id="scope-save-button"
                            >
                                {{ t('common.save_changes') }}
                            </AppButton>
                        </Can>
                    </div>
                </Form>
            </div>

            <ClauseLinksPanel
                v-if="scopeRow"
                record-type="ohs_scope"
                :record-id="OHS_SCOPE_RECORD_ID"
                :can-edit="
                    authStore.hasPermissions({
                        subject: 'evidence_links',
                        actions: ['create', 'delete'],
                    }) &&
                    authStore.hasPermissions({ subject: 'ohs_scope', actions: ['update'] })
                "
                test-id="scope-clause-links"
            />
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Form } from 'vee-validate'
import BreadCrums from '@/components/breadCrums.vue'
import AppTextareaForm from '@/components/AppTextareaForm.vue'
import AppButton from '@/components/AppButton.vue'
import SearcheableSelect from '@/components/SearcheableSelect.vue'
import SearcheableMultiSelect from '@/components/SearcheableMultiSelect.vue'
import Spinner from '@/components/Spinner.vue'
import Notice from '@/components/Notice.vue'
import Can from '@/components/Can.vue'
import ClauseLinksPanel from '@/components/evidence/ClauseLinksPanel.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { apiGet } from '@/util/api'
import { formatApiErrorMessage } from '@/util/util'
import { getSiteOptions } from '@/components/sites/endpoints'
import {
    getOhsScope,
    OHS_SCOPE_RECORD_ID,
    ORGANIZATION_ERROR_I18N_PREFIX,
    updateOhsScope,
    type OhsScope,
    type ScopeExclusion,
} from './endpoints'

type DocumentOption = { id: string; name: string }
type SiteOption = { id: string; name: string; code?: string | null }

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const loading = ref(true)
const saving = ref(false)
const scopeRow = ref<OhsScope | null>(null)
const formValues = ref<Record<string, string>>({})
const documentOptions = ref<DocumentOption[]>([])
const selectedDocument = ref<DocumentOption | null>(null)
const siteOptions = ref<SiteOption[]>([])
const selectedSites = ref<SiteOption[]>([])
const exclusions = ref<ScopeExclusion[]>([])
const siteValidationError = ref('')

const crumbs = computed(() => [
    {
        name: t('nav.contextOfOrganization'),
        path: '/context-of-organization/scope',
        icon: 'fa-solid fa-compass',
    },
    { name: t('context.scope.breadcrumb'), path: '', icon: '' },
])

const addExclusion = () => {
    exclusions.value.push({ description: '', justification: '' })
}

const handleSubmit = async (values: Record<string, string>) => {
    siteValidationError.value = ''
    if (!selectedSites.value.length) {
        siteValidationError.value = t('context.scope.sites_required')
        return
    }
    for (const excl of exclusions.value) {
        if (!excl.description?.trim() || !excl.justification?.trim()) {
            toast.showToast(t('common.error'), t('context.scope.exclusion_fields_required'), 'error')
            return
        }
        if (excl.justification.trim().length < 10) {
            toast.showToast(t('common.error'), t('context.scope.exclusion_justification_min'), 'error')
            return
        }
    }

    saving.value = true
    const payload = {
        statement: values.statement.trim(),
        activities: values.activities.trim(),
        boundaries: values.boundaries?.trim() || null,
        documentId: selectedDocument.value?.id ?? null,
        siteIds: selectedSites.value.map((s) => s.id),
        exclusions: exclusions.value.length ? exclusions.value : null,
    }
    try {
        scopeRow.value = await updateOhsScope(payload, authStore)
        toast.showToast(t('common.success'), t('context.scope.toast_saved'), 'success')
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, ORGANIZATION_ERROR_I18N_PREFIX) ||
                t('context.scope.toast_save_failed'),
            'error'
        )
    } finally {
        saving.value = false
    }
}

onMounted(async () => {
    try {
        const [scope, sites, documentsResponse] = await Promise.all([
            getOhsScope(authStore),
            getSiteOptions(authStore),
            apiGet<{ data: { id: string; name: string }[] }>(
                '/documents?perPage=100&page=1',
                authStore
            ).catch(() => ({ data: [] })),
        ])
        scopeRow.value = scope
        siteOptions.value = (sites || []).map((s) => ({
            id: s.id,
            name: s.name,
            code: s.code,
        }))
        documentOptions.value = documentsResponse?.data || []
        exclusions.value = scope.exclusions?.length ? [...scope.exclusions] : []
        formValues.value = {
            statement: scope.statement,
            activities: scope.activities,
            boundaries: scope.boundaries || '',
        }
        selectedSites.value = siteOptions.value.filter((s) => scope.siteIds.includes(s.id))
        if (scope.documentId) {
            selectedDocument.value =
                documentOptions.value.find((d) => d.id === scope.documentId) || null
        }
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, ORGANIZATION_ERROR_I18N_PREFIX) ||
                t('context.scope.toast_load_failed'),
            'error'
        )
    } finally {
        loading.value = false
    }
})
</script>