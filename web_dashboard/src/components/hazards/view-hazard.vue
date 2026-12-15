<template>
    <div id="hazard-view-container" class="min-h-screen">
        <BreadCrums :crumbs="crumbs" />

        <main id="main-content" class="pt-6 sm:px-2 2xl:px-8">
            <div
                v-if="loading"
                class="bg-white border border-neutral-200 rounded-lg p-8 text-center text-neutral-500"
            >
                {{ t('common.loading') }}
            </div>
            <div
                v-else-if="hazard"
                class="bg-white border border-neutral-200 rounded-lg p-6 space-y-6"
            >
                <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h1 class="text-xl text-neutral-900">{{ hazard.name }}</h1>
                        <p v-if="hazard.description" class="text-sm text-neutral-500 mt-1">
                            {{ hazard.description }}
                        </p>
                    </div>
                    <Can subject="hazards" :actions="['update']">
                        <IconTooltipButton
                            buttonStyle="secondary"
                            class="flex items-center gap-2"
                            :href="`/plan/hazards/${hazard.id}/edit`"
                            test-id="hazard-edit-button"
                            :text="t('common.edit')"
                            iconClass="fa-solid fa-pen"
                        />
                    </Can>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                        <p class="text-neutral-500">{{ t('hazards.main.col_hazard_type') }}</p>
                        <p class="text-neutral-900">
                            {{ hazard.hazardType?.name || t('hazards.main.na') }}
                        </p>
                    </div>
                    <div>
                        <p class="text-neutral-500">{{ t('hazards.main.col_org_units') }}</p>
                        <p class="text-neutral-900">
                            {{ hazard.teamId ? String(hazard.teamId) : t('hazards.main.no_org_units') }}
                        </p>
                    </div>
                    <div>
                        <p class="text-neutral-500">{{ t('hazards.main.col_risk_assessments') }}</p>
                        <p class="text-neutral-900">{{ formatRiskAssessments(hazard) }}</p>
                    </div>
                </div>

                <SurveySignalsPanel
                    v-if="hazard.hazardType?.id"
                    :hazard-type-id="hazard.hazardType.id"
                    :team-id="hazard.teamId"
                />
                <LegalRequirementsPanel
                    v-if="hazard.id"
                    record-type="hazard"
                    :record-id="hazard.id"
                    :can-edit="
                        authStore.hasPermissions({
                            subject: 'legal_requirements',
                            actions: ['update'],
                        })
                    "
                    test-id="hazard-legal-requirements"
                />
            </div>
            <ConsultationPanel
                v-if="hazard"
                record-type="hazard"
                :record-id="String(hazard.id)"
            />
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import BreadCrums from '../breadCrums.vue'
import Can from '../Can.vue'
import IconTooltipButton from '../IconTooltipButton.vue'
import ConsultationPanel from '../consultation/ConsultationPanel.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import type { OrganizationUnit } from '@/util/interfaces'
import LegalRequirementsPanel from '../legal-register/LegalRequirementsPanel.vue'
import { getHazard, HAZARDS_ERROR_I18N_PREFIX, type Hazard } from './endpoints'
import SurveySignalsPanel from '@/components/psychosocial-surveys/survey-signals-panel.vue'

const { t, locale } = useI18n()
const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()

const hazard = ref<Hazard | null>(null)
const loading = ref(false)
const hazardId = computed(() => route.params.id as string)

const crumbs = computed(() => [
    {
        name: t('nav.hazards'),
        path: '/plan/hazards',
        icon: 'fa-solid fa-triangle-exclamation'
    },
    {
        name: hazard.value?.name || t('hazards.view.title'),
        path: `/plan/hazards/${hazardId.value}`,
        icon: 'fa-solid fa-eye'
    }
])

const displayOrgUnit = (val?: OrganizationUnit | null) => {
    return val?.name || ''
}

const formatOrgUnitsList = (units: OrganizationUnit[] = []) => {
    if (!units.length) return t('hazards.main.no_org_units')
    return units.map((unit) => displayOrgUnit(unit)).join(', ')
}

const formatRiskAssessments = (current: Hazard) => {
    if (!current.riskAssessments?.length) return t('hazards.main.na')
    return current.riskAssessments.map((ra) => ra.name).join(', ')
}

const fetchHazard = async () => {
    loading.value = true
    try {
        hazard.value = await getHazard(hazardId.value, authStore)
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, HAZARDS_ERROR_I18N_PREFIX) ||
                t('hazards.form.toast_load_failed'),
            'error'
        )
    } finally {
        loading.value = false
    }
}

onMounted(async () => {
    await fetchHazard()
})
</script>
