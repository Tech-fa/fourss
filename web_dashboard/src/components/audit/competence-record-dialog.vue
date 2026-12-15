<template>
    <form
        name="competence-record-form"
        class="bg-white rounded-lg shadow-lg w-full max-w-lg p-8 space-y-4"
        @submit.prevent="submit"
    >
        <h3 class="text-lg font-semibold">
            {{ recordId ? t('audit.competence.edit_record') : t('audit.competence.add_record') }}
        </h3>

        <div>
            <label class="block text-sm font-medium mb-1" for="competence-kind">
                {{ t('audit.competence.field_kind') }}
            </label>
            <Select2
                id="competence-kind"
                v-model="kind"
                :values="kinds"
                :display="(k: { id: string; label: string }) => k.label"
                :placeholder="t('audit.competence.field_kind')"
                test-id="competence-kind-select"
            />
        </div>

        <div>
            <label class="block text-sm font-medium mb-1" for="competence-title">
                {{ t('audit.competence.field_title') }}
            </label>
            <AppInput id="competence-title" v-model="title" name="title" required />
        </div>

        <div v-if="kind?.id === 'evaluation'">
            <label class="block text-sm font-medium mb-1" for="competence-result">
                {{ t('audit.competence.field_result') }}
            </label>
            <Select2
                id="competence-result"
                v-model="result"
                :values="results"
                :display="(r: { id: string; label: string }) => r.label"
                :placeholder="t('audit.competence.field_result')"
                test-id="competence-result-select"
            />
        </div>

        <div>
            <label class="block text-sm font-medium mb-1" for="competence-file">
                {{ t('audit.competence.field_file') }}
            </label>
            <FileUploader v-model="file" input-id="competence-file" />
        </div>

        <div class="flex justify-end gap-2">
            <AppButton type="button" buttonStyle="secondary" @click="onCancel">
                {{ t('common.cancel') }}
            </AppButton>
            <AppButton type="submit" buttonStyle="primary" :loading="saving" test-id="competence-record-save">
                {{ t('common.save') }}
            </AppButton>
        </div>
    </form>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppInput from '../AppInput.vue'
import AppButton from '../AppButton.vue'
import Select2 from '../Select2.vue'
import FileUploader from '../FileUploader.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { apiPostFormData, apiPutFormData } from '@/util/api'
import { formatApiErrorMessage } from '@/util/util'

const props = defineProps<{
    personnelId: string
    recordId?: string
    initialKind?: string
    initialTitle?: string
    onSaved: () => void
    onCancel: () => void
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const saving = ref(false)
const title = ref(props.initialTitle || '')
const file = ref<File | null>(null)

const kinds = computed(() =>
    ['training', 'lead_auditor_certificate', 'auditor_certificate', 'evaluation'].map(
        (id) => ({
            id,
            label: t(`audit.competence.kind_${id}`),
        }),
    ),
)
const results = computed(() =>
    ['satisfactory', 'needs_improvement', 'unsatisfactory'].map((id) => ({
        id,
        label: t(`audit.competence.result_${id}`),
    })),
)

const kind = ref(
    kinds.value.find((k) => k.id === props.initialKind) ?? kinds.value[0],
)
const result = ref(results.value[0])

const submit = async () => {
    if (!kind.value || !title.value.trim()) return
    saving.value = true
    try {
        const fd = new FormData()
        fd.append('kind', kind.value.id)
        fd.append('title', title.value.trim())
        if (kind.value.id === 'evaluation' && result.value) {
            fd.append('result', result.value.id)
        }
        if (file.value) fd.append('file', file.value)
        if (props.recordId) {
            await apiPutFormData(
                `/audits/personnels/${props.personnelId}/competence-records/${props.recordId}`,
                fd,
                authStore,
            )
        } else {
            await apiPostFormData(
                `/audits/personnels/${props.personnelId}/competence-records`,
                fd,
                authStore,
            )
        }
        toast.showToast(t('common.success'), t('audit.competence.toast_saved'), 'success')
        props.onSaved()
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage((e as any)?.response?.data, t, 'errors.audit'),
            'error',
        )
    } finally {
        saving.value = false
    }
}
</script>