<template>
    <div id="root" class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main id="main" class="container mx-auto px-4 py-8 pb-40">
            <div
                id="activity-form"
                class="bg-white rounded-lg border border-neutral-200 p-6"
                test-id="activity-form"
            >
                <div v-if="!loading">
                    <Form @submit="submitForm" class="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div class="lg:col-span-2">
                            <div class="space-y-6">
                                <div id="basic-info" class="space-y-4" test-id="basic-info-section">
                                    <h2 class="text-lg">{{ t('risks.add_activity.basic_info') }}</h2>
                                    <AppInputForm
                                        name="name"
                                        :label="t('risks.add_activity.name_label')"
                                        :placeholder="t('risks.add_activity.name_placeholder')"
                                        :value="initialValues.name"
                                        :rules="nameRule"
                                        :required="true"
                                        test-id="activity-name-input"
                                    />
                                </div>

                                <div class="space-y-2" v-if="showTeamSelect" test-id="org-units-section">
                                    <label class="block text-sm font-medium text-neutral-700">
                                        {{ t('risks.add_activity.org_units_label') }}
                                        <span class="text-red-700">*</span>
                                    </label>
                                    <SearcheableMultiSelect
                                        v-model="selectedTeams"
                                        :results="teams"
                                        :display="(team?: OrganizationUnit) => team?.name || ''"
                                        :placeholder="t('risks.add_activity.org_units_placeholder')"
                                        test-id="org-unit-tree"
                                    />
                                </div>
                                <div class="flex justify-end gap-4 rtl:justify-start">
                                    <AppButton
                                        buttonStyle="secondary"
                                        type="button"
                                        test-id="cancel-activity-button"
                                        @click="
                                            () =>
                                                router.push(
                                                    (route.query.redirect as string) ||
                                                        settingsHref
                                                )
                                        "
                                    >
                                        {{ t('common.cancel') }}
                                    </AppButton>
                                    <AppButton
                                        buttonStyle="primary"
                                        type="submit"
                                        :loading="isSubmitting"
                                        test-id="save-activity-button"
                                    >
                                        {{ t('common.save_changes') }}
                                    </AppButton>
                                </div>
                            </div>
                        </div>
                    </Form>
                </div>
                <div v-else>
                    <div
                        class="p-6 border-t bg-neutral-50 flex items-center justify-center gap-4 h-60"
                    >
                        <Spinner width="5" />
                    </div>
                </div>
            </div>
        </main>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Form } from 'vee-validate'
import { useRouter, useRoute } from 'vue-router'
import AppInputForm from '@/components/AppInputForm.vue'
import AppButton from '@/components/AppButton.vue'
import { useAuthStore } from '../../stores/auth'
import { apiPost, apiGet, apiPut } from '../../util/api'
import { useToast } from '../../stores/notification'
import { exists, formatApiErrorMessage } from '../../util/util'
import Spinner from '../Spinner.vue'
import type { OrganizationUnit, RiskActivity } from '@/util/interfaces'
import SearcheableMultiSelect from '../SearcheableMultiSelect.vue'
import BreadCrums from '../breadCrums.vue'
import { getOrgUnits } from '@/components/common/endpoints'
import { showTeamPicker, resolveSelectedTeams } from '@/util/teams-feature'
import { PROCESS_ROOT, resolveProcessId } from '../processes/process-paths'
import { riskCrumbs, riskPaths } from './paths'

const { t, locale } = useI18n()
const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()
const activityId = route.params.id as string
const isEditMode = !!activityId
const isSubmitting = ref(false)
const initialValues = ref<{ [key: string]: string | number }>({})
const teams = ref<OrganizationUnit[]>([])
const selectedTeams = ref<OrganizationUnit[]>([])
const loading = ref(true)

const showTeamSelect = computed(() => showTeamPicker(teams.value.length))
const processId = computed(() => resolveProcessId(route))
const settingsHref = computed(() =>
    processId.value ? riskPaths.settings(processId.value, 2) : PROCESS_ROOT
)

const nameRule = (v: any) => (!exists(v) ? t('risks.add_activity.name_required') : true)

const crumbs = computed(() => {
    void locale.value
    return riskCrumbs(t, processId.value, [
        {
            name: t('risks.settings.breadcrumb_settings'),
            path: settingsHref.value,
            icon: 'fa-solid fa-gear'
        },
        {
            name: isEditMode
                ? t('risks.add_activity.breadcrumb_edit')
                : t('risks.add_activity.breadcrumb_add'),
            path: processId.value
                ? isEditMode
                    ? riskPaths.activityEdit(processId.value, activityId)
                    : riskPaths.activities(processId.value)
                : PROCESS_ROOT,
            icon: 'fa-solid fa-plus'
        }
    ])
})

onMounted(async () => {
    try {
        const teamsResponse = await getOrgUnits('risk_activities', authStore)
        teams.value = teamsResponse || []
        selectedTeams.value = resolveSelectedTeams(teams.value)

        if (isEditMode) {
            const activityResponse = await apiGet<RiskActivity>(
                `/risks/activities/${activityId}`,
                authStore
            )

            initialValues.value = {
                name: activityResponse.name
            }

            const existingUnits = activityResponse.activityOrganizationUnits.map(
                (unit) => unit.organizationUnit.id
            )
            selectedTeams.value = resolveSelectedTeams(
                teams.value,
                teams.value.filter((team) => existingUnits.includes(team.id))
            )
        }
        loading.value = false
    } catch (error: any) {
        toast.showToast(
            t('risks.add_activity.toast_load_title'),
            formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
                t('risks.add_activity.toast_load_fallback'),
            'error'
        )
        if (isEditMode) {
            router.push((route.query.redirect as string) || settingsHref.value)
        }
    }
})

const submitForm = async (values: any) => {
    isSubmitting.value = true

    if (!selectedTeams.value[0]) {
        toast.showToast(t('common.error'), t('risks.add_activity.toast_org_required'), 'error')
        isSubmitting.value = false
        return
    }

    const activityData = {
        name: values.name,
        organizationUnits: selectedTeams.value.map((unit) => ({
            id: unit.id
        })),
        includeChildren: false
    }

    try {
        if (isEditMode) {
            await apiPut(`/risks/activities/${activityId}`, activityData, authStore)
            toast.showToast(t('common.success'), t('risks.add_activity.toast_updated'), 'success')
        } else {
            await apiPost('/risks/activities', activityData, authStore)
            toast.showToast(t('common.success'), t('risks.add_activity.toast_created'), 'success')
        }
        if (route.query.redirect) {
            router.push(route.query.redirect as string)
        } else {
            router.push(settingsHref.value)
        }
    } catch (error: any) {
        isSubmitting.value = false
        toast.showToast(
            isEditMode
                ? t('risks.add_activity.toast_error_update')
                : t('risks.add_activity.toast_error_create'),
                formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
                t('risks.add_activity.toast_error_save_fallback'),
            'error'
        )
    }
}
</script>
