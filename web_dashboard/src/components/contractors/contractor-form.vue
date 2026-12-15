<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="p-4 sm:p-6 lg:p-8">
            <div class="max-w-3xl mx-auto bg-white rounded-lg shadow-sm">
                <div class="p-6 border-b">
                    <h2 class="text-lg">
                        {{
                            isEditMode
                                ? t('contractors.form.title_edit')
                                : t('contractors.form.title_add')
                        }}
                    </h2>
                </div>

                <Form
                    v-if="!loading"
                    @submit="handleSubmit"
                    :initial-values="formData"
                    class="p-6 space-y-6"
                >
                    <AppInputForm
                        name="name"
                        :label="t('contractors.form.name')"
                        :placeholder="t('contractors.form.name')"
                        :rules="(v: string) => (!v?.trim() ? t('contractors.form.name_required') : true)"
                        required
                        test-id="contractor-name-input"
                    />

                    <AppInputForm
                        name="legalName"
                        :label="t('contractors.form.legal_name')"
                        :placeholder="t('contractors.form.legal_name')"
                        test-id="contractor-legal-name-input"
                    />
                    <AppInputForm
                        name="trade"
                        :label="t('contractors.form.trade')"
                        :placeholder="t('contractors.form.trade')"
                        test-id="contractor-trade-input"
                    />

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('contractors.form.owner') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <SearcheableSelect
                            v-model="selectedOwner"
                            :values="users"
                            :display="displayUser"
                            :placeholder="t('contractors.form.owner_placeholder')"
                            test-id="contractor-owner-select"
                        />
                    </div>

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('contractors.form.status') }}
                        </label>
                        <Select2
                            v-model="selectedStatus"
                            :values="statusOptions"
                            :display="(o?: EnumOption) => o?.label || ''"
                            :placeholder="t('contractors.form.status')"
                            test-id="contractor-status-select"
                        />
                    </div>

                    <fieldset class="space-y-4 border rounded-md p-4">
                        <legend class="text-sm font-medium px-1">{{ t('contractors.form.wsib_section') }}</legend>
                        <AppInputForm
                            name="wsibAccountNumber"
                            :label="t('contractors.form.wsib_account')"
                            :placeholder="t('contractors.form.wsib_account')"
                            test-id="contractor-wsib-account-input"
                        />
                        <AppInputForm
                            name="wsibClearanceNumber"
                            :label="t('contractors.form.wsib_clearance_number')"
                            :placeholder="t('contractors.form.wsib_clearance_number')"
                            test-id="contractor-wsib-clearance-input"
                        />
                        <div class="space-y-2">
                            <label class="block text-sm font-medium" for="contractor-wsib-valid-from">
                                {{ t('contractors.form.wsib_valid_from') }}
                            </label>
                            <input
                                id="contractor-wsib-valid-from"
                                v-model="wsibValidFromInput"
                                type="date"
                                class="block w-full rounded-md border-neutral-300 text-sm shadow-sm"
                                test-id="contractor-wsib-valid-from"
                            />
                        </div>
                        <div class="space-y-2">
                            <label class="block text-sm font-medium" for="contractor-wsib-expires">
                                {{ t('contractors.form.wsib_expires') }}
                            </label>
                            <input
                                id="contractor-wsib-expires"
                                v-model="wsibExpiresInput"
                                type="date"
                                class="block w-full rounded-md border-neutral-300 text-sm shadow-sm"
                                test-id="contractor-wsib-expires"
                            />
                        </div>
                    </fieldset>

                    <fieldset class="space-y-4 border rounded-md p-4">
                        <legend class="text-sm font-medium px-1">{{ t('contractors.form.insurance_section') }}</legend>
                        <AppInputForm
                            name="insurer"
                            :label="t('contractors.form.insurer')"
                            :placeholder="t('contractors.form.insurer')"
                            test-id="contractor-insurer-input"
                        />
                        <AppInputForm
                            name="insurancePolicyNumber"
                            :label="t('contractors.form.insurance_policy')"
                            :placeholder="t('contractors.form.insurance_policy')"
                            test-id="contractor-insurance-policy-input"
                        />
                        <AppInputForm
                            name="insuranceLiabilityAmount"
                            :label="t('contractors.form.insurance_liability')"
                            :placeholder="t('contractors.form.insurance_liability')"
                            test-id="contractor-insurance-liability-input"
                        />
                        <div class="space-y-2">
                            <label class="block text-sm font-medium" for="contractor-insurance-expires">
                                {{ t('contractors.form.insurance_expires') }}
                            </label>
                            <input
                                id="contractor-insurance-expires"
                                v-model="insuranceExpiresInput"
                                type="date"
                                class="block w-full rounded-md border-neutral-300 text-sm shadow-sm"
                                test-id="contractor-insurance-expires"
                            />
                        </div>
                    </fieldset>

                    <fieldset class="space-y-4 border rounded-md p-4">
                        <legend class="text-sm font-medium px-1">{{ t('contractors.form.cor_section') }}</legend>
                        <div class="space-y-2">
                            <label class="block text-sm font-medium text-neutral-700">
                                {{ t('contractors.form.cor_status') }}
                            </label>
                            <Select2
                                v-model="selectedCorStatus"
                                :values="corStatusOptions"
                                :display="(o?: EnumOption) => o?.label || ''"
                                :placeholder="t('contractors.form.cor_status')"
                                test-id="contractor-cor-status-select"
                            />
                        </div>
                        <AppInputForm
                            name="corCertificateNumber"
                            :label="t('contractors.form.cor_certificate_number')"
                            :placeholder="t('contractors.form.cor_certificate_number')"
                            test-id="contractor-cor-number-input"
                        />
                        <div class="space-y-2">
                            <label class="block text-sm font-medium" for="contractor-cor-expires">
                                {{ t('contractors.form.cor_expires') }}
                            </label>
                            <input
                                id="contractor-cor-expires"
                                v-model="corExpiresInput"
                                type="date"
                                class="block w-full rounded-md border-neutral-300 text-sm shadow-sm"
                                test-id="contractor-cor-expires"
                            />
                        </div>
                    </fieldset>

                    <fieldset class="space-y-4 border rounded-md p-4">
                        <legend class="text-sm font-medium px-1">{{ t('contractors.form.prequal_section') }}</legend>
                        <div class="space-y-2">
                            <label class="block text-sm font-medium text-neutral-700">
                                {{ t('contractors.form.prequalification_result') }}
                            </label>
                            <Select2
                                v-model="selectedPrequal"
                                :values="prequalOptions"
                                :display="(o?: EnumOption) => o?.label || ''"
                                :placeholder="t('contractors.form.prequalification_result')"
                                test-id="contractor-prequal-select"
                            />
                        </div>
                        <div class="space-y-2">
                            <label class="block text-sm font-medium" for="contractor-prequal-date">
                                {{ t('contractors.form.prequalified_on') }}
                            </label>
                            <input
                                id="contractor-prequal-date"
                                v-model="prequalifiedOnInput"
                                type="date"
                                class="block w-full rounded-md border-neutral-300 text-sm shadow-sm"
                                test-id="contractor-prequalified-on"
                            />
                        </div>
                        <AppTextareaForm
                            name="prequalificationNotes"
                            :label="t('contractors.form.prequalification_notes')"
                            :placeholder="t('contractors.form.prequalification_notes')"
                            test-id="contractor-prequal-notes"
                        />
                    </fieldset>

                    <div class="flex justify-end gap-3 border-t pt-6">
                        <AppButton buttonStyle="secondary" type="button" @click="cancel" test-id="contractor-cancel">
                            {{ t('common.cancel') }}
                        </AppButton>
                        <AppButton
                            buttonStyle="primary"
                            type="submit"
                            :loading="saving"
                            test-id="contractor-save-button"
                        >
                            {{ t('common.save_changes') }}
                        </AppButton>
                    </div>
                </Form>
                <div v-else class="p-12 flex justify-center">
                    <Spinner width="8" />
                </div>
            </div>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Form } from 'vee-validate'
import { useRoute, useRouter } from 'vue-router'
import { DateTime } from 'luxon'
import BreadCrums from '@/components/breadCrums.vue'
import AppInputForm from '@/components/AppInputForm.vue'
import AppTextareaForm from '@/components/AppTextareaForm.vue'
import AppButton from '@/components/AppButton.vue'
import Select2 from '@/components/Select2.vue'
import SearcheableSelect from '@/components/SearcheableSelect.vue'
import Spinner from '@/components/Spinner.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { apiGet } from '@/util/api'
import { formatApiErrorMessage } from '@/util/util'
import type { User } from '@/util/interfaces'
import {
    CONTRACTORS_ERROR_I18N_PREFIX,
    createContractor,
    getContractor,
    updateContractor,
    type ContractorCorStatus,
    type ContractorPrequalificationResult,
    type ContractorStatus,
} from './endpoints'

type EnumOption = { id: string; label: string }

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const contractorId = route.params.id as string | undefined
const isEditMode = !!contractorId
const loading = ref(isEditMode)
const saving = ref(false)
const users = ref<User[]>([])
const selectedOwner = ref<User | null>(null)
const selectedStatus = ref<EnumOption | null>(null)
const selectedCorStatus = ref<EnumOption | null>(null)
const selectedPrequal = ref<EnumOption | null>(null)
const wsibValidFromInput = ref('')
const wsibExpiresInput = ref('')
const insuranceExpiresInput = ref('')
const corExpiresInput = ref('')
const prequalifiedOnInput = ref('')
const formData = ref<Record<string, string>>({ name: '' })

const crumbs = computed(() => [
    {
        name: t('contractors.main.breadcrumb'),
        path: '/operations/contractors',
        icon: 'fa-solid fa-hard-hat',
    },
    {
        name: isEditMode ? t('contractors.form.title_edit') : t('contractors.form.title_add'),
        path: '',
        icon: '',
    },
])

const displayUser = (user?: User | null) => {
    if (!user) return ''
    return `${user.fname || ''} ${user.lname || ''}`.trim() || user.email || user.id
}

const statusOptions = computed((): EnumOption[] => {
    void locale.value
    return (['active', 'inactive'] as ContractorStatus[]).map((id) => ({
        id,
        label: t(`contractors.status.${id}`),
    }))
})

const corStatusOptions = computed((): EnumOption[] => {
    void locale.value
    const ids: ContractorCorStatus[] = [
        'cor_certified',
        'iso_45001_certified',
        'other_equivalent',
        'in_progress',
        'none',
        'unknown',
    ]
    return ids.map((id) => ({ id, label: t(`contractors.cor_status.${id}`) }))
})

const prequalOptions = computed((): EnumOption[] => {
    void locale.value
    const ids: ContractorPrequalificationResult[] = [
        'not_assessed',
        'approved',
        'approved_with_conditions',
        'not_approved',
    ]
    return ids.map((id) => ({ id, label: t(`contractors.prequalification_result.${id}`) }))
})

const dateInputFromMs = (ms?: number | null) => {
    if (!ms) return ''
    return DateTime.fromMillis(ms, { zone: 'utc' }).toISODate() || ''
}

const msFromDateInput = (value: string) => {
    if (!value) return null
    return DateTime.fromISO(value, { zone: 'utc' }).startOf('day').toMillis()
}

const cancel = () => router.push('/operations/contractors')

const handleSubmit = async (values: Record<string, string>) => {
    if (!values.name?.trim()) {
        toast.showToast(t('common.error'), t('contractors.form.name_required'), 'error')
        return
    }
    if (!selectedOwner.value?.id) {
        toast.showToast(t('common.error'), t('contractors.form.owner_required'), 'error')
        return
    }

    const payload = {
        name: values.name.trim(),
        legalName: values.legalName?.trim() || null,
        trade: values.trade?.trim() || null,
        wsibAccountNumber: values.wsibAccountNumber?.trim() || null,
        wsibClearanceNumber: values.wsibClearanceNumber?.trim() || null,
        wsibClearanceValidFrom: msFromDateInput(wsibValidFromInput.value),
        wsibClearanceExpiresOn: msFromDateInput(wsibExpiresInput.value),
        insurer: values.insurer?.trim() || null,
        insurancePolicyNumber: values.insurancePolicyNumber?.trim() || null,
        insuranceLiabilityAmount: values.insuranceLiabilityAmount?.trim() || null,
        insuranceExpiresOn: msFromDateInput(insuranceExpiresInput.value),
        corStatus: (selectedCorStatus.value?.id as ContractorCorStatus) || 'unknown',
        corCertificateNumber: values.corCertificateNumber?.trim() || null,
        corExpiresOn: msFromDateInput(corExpiresInput.value),
        prequalificationResult:
            (selectedPrequal.value?.id as ContractorPrequalificationResult) || 'not_assessed',
        prequalifiedOn: msFromDateInput(prequalifiedOnInput.value),
        prequalificationNotes: values.prequalificationNotes?.trim() || null,
        ownerId: selectedOwner.value.id,
        status: (selectedStatus.value?.id as ContractorStatus) || 'active',
    }

    saving.value = true
    try {
        if (isEditMode && contractorId) {
            await updateContractor(authStore, contractorId, payload)
            toast.showToast(t('common.success'), t('contractors.form.toast_saved'), 'success')
            router.push(`/operations/contractors/${contractorId}`)
        } else {
            const created = await createContractor(authStore, payload)
            toast.showToast(t('common.success'), t('contractors.form.toast_saved'), 'success')
            router.push(`/operations/contractors/${created.id}`)
        }
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, CONTRACTORS_ERROR_I18N_PREFIX) ||
                t('contractors.form.toast_save_failed'),
            'error',
        )
    } finally {
        saving.value = false
    }
}

onMounted(async () => {
    users.value = (await apiGet<User[]>('/users', authStore)) || []
    selectedStatus.value = statusOptions.value.find((s) => s.id === 'active') || statusOptions.value[0]
    selectedCorStatus.value =
        corStatusOptions.value.find((s) => s.id === 'unknown') || corStatusOptions.value[0]
    selectedPrequal.value =
        prequalOptions.value.find((s) => s.id === 'not_assessed') || prequalOptions.value[0]

    if (isEditMode && contractorId) {
        try {
            const contractor = await getContractor(authStore, contractorId)
            formData.value = {
                name: contractor.name,
                legalName: contractor.legalName || '',
                trade: contractor.trade || '',
                wsibAccountNumber: contractor.wsibAccountNumber || '',
                wsibClearanceNumber: contractor.wsibClearanceNumber || '',
                insurer: contractor.insurer || '',
                insurancePolicyNumber: contractor.insurancePolicyNumber || '',
                insuranceLiabilityAmount: contractor.insuranceLiabilityAmount || '',
                corCertificateNumber: contractor.corCertificateNumber || '',
                prequalificationNotes: contractor.prequalificationNotes || '',
            }
            selectedOwner.value = users.value.find((u) => u.id === contractor.ownerId) || null
            selectedStatus.value =
                statusOptions.value.find((s) => s.id === contractor.status) || selectedStatus.value
            selectedCorStatus.value =
                corStatusOptions.value.find((s) => s.id === contractor.corStatus) ||
                selectedCorStatus.value
            selectedPrequal.value =
                prequalOptions.value.find((s) => s.id === contractor.prequalificationResult) ||
                selectedPrequal.value
            wsibValidFromInput.value = dateInputFromMs(contractor.wsibClearanceValidFrom)
            wsibExpiresInput.value = dateInputFromMs(contractor.wsibClearanceExpiresOn)
            insuranceExpiresInput.value = dateInputFromMs(contractor.insuranceExpiresOn)
            corExpiresInput.value = dateInputFromMs(contractor.corExpiresOn)
            prequalifiedOnInput.value = dateInputFromMs(contractor.prequalifiedOn)
        } catch (error: unknown) {
            const err = error as { response?: { data?: unknown } }
            toast.showToast(
                t('common.error'),
                formatApiErrorMessage(err.response?.data, t, CONTRACTORS_ERROR_I18N_PREFIX) ||
                    t('contractors.form.toast_load_failed'),
                'error',
            )
            router.push('/operations/contractors')
        }
    }
    loading.value = false
})
</script>