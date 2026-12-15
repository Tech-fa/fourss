<template>
    <div class="bg-white rounded-lg w-[560px] max-h-[90vh] flex flex-col shadow-lg" test-id="risk-control-modal">
        <Form @submit="handleSubmit" :initial-values="formData" class="flex flex-col min-h-0 flex-1">
            <div class="p-6 border-b border-neutral-200 shrink-0">
                <div class="flex items-center justify-between">
                    <h2 class="text-lg">
                        {{
                            isEdit
                                ? t('risks.risk_controls.modal_title_edit')
                                : t('risks.risk_controls.modal_title_add')
                        }}
                    </h2>
                    <button
                        type="button"
                        class="text-neutral-400 hover:text-neutral-600"
                        @click="onClose"
                        test-id="risk-control-modal-close"
                    >
                        <i class="fa-solid fa-xmark text-xl"></i>
                    </button>
                </div>
            </div>

            <div class="p-6 space-y-4 overflow-y-auto flex-1 min-h-0">
                <AppTextareaForm
                    name="description"
                    :label="t('risks.risk_controls.description_label')"
                    :placeholder="t('risks.risk_controls.description_placeholder')"
                    :rules="(v: string) => (!v?.trim() ? t('risks.risk_controls.description_required') : true)"
                    required
                    test-id="risk-control-description-input"
                />
                <div class="space-y-2">
                    <label class="block text-sm font-medium text-neutral-700">
                        {{ t('risks.risk_controls.hierarchy_label') }}
                        <span class="text-red-700">*</span>
                    </label>
                    <Select2
                        v-model="selectedHierarchy"
                        :values="hierarchyOptions"
                        :display="(o: { id: string; label: string }) => o.label"
                        :placeholder="t('risks.risk_controls.hierarchy_placeholder')"
                        test-id="risk-control-hierarchy-select"
                    />
                </div>
                <div
                    v-if="canLinkLegal"
                    class="space-y-2"
                    test-id="risk-control-legal-field"
                >
                    <label class="block text-sm font-medium text-neutral-700">
                        {{ t('risks.risk_controls.legal_label') }}
                    </label>
                    <SearcheableApiMultiSelect
                        v-model="selectedLegal"
                        :results="legalSearchResults"
                        :display="formatRequirement"
                        :change-query="onLegalSearch"
                        :placeholder="t('risks.risk_controls.legal_placeholder')"
                        test-id="risk-control-legal-select"
                    />
                </div>
            </div>

            <div class="p-6 border-t border-neutral-200 flex justify-end gap-3 shrink-0">
                <AppButton buttonStyle="secondary" type="button" @click="onClose">
                    {{ t('common.cancel') }}
                </AppButton>
                <AppButton buttonStyle="primary" type="submit" :loading="loading">
                    {{ t('common.save') }}
                </AppButton>
            </div>
        </Form>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Form, type SubmissionHandler } from 'vee-validate'
import AppButton from '../AppButton.vue'
import AppTextareaForm from '../AppTextareaForm.vue'
import Select2 from '../Select2.vue'
import SearcheableApiMultiSelect from '../SearcheableApiMultiSelect.vue'
import type { RiskControl } from '@/util/interfaces'
import { useAuthStore } from '@/stores/auth'
import {
    getRequirement,
    listRequirements,
    type LegalRequirement
} from '@/components/legal-register/endpoints'

const props = defineProps<{
    isEdit?: boolean
    loading?: boolean
    initialData?: RiskControl
    canLinkLegal?: boolean
    onSubmit: (values: {
        description: string
        hierarchyLevel: string
        legalRequirementIds: string[]
    }) => Promise<void>
    onClose: () => void
}>()

const { t } = useI18n()
const authStore = useAuthStore()

const formData = ref({ description: props.initialData?.description ?? '' })
const selectedHierarchy = ref<{ id: string; label: string } | null>(null)
const selectedLegal = ref<LegalRequirement[]>([])
const legalSearchResults = ref<LegalRequirement[]>([])

const hierarchyOptions = computed(() =>
    ['elimination', 'substitution', 'engineering', 'administrative', 'ppe'].map((id) => ({
        id,
        label: t(`immediateActions.hierarchy.${id}`)
    }))
)

const formatRequirement = (row?: LegalRequirement | null) => {
    if (!row) return ''
    const citation = row.instrument?.citation || row.instrument?.title || ''
    return `${citation} — ${row.section}`
}

const onLegalSearch = async (query: string) => {
    const trimmed = query.trim()
    if (!trimmed) {
        legalSearchResults.value = []
        return
    }
    const page = await listRequirements(authStore, { search: trimmed, perPage: 20, page: 1 })
    legalSearchResults.value = await Promise.all(
        page.data.map((r) => getRequirement(r.id, authStore))
    )
}

watch(
    () => props.initialData,
    async (row) => {
        formData.value = { description: row?.description ?? '' }
        selectedHierarchy.value = row?.hierarchyLevel
            ? hierarchyOptions.value.find((o) => o.id === row.hierarchyLevel) ?? null
            : null
        if (row?.legalRequirementIds?.length && props.canLinkLegal) {
            selectedLegal.value = await Promise.all(
                row.legalRequirementIds.map((id) => getRequirement(id, authStore))
            )
        } else {
            selectedLegal.value = []
        }
    },
    { immediate: true }
)

const handleSubmit: SubmissionHandler = async (values) => {
    if (!selectedHierarchy.value?.id) return
    const description = String(values.description ?? '').trim()
    await props.onSubmit({
        description,
        hierarchyLevel: selectedHierarchy.value.id,
        legalRequirementIds: selectedLegal.value.map((r) => r.id)
    })
}
</script>