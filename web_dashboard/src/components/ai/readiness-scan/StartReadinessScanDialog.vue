<template>
    <Dialog :open="open" class="relative z-50" @close="emit('close')">
        <div class="fixed inset-0 bg-black/30" aria-hidden="true" />
        <div class="fixed inset-0 flex items-center justify-center p-4">
            <DialogPanel class="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
                <DialogTitle class="text-lg font-semibold">
                    {{ t('readiness_scan.start.title') }}
                </DialogTitle>
                <form
                    class="mt-4 space-y-4"
                    name="start-readiness-scan-form"
                    @submit.prevent="submit"
                >
                    <div>
                        <label class="text-sm font-medium" for="readiness-scan-title">
                            {{ t('readiness_scan.start.scan_title') }}
                        </label>
                        <input
                            id="readiness-scan-title"
                            v-model="title"
                            name="title"
                            class="mt-1 w-full rounded border px-3 py-2"
                            test-id="readiness-scan-title"
                        />
                    </div>
                    <div>
                        <label class="text-sm font-medium" for="readiness-scan-team">
                            {{ t('readiness_scan.start.team') }}
                        </label>
                        <Select2
                            id="readiness-scan-team"
                            v-model="selectedTeam"
                            :values="teams"
                            :display="(row?: { id: number; name: string }) => row?.name || ''"
                            :placeholder="t('readiness_scan.start.team_placeholder')"
                            test-id="readiness-scan-team"
                        />
                    </div>
                    <div>
                        <label class="text-sm font-medium" for="readiness-scan-template">
                            {{ t('readiness_scan.start.template') }}
                        </label>
                        <Select2
                            id="readiness-scan-template"
                            v-model="selectedTemplate"
                            :values="publishedTemplates"
                            :display="(tpl?: GapTemplate) => tpl?.name || ''"
                            :placeholder="t('readiness_scan.start.template_placeholder')"
                            test-id="readiness-scan-template"
                        />
                    </div>
                    <div>
                        <label class="text-sm font-medium" for="readiness-scan-documents">
                            {{ t('readiness_scan.start.documents') }}
                        </label>
                        <SearcheableApiMultiSelect
                            id="readiness-scan-documents"
                            v-model="selectedDocuments"
                            :results="documentSearchResults"
                            :display="(d: DocOpt) => d.label"
                            :change-query="onDocumentSearch"
                            :placeholder="t('readiness_scan.start.documents_placeholder')"
                            test-id="readiness-scan-documents"
                        />
                    </div>
                    <div class="flex justify-end gap-2 pt-2">
                        <AppButton type="button" buttonStyle="secondary" @click="emit('close')">
                            {{ t('common.cancel') }}
                        </AppButton>
                        <AppButton
                            type="submit"
                            buttonStyle="primary"
                            :loading="saving"
                            test-id="readiness-scan-start-button"
                        >
                            {{ t('readiness_scan.start.submit') }}
                        </AppButton>
                    </div>
                </form>
            </DialogPanel>
        </div>
    </Dialog>
</template>

<script setup lang="ts">
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import AppButton from '@/components/AppButton.vue'
import Select2 from '@/components/Select2.vue'
import SearcheableApiMultiSelect from '@/components/SearcheableApiMultiSelect.vue'
import { listGapTemplates, type GapTemplate } from '@/components/gap/endpoints'
import { useAuthStore } from '@/stores/auth'
import { useAiStatusStore } from '@/components/ai/store/useAiStatus'
import { apiGet, apiPost } from '@/util/api'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import { createReadinessScan, READINESS_ERROR_I18N_PREFIX } from './endpoints'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const { t } = useI18n()
const router = useRouter()
const authStore = useAuthStore()
const aiStatus = useAiStatusStore()
const toast = useToast()

const title = ref('')
const teams = ref<{ id: number; name: string }[]>([])
const selectedTeam = ref<{ id: number; name: string } | null>(null)
const templates = ref<GapTemplate[]>([])
const selectedTemplate = ref<GapTemplate | null>(null)
const selectedDocuments = ref<DocOpt[]>([])
const documentSearchResults = ref<DocOpt[]>([])
const saving = ref(false)

type DocOpt = { id: string; label: string }

async function onDocumentSearch(q: string) {
    documentSearchResults.value = await fetchDocuments(q)
}

const publishedTemplates = computed(() =>
    templates.value.filter((tpl) => tpl.status === 'published'),
)

const showDialog = computed(
    () => props.open && aiStatus.readinessScan,
)

watch(
    () => props.open,
    (isOpen) => {
        if (isOpen && !aiStatus.readinessScan) {
            emit('close')
        }
    },
)

async function fetchDocuments(query: string): Promise<DocOpt[]> {
    const res = await apiGet<{ id: string; title: string }[]>(
        '/documents',
        authStore,
        { search: query, perPage: 20, aiAccessible: 1 },
    )
    return (res ?? []).map((d) => ({ id: d.id, label: d.title }))
}

async function loadLookups() {
    const teamRes = await apiPost<{ teams: { id: number; name: string }[] }>(
        'permissions/teams/user',
        { subject: 'gap_assessments' },
        authStore,
    )
    teams.value = teamRes.teams ?? []
    templates.value = await listGapTemplates(authStore)
}

async function submit() {
    if (!selectedTeam.value || !selectedTemplate.value || !title.value.trim()) {
        return
    }
    saving.value = true
    try {
        const created = await createReadinessScan(authStore, {
            title: title.value.trim(),
            teamId: selectedTeam.value.id,
            templateId: selectedTemplate.value.id,
            standardVersionId: selectedTemplate.value.standardVersionId,
            sourceDocumentIds: selectedDocuments.value.map((d) => d.id),
        })
        emit('close')
        await router.push(
            `/check/gap-assessments/${created.gapAssessmentId}/readiness-scan`,
        )
    } catch (e) {
        const body = (e as { response?: { data?: unknown } }).response?.data ?? e
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(body, t, READINESS_ERROR_I18N_PREFIX),
            'error',
        )
    } finally {
        saving.value = false
    }
}

onMounted(() => {
    if (aiStatus.readinessScan) {
        void loadLookups()
    }
})

defineExpose({ showDialog })
</script>