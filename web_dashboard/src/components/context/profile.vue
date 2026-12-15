<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="p-4 sm:p-6 lg:p-8">
            <div class="max-w-3xl mx-auto bg-white rounded-lg border shadow-sm">
                <div class="p-6 border-b">
                    <h2 class="text-lg">{{ t('context.profile.title') }}</h2>
                    <p class="text-neutral-500 text-sm">{{ t('context.profile.subtitle') }}</p>
                </div>

                <div v-if="loading" class="p-12 flex justify-center">
                    <Spinner width="8" />
                </div>

                <Form
                    v-else
                    @submit="handleSubmit"
                    :initial-values="formValues"
                    class="p-6 space-y-6"
                >
                    <AppInputForm
                        name="legalName"
                        :label="t('context.profile.legal_name')"
                        :placeholder="t('context.profile.legal_name')"
                        :rules="(v: string) => (!v?.trim() ? t('context.profile.legal_name_required') : true)"
                        required
                        test-id="profile-legal-name"
                    />
                    <AppInputForm
                        name="operatingName"
                        :label="t('context.profile.operating_name')"
                        :placeholder="t('context.profile.operating_name')"
                        test-id="profile-operating-name"
                    />
                    <AppInputForm
                        name="wsibFirmNumber"
                        :label="t('context.profile.wsib_firm_number')"
                        :placeholder="t('context.profile.wsib_firm_number')"
                        :rules="wsibFirmRules"
                        test-id="profile-wsib-firm"
                    />

                    <div class="space-y-3 rounded-md border border-neutral-200 p-4">
                        <div class="flex items-center justify-between gap-2">
                            <label class="text-sm font-medium text-neutral-700">
                                {{ t('context.profile.wsib_rate_groups') }}
                            </label>
                            <AppButton
                                type="button"
                                buttonStyle="secondary"
                                test-id="profile-add-rate-group"
                                @click="addRateGroup"
                            >
                                {{ t('context.profile.add_rate_group') }}
                            </AppButton>
                        </div>
                        <p
                            v-if="wsibGroupError"
                            class="text-xs text-red-600"
                            test-id="profile-wsib-groups-error"
                        >
                            {{ wsibGroupError }}
                        </p>
                        <div
                            v-for="(group, index) in wsibRateGroups"
                            :key="index"
                            class="grid grid-cols-1 md:grid-cols-2 gap-3 items-end"
                        >
                            <div class="space-y-1">
                                <label class="text-sm text-neutral-700">
                                    {{ t('context.profile.rate_group_number') }}
                                </label>
                                <input
                                    v-model="group.number"
                                    type="text"
                                    class="block w-full rounded-md border-neutral-300 shadow-sm text-sm"
                                    test-id="profile-rate-group-number"
                                />
                            </div>
                            <div class="space-y-1">
                                <label class="text-sm text-neutral-700">
                                    {{ t('context.profile.rate_group_description') }}
                                </label>
                                <input
                                    v-model="group.description"
                                    type="text"
                                    class="block w-full rounded-md border-neutral-300 shadow-sm text-sm"
                                    test-id="profile-rate-group-description"
                                />
                            </div>
                            <AppButton
                                type="button"
                                buttonStyle="secondary"
                                class="md:col-span-2"
                                test-id="profile-remove-rate-group"
                                @click="removeRateGroup(index)"
                            >
                                {{ t('context.profile.remove_rate_group') }}
                            </AppButton>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <AppInputForm
                            name="effectiveHeadcount"
                            type="number"
                            :label="t('context.profile.effective_headcount')"
                            placeholder="0"
                            test-id="profile-headcount"
                        />
                        <AppInputForm
                            name="sector"
                            :label="t('context.profile.sector')"
                            :placeholder="t('context.profile.sector')"
                            test-id="profile-sector"
                        />
                        <AppInputForm
                            name="naicsCode"
                            :label="t('context.profile.naics_code')"
                            :placeholder="t('context.profile.naics_code')"
                            test-id="profile-naics"
                        />
                    </div>

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.profile.risk_complexity') }}
                        </label>
                        <Select2
                            v-model="selectedComplexity"
                            :values="complexityOptions"
                            :display="(o?: ComplexityOption) => o?.label || ''"
                            :placeholder="t('context.profile.risk_complexity_placeholder')"
                            test-id="profile-risk-complexity"
                        />
                    </div>

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.profile.main_contact') }}
                        </label>
                        <SearcheableSelect
                            v-model="selectedMainContact"
                            :values="users"
                            :display="displayUser"
                            :placeholder="t('context.profile.main_contact_placeholder')"
                            test-id="profile-main-contact"
                        />
                    </div>

                    <div class="rounded-md border border-neutral-200 p-4 space-y-2">
                        <h3 class="text-sm font-medium text-neutral-800">
                            {{ t('context.profile.active_sites_title') }}
                        </h3>
                        <p class="text-xs text-neutral-500">{{ t('context.profile.active_sites_hint') }}</p>
                        <ul class="text-sm text-neutral-800 list-disc ps-5">
                            <li v-for="site in activeSites" :key="site.id">
                                {{ site.name }}<span v-if="site.code"> ({{ site.code }})</span>
                            </li>
                            <li v-if="!activeSites.length" class="list-none text-neutral-500">
                                {{ t('context.profile.no_active_sites') }}
                            </li>
                        </ul>
                    </div>

                    <div class="flex justify-end gap-3 border-t pt-6">
                        <Can subject="organization_profile" :actions="['update']">
                            <AppButton
                                buttonStyle="primary"
                                type="submit"
                                :loading="saving"
                                test-id="profile-save-button"
                            >
                                {{ t('common.save_changes') }}
                            </AppButton>
                        </Can>
                    </div>
                </Form>
            </div>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Form } from 'vee-validate'
import BreadCrums from '@/components/breadCrums.vue'
import AppInputForm from '@/components/AppInputForm.vue'
import AppButton from '@/components/AppButton.vue'
import Select2 from '@/components/Select2.vue'
import SearcheableSelect from '@/components/SearcheableSelect.vue'
import Spinner from '@/components/Spinner.vue'
import Can from '@/components/Can.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { apiGet } from '@/util/api'
import { formatApiErrorMessage } from '@/util/util'
import type { User } from '@/util/interfaces'
import {
    getOrganizationProfile,
    ORGANIZATION_ERROR_I18N_PREFIX,
    OrganizationRiskComplexity,
    updateOrganizationProfile,
    type ActiveSiteSummary,
    type WsibRateGroup,
} from './endpoints'
import { organizationProfileSchema } from './profile-validation'

type ComplexityOption = { id: OrganizationRiskComplexity; label: string }

const { t, locale } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const loading = ref(true)
const saving = ref(false)
const formValues = ref<Record<string, string>>({})
const wsibRateGroups = ref<WsibRateGroup[]>([])
const wsibGroupError = ref('')
const activeSites = ref<ActiveSiteSummary[]>([])
const users = ref<User[]>([])
const selectedMainContact = ref<User | null>(null)
const selectedComplexity = ref<ComplexityOption | null>(null)

const complexityValues = [
    OrganizationRiskComplexity.HIGH,
    OrganizationRiskComplexity.MEDIUM,
    OrganizationRiskComplexity.LOW,
]

const complexityOptions = computed((): ComplexityOption[] => {
    void locale.value
    return complexityValues.map((id) => ({
        id,
        label: t(`context.profile.risk_complexity_values.${id}`),
    }))
})

const crumbs = computed(() => [
    {
        name: t('nav.contextOfOrganization'),
        path: '/context-of-organization/profile',
        icon: 'fa-solid fa-building',
    },
    { name: t('context.profile.breadcrumb'), path: '', icon: '' },
])

const displayUser = (user?: User | null) =>
    user ? `${user.fname} ${user.lname} (${user.email})` : ''

const wsibFirmRules = (value: string) => {
    try {
        organizationProfileSchema.validateSyncAt('wsibFirmNumber', { wsibFirmNumber: value || null })
        return true
    } catch {
        return t('context.profile.wsib_firm_invalid')
    }
}

const addRateGroup = () => {
    wsibRateGroups.value.push({ number: '', description: '' })
}

const removeRateGroup = (index: number) => {
    wsibRateGroups.value.splice(index, 1)
}

const handleSubmit = async (values: Record<string, string>) => {
    wsibGroupError.value = ''
    const payload = {
        legalName: values.legalName?.trim(),
        operatingName: values.operatingName?.trim() || null,
        wsibFirmNumber: values.wsibFirmNumber?.trim() || null,
        wsibRateGroups: wsibRateGroups.value.length ? wsibRateGroups.value : null,
        effectiveHeadcount:
            values.effectiveHeadcount === '' || values.effectiveHeadcount == null
                ? null
                : Number(values.effectiveHeadcount),
        sector: values.sector?.trim() || null,
        naicsCode: values.naicsCode?.trim() || null,
        riskComplexity: selectedComplexity.value?.id ?? null,
        mainContactUserId: selectedMainContact.value?.id ?? null,
        shifts: null,
        headcountAsOf: null,
    }

    try {
        await organizationProfileSchema.validate(payload, { abortEarly: false })
    } catch {
        toast.showToast(t('common.error'), t('context.profile.validation_failed'), 'error')
        return
    }

    if (payload.wsibRateGroups?.length) {
        for (const group of payload.wsibRateGroups) {
            if (!/^\d{1,6}$/.test(String(group.number).trim())) {
                wsibGroupError.value = t('context.profile.wsib_rate_group_invalid')
                return
            }
            if (!group.description?.trim()) {
                wsibGroupError.value = t('context.profile.wsib_rate_group_invalid')
                return
            }
        }
    }

    saving.value = true
    try {
        const updated = await updateOrganizationProfile(payload, authStore)
        activeSites.value = updated.activeSites || []
        toast.showToast(t('common.success'), t('context.profile.toast_saved'), 'success')
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, ORGANIZATION_ERROR_I18N_PREFIX) ||
                t('context.profile.toast_save_failed'),
            'error'
        )
    } finally {
        saving.value = false
    }
}

onMounted(async () => {
    try {
        users.value = (await apiGet<User[]>('/users', authStore)) || []
        const profile = await getOrganizationProfile(authStore)
        activeSites.value = profile.activeSites || []
        wsibRateGroups.value = profile.wsibRateGroups?.length
            ? [...profile.wsibRateGroups]
            : []
        formValues.value = {
            legalName: profile.legalName,
            operatingName: profile.operatingName || '',
            wsibFirmNumber: profile.wsibFirmNumber || '',
            effectiveHeadcount:
                profile.effectiveHeadcount != null ? String(profile.effectiveHeadcount) : '',
            sector: profile.sector || '',
            naicsCode: profile.naicsCode || '',
        }
        if (profile.riskComplexity) {
            selectedComplexity.value =
                complexityOptions.value.find((o) => o.id === profile.riskComplexity) || null
        }
        if (profile.mainContactUserId) {
            selectedMainContact.value =
                users.value.find((u) => u.id === profile.mainContactUserId) || null
        }
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, ORGANIZATION_ERROR_I18N_PREFIX) ||
                t('context.profile.toast_load_failed'),
            'error'
        )
    } finally {
        loading.value = false
    }
})
</script>