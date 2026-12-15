<template>
    <div id="site-form-root" class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="p-4 sm:p-6 lg:p-8">
            <div class="max-w-3xl mx-auto bg-white rounded-lg border shadow-sm">
                <div class="p-6 border-b">
                    <h2 class="text-lg">
                        {{ isEditMode ? t('sites.form.title_edit') : t('sites.form.title_add') }}
                    </h2>
                    <p class="text-neutral-500 text-sm">{{ t('sites.form.subtitle') }}</p>
                </div>

                <Form
                    v-if="!loading"
                    @submit="handleSubmit"
                    :initial-values="formValues"
                    class="p-6 space-y-6"
                >
                    <AppInputForm
                        name="name"
                        :label="t('common.Name')"
                        :placeholder="t('common.Name')"
                        :rules="(v: string) => (!v ? t('sites.form.name_required') : true)"
                        required
                        test-id="site-name-input"
                    />
                    <AppInputForm
                        name="code"
                        :label="t('sites.fields.code')"
                        :placeholder="t('sites.fields.code')"
                        test-id="site-code-input"
                    />

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('sites.fields.type') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <Select2
                            v-model="selectedType"
                            :values="typeOptions"
                            :display="(v: SiteTypeOption) => v.label"
                            :placeholder="t('sites.form.type_placeholder')"
                            test-id="site-type-select"
                        />
                    </div>

                    <AppInputForm
                        name="addressLine1"
                        :label="t('sites.fields.address_line1')"
                        :placeholder="t('sites.fields.address_line1')"
                        test-id="site-address1"
                    />
                    <AppInputForm
                        name="addressLine2"
                        :label="t('sites.fields.address_line2')"
                        :placeholder="t('sites.fields.address_line2')"
                        test-id="site-address2"
                    />
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <AppInputForm
                            name="city"
                            :label="t('sites.fields.city')"
                            :placeholder="t('sites.fields.city')"
                            test-id="site-city"
                        />
                        <AppInputForm
                            name="province"
                            :label="t('sites.fields.province')"
                            :placeholder="t('sites.fields.province')"
                            test-id="site-province"
                        />
                        <AppInputForm
                            name="postalCode"
                            :label="t('sites.fields.postal_code')"
                            :placeholder="t('sites.fields.postal_code')"
                            test-id="site-postal"
                        />
                        <AppInputForm
                            name="country"
                            :label="t('sites.fields.country')"
                            :placeholder="t('sites.fields.country')"
                            test-id="site-country"
                        />
                    </div>

                    <AppInputForm
                        name="timeZone"
                        :label="t('sites.fields.time_zone')"
                        :placeholder="defaultTimeZone"
                        test-id="site-timezone-input"
                    />

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <AppInputForm
                            name="activeFrom"
                            type="date"
                            :label="t('sites.fields.active_from')"
                            placeholder=""
                            test-id="site-active-from"
                        />
                        <AppInputForm
                            name="activeTo"
                            type="date"
                            :label="t('sites.fields.active_to')"
                            placeholder=""
                            test-id="site-active-to"
                        />
                    </div>

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('sites.fields.owner') }}
                        </label>
                        <SearcheableSelect
                            v-model="selectedOwner"
                            :values="users"
                            :display="displayUser"
                            :placeholder="t('sites.form.owner_placeholder')"
                            test-id="site-owner-select"
                        />
                    </div>

                    <div class="flex items-center gap-2">
                        <input
                            id="site-main-office"
                            type="checkbox"
                            v-model="isMainOffice"
                            class="h-4 w-4 rounded border-neutral-300"
                            test-id="site-main-office-checkbox"
                        />
                        <label for="site-main-office" class="text-sm text-neutral-700">
                            {{ t('sites.fields.is_main_office') }}
                        </label>
                    </div>

                    <div class="flex justify-end gap-3 border-t pt-6">
                        <AppButton buttonStyle="secondary" type="button" @click="cancel" test-id="site-cancel-button">
                            {{ t('common.cancel') }}
                        </AppButton>
                        <AppButton buttonStyle="primary" type="submit" :loading="saving" test-id="site-save-button">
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
import { useRoute, useRouter } from 'vue-router'
import { Form } from 'vee-validate'
import { DateTime } from 'luxon'
import BreadCrums from '@/components/breadCrums.vue'
import AppInputForm from '@/components/AppInputForm.vue'
import AppButton from '@/components/AppButton.vue'
import Select2 from '@/components/Select2.vue'
import SearcheableSelect from '@/components/SearcheableSelect.vue'
import Spinner from '@/components/Spinner.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { apiGet } from '@/util/api'
import { formatApiErrorMessage } from '@/util/util'
import type { User } from '@/util/interfaces'
import { DEFAULT_SITE_TIME_ZONE } from '@/util/site-time'
import {
    createSite,
    getSite,
    SITES_ERROR_I18N_PREFIX,
    updateSite,
    type SiteType,
} from './endpoints'

type SiteTypeOption = { id: SiteType; label: string }

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const siteId = route.params.id as string | undefined
const isEditMode = !!siteId
const loading = ref(isEditMode)
const saving = ref(false)
const isMainOffice = ref(false)
const selectedOwner = ref<User | null>(null)
const users = ref<User[]>([])
const selectedType = ref<SiteTypeOption | null>(null)
const loadedTimeZone = ref(DEFAULT_SITE_TIME_ZONE)
const formValues = ref<Record<string, string>>({})
const defaultTimeZone = DEFAULT_SITE_TIME_ZONE

const siteTypes: SiteType[] = [
    'office',
    'plant',
    'warehouse',
    'construction_project',
    'telework',
    'other',
]

const typeOptions = computed((): SiteTypeOption[] => {
    void locale.value
    return siteTypes.map((id) => ({ id, label: t(`sites.types.${id}`) }))
})

const crumbs = computed(() => [
    { name: t('nav.sites'), path: '/admin/sites', icon: 'fa-solid fa-building' },
    {
        name: isEditMode ? t('sites.form.breadcrumb_edit') : t('sites.form.breadcrumb_add'),
        path: '',
        icon: '',
    },
])

const displayUser = (user?: User | null) =>
    user ? `${user.fname} ${user.lname} (${user.email})` : ''

const dateInputToEpoch = (value: string | undefined, zone: string): number | null => {
    if (!value) return null
    const dt = DateTime.fromISO(value, { zone }).startOf('day')
    return dt.isValid ? dt.toMillis() : null
}

const epochToDateInput = (ms: number | null | undefined, zone: string): string => {
    if (ms == null) return ''
    return DateTime.fromMillis(ms, { zone: 'utc' }).setZone(zone).toISODate() || ''
}

const handleSubmit = async (values: Record<string, string>) => {
    if (!selectedType.value) {
        toast.showToast(t('common.error'), t('sites.form.type_required'), 'error')
        return
    }
    const zone = values.timeZone?.trim() || DEFAULT_SITE_TIME_ZONE
    saving.value = true
    const payload = {
        name: values.name,
        code: values.code?.trim() || null,
        type: selectedType.value.id,
        addressLine1: values.addressLine1?.trim() || null,
        addressLine2: values.addressLine2?.trim() || null,
        city: values.city?.trim() || null,
        province: values.province?.trim() || 'ON',
        postalCode: values.postalCode?.trim() || null,
        country: values.country?.trim() || 'CA',
        timeZone: zone,
        activeFrom: dateInputToEpoch(values.activeFrom, zone),
        activeTo: dateInputToEpoch(values.activeTo, zone),
        ownerUserId: selectedOwner.value?.id ?? null,
        isMainOffice: isMainOffice.value,
    }
    try {
        if (isEditMode && siteId) {
            await updateSite(siteId, payload, authStore)
            toast.showToast(t('common.success'), t('sites.form.toast_updated'), 'success')
            router.push(`/admin/sites/${siteId}`)
        } else {
            const created = await createSite(payload, authStore)
            toast.showToast(t('common.success'), t('sites.form.toast_created'), 'success')
            router.push(`/admin/sites/${created.id}`)
        }
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, SITES_ERROR_I18N_PREFIX) ||
                t('sites.form.toast_save_failed'),
            'error'
        )
    } finally {
        saving.value = false
    }
}

const cancel = () => {
    router.push(isEditMode && siteId ? `/admin/sites/${siteId}` : '/admin/sites')
}

onMounted(async () => {
    try {
        users.value = (await apiGet<User[]>('/users', authStore)) || []
    } catch {
        users.value = []
    }

    if (isEditMode && siteId) {
        try {
            const site = await getSite(siteId, authStore)
            loadedTimeZone.value = site.timeZone || DEFAULT_SITE_TIME_ZONE
            isMainOffice.value = site.isMainOffice
            selectedType.value =
                typeOptions.value.find((o) => o.id === site.type) || typeOptions.value[0]
            if (site.ownerUserId) {
                selectedOwner.value = users.value.find((u) => u.id === site.ownerUserId) || null
            }
            formValues.value = {
                name: site.name,
                code: site.code || '',
                addressLine1: site.addressLine1 || '',
                addressLine2: site.addressLine2 || '',
                city: site.city || '',
                province: site.province || 'ON',
                postalCode: site.postalCode || '',
                country: site.country || 'CA',
                timeZone: site.timeZone || DEFAULT_SITE_TIME_ZONE,
                activeFrom: epochToDateInput(site.activeFrom, loadedTimeZone.value),
                activeTo: epochToDateInput(site.activeTo, loadedTimeZone.value),
            }
        } catch (error: unknown) {
            const err = error as { response?: { data?: unknown } }
            toast.showToast(
                t('common.error'),
                formatApiErrorMessage(err.response?.data, t, SITES_ERROR_I18N_PREFIX) ||
                    t('sites.form.toast_load_failed'),
                'error'
            )
            router.push('/admin/sites')
        } finally {
            loading.value = false
        }
    } else {
        selectedType.value = typeOptions.value[0]
        formValues.value = {
            province: 'ON',
            country: 'CA',
            timeZone: DEFAULT_SITE_TIME_ZONE,
        }
    }
})
</script>