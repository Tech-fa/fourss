<template>
    <div class="space-y-8">
        <section
            v-for="section in sections"
            :key="section.kind"
            class="bg-white border rounded-lg p-6 space-y-4"
        >
            <div class="flex flex-wrap items-center justify-between gap-3">
                <h3 class="text-lg">{{ section.title }}</h3>
                <CertificateStatusChip :status="section.status" :test-id="`${section.kind}-status-chip`" />
            </div>
            <dl class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div v-for="field in section.fields" :key="field.label">
                    <dt class="text-neutral-500">{{ field.label }}</dt>
                    <dd>{{ field.value }}</dd>
                </div>
            </dl>
            <Can subject="contractors" :actions="['update']">
                <div class="space-y-2">
                    <label class="block text-sm font-medium" :for="`cert-file-${section.kind}`">
                        {{ t('contractors.certificates.file_label') }}
                    </label>
                    <FileUploader
                        v-model="files[section.kind]"
                        :test-id="`certificate-file-${section.kind}`"
                    />
                    <p v-if="section.fileId" class="text-sm text-neutral-500">
                        {{ t('contractors.certificates.file_on_record') }}
                    </p>
                    <AppButton
                        buttonStyle="secondary"
                        type="button"
                        :loading="uploading === section.kind"
                        :test-id="`certificate-upload-${section.kind}`"
                        @click="upload(section.kind)"
                    >
                        {{ t('contractors.certificates.upload_button') }}
                    </AppButton>
                </div>
            </Can>
        </section>
    </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { DateTime } from 'luxon'
import Can from '@/components/Can.vue'
import FileUploader from '@/components/FileUploader.vue'
import AppButton from '@/components/AppButton.vue'
import CertificateStatusChip from './certificate-status-chip.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    CONTRACTORS_ERROR_I18N_PREFIX,
    uploadContractorCertificate,
    type Contractor,
    type CertificateStatus,
} from './endpoints'

const props = defineProps<{ contractor: Contractor }>()
const emit = defineEmits<{ (e: 'reload'): void }>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const files = reactive<{
    wsib: File | null
    insurance: File | null
    cor: File | null
}>({
    wsib: null,
    insurance: null,
    cor: null,
})

const uploading = ref<'wsib' | 'insurance' | 'cor' | null>(null)

const formatDate = (ms: number | null | undefined) => {
    if (!ms) return '—'
    return DateTime.fromMillis(ms, { zone: 'utc' }).toISODate() || '—'
}

const sections = computed(() => {
    const c = props.contractor
    return [
        {
            kind: 'wsib' as const,
            title: t('contractors.certificates.wsib_title'),
            status: c.wsibCertificateStatus as CertificateStatus,
            fileId: c.wsibClearanceFileId,
            fields: [
                {
                    label: t('contractors.form.wsib_clearance_number'),
                    value: c.wsibClearanceNumber || '—',
                },
                {
                    label: t('contractors.form.wsib_valid_from'),
                    value: formatDate(c.wsibClearanceValidFrom),
                },
                {
                    label: t('contractors.form.wsib_expires'),
                    value: formatDate(c.wsibClearanceExpiresOn),
                },
            ],
        },
        {
            kind: 'insurance' as const,
            title: t('contractors.certificates.insurance_title'),
            status: c.insuranceCertificateStatus as CertificateStatus,
            fileId: c.insuranceFileId,
            fields: [
                { label: t('contractors.form.insurer'), value: c.insurer || '—' },
                {
                    label: t('contractors.form.insurance_policy'),
                    value: c.insurancePolicyNumber || '—',
                },
                {
                    label: t('contractors.form.insurance_liability'),
                    value: c.insuranceLiabilityAmount || '—',
                },
                {
                    label: t('contractors.form.insurance_expires'),
                    value: formatDate(c.insuranceExpiresOn),
                },
            ],
        },
        {
            kind: 'cor' as const,
            title: t('contractors.certificates.cor_title'),
            status: c.corCertificateStatus as CertificateStatus,
            fileId: c.corFileId,
            fields: [
                {
                    label: t('contractors.form.cor_status'),
                    value: t(`contractors.cor_status.${c.corStatus}`),
                },
                {
                    label: t('contractors.form.cor_certificate_number'),
                    value: c.corCertificateNumber || '—',
                },
                { label: t('contractors.form.cor_expires'), value: formatDate(c.corExpiresOn) },
            ],
        },
    ]
})

const upload = async (kind: 'wsib' | 'insurance' | 'cor') => {
    const file = files[kind]
    if (!file) {
        toast.showToast(t('common.error'), t('contractors.certificates.file_required'), 'error')
        return
    }
    uploading.value = kind
    try {
        await uploadContractorCertificate(authStore, props.contractor.id, kind, file)
        toast.showToast(t('common.success'), t('contractors.certificates.uploaded'), 'success')
        files[kind] = null
        emit('reload')
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, CONTRACTORS_ERROR_I18N_PREFIX) ||
                t('contractors.certificates.upload_failed'),
            'error',
        )
    } finally {
        uploading.value = null
    }
}
</script>