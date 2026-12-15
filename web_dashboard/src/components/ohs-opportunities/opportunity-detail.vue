<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs" />
        <main v-if="opportunity" class="pt-6 sm:px-2 2xl:px-8 space-y-6">
            <div class="bg-white border rounded-lg p-6 space-y-4">
                <div class="flex flex-col sm:flex-row sm:justify-between gap-3">
                    <h1 class="text-xl">{{ opportunity.title }}</h1>
                    <Can subject="ohs_opportunities" :actions="['update']">
                        <IconTooltipButton
                            buttonStyle="secondary"
                            :href="`/plan/ohs-opportunities/${opportunity.id}/edit`"
                            test-id="opp-edit-button"
                            :text="t('common.edit')"
                            iconClass="fa-solid fa-pen"
                        />
                    </Can>
                </div>
                <p v-if="opportunity.description" class="text-sm whitespace-pre-wrap">
                    {{ opportunity.description }}
                </p>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                        <p class="text-neutral-500">{{ t('ohsOpportunities.form.benefit') }}</p>
                        <p class="whitespace-pre-wrap">{{ opportunity.benefit }}</p>
                    </div>
                    <div>
                        <p class="text-neutral-500">{{ t('ohsOpportunities.form.benefit_level') }}</p>
                        <p>{{ t(`ohsOpportunities.benefit_levels.${opportunity.benefitLevel}`) }}</p>
                    </div>
                    <div>
                        <p class="text-neutral-500">{{ t('ohsOpportunities.form.owner') }}</p>
                        <p>{{ ownerName }}</p>
                    </div>
                    <div>
                        <p class="text-neutral-500">{{ t('ohsOpportunities.form.target_date') }}</p>
                        <p>{{ targetDateLabel }}</p>
                    </div>
                    <div>
                        <p class="text-neutral-500">{{ t('ohsOpportunities.detail.status') }}</p>
                        <p>{{ t(`ohsOpportunities.statuses.${opportunity.status}`) }}</p>
                    </div>
                </div>

                <Can subject="ohs_opportunities" :actions="['update']">
                    <form
                        name="ohsOpportunityStatus"
                        class="border-t pt-4 space-y-3"
                        @submit.prevent="submitStatus"
                    >
                        <label class="block text-sm font-medium" for="opp-status-select">
                            {{ t('ohsOpportunities.detail.change_status') }}
                        </label>
                        <div class="flex flex-col sm:flex-row gap-3 items-start">
                            <Select2
                                id="opp-status-select"
                                v-model="selectedStatus"
                                :values="statusOptions"
                                :display="(o?: StatusOption) => o?.label || ''"
                                :placeholder="t('ohsOpportunities.detail.change_status')"
                                test-id="opp-status-select"
                            />
                            <div v-if="showReason" class="flex-1 w-full space-y-1">
                                <label class="block text-sm" for="opp-status-reason">
                                    {{ t('ohsOpportunities.detail.status_reason') }}
                                </label>
                                <textarea
                                    id="opp-status-reason"
                                    v-model="statusReason"
                                    name="statusReason"
                                    rows="2"
                                    class="w-full border rounded-md p-2 text-sm"
                                    test-id="opp-status-reason"
                                />
                            </div>
                            <AppButton
                                button-style="primary"
                                type="submit"
                                test-id="opp-status-save"
                            >
                                {{ t('ohsOpportunities.detail.apply_status') }}
                            </AppButton>
                        </div>
                    </form>
                </Can>
            </div>

            <section>
                <h2 class="text-lg mb-2">{{ t('ohsOpportunities.detail.tab_actions') }}</h2>
                <ImmediateActions
                    parent-type="ohs_opportunity"
                    :parent-id="opportunity.id"
                    :organization-unit-id="opportunity.teamId"
                    parent-permission-subject="ohs_opportunities"
                    :can-edit="authStore.hasPermissions({ subject: 'ohs_opportunities', actions: ['update'] })"
                />
            </section>

            <ClauseLinksPanel
                record-type="ohs_opportunity"
                :record-id="opportunity.id"
                :can-edit="
                    authStore.hasPermissions({
                        subject: 'evidence_links',
                        actions: ['create', 'delete'],
                    }) && authStore.hasPermissions({ subject: 'ohs_opportunities', actions: ['update'] })
                "
                test-id="opp-clause-links"
            />
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import IconTooltipButton from '@/components/IconTooltipButton.vue'
import AppButton from '@/components/AppButton.vue'
import Select2 from '@/components/Select2.vue'
import ImmediateActions from '@/components/common/immediate-actions.vue'
import ClauseLinksPanel from '@/components/evidence/ClauseLinksPanel.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    getOhsOpportunity,
    OHS_OPPORTUNITY_ERROR_I18N_PREFIX,
    OhsOpportunityStatus,
    updateOhsOpportunityStatus,
    type OhsOpportunity,
} from './endpoints'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const opportunity = ref<OhsOpportunity | null>(null)
const statusReason = ref('')
type StatusOption = { value: OhsOpportunityStatus; label: string }
const selectedStatus = ref<StatusOption | null>(null)

const statusOptions = computed(() =>
    Object.values(OhsOpportunityStatus).map((value) => ({
        value,
        label: t(`ohsOpportunities.statuses.${value}`),
    }))
)

const showReason = computed(
    () => selectedStatus.value?.value === OhsOpportunityStatus.NOT_PURSUED
)

const crumbs = computed(() => [
    {
        name: t('ohsOpportunities.list.breadcrumb'),
        path: '/plan/ohs-opportunities',
        icon: 'fa-solid fa-lightbulb',
    },
    {
        name: opportunity.value?.title || t('ohsOpportunities.detail.title'),
        path: '',
        icon: '',
    },
])

const ownerName = computed(() => {
    if (!opportunity.value?.owner) return '—'
    return `${opportunity.value.owner.fname || ''} ${opportunity.value.owner.lname || ''}`.trim() || '—'
})

const targetDateLabel = computed(() => {
    if (!opportunity.value?.targetDate) return '—'
    return new Date(opportunity.value.targetDate).toLocaleDateString()
})

async function load() {
    opportunity.value = await getOhsOpportunity(authStore, String(route.params.id))
    selectedStatus.value =
        statusOptions.value.find((o) => o.value === opportunity.value?.status) ?? null
    statusReason.value = opportunity.value?.statusReason || ''
}

async function submitStatus() {
    if (!opportunity.value || !selectedStatus.value) return
    try {
        await updateOhsOpportunityStatus(
            authStore,
            opportunity.value.id,
            selectedStatus.value.value,
            statusReason.value || undefined
        )
        await load()
        toast.showToast(t('common.save'), t('ohsOpportunities.detail.status_updated'), 'success')
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, OHS_OPPORTUNITY_ERROR_I18N_PREFIX) ||
                t('ohsOpportunities.form.validation_required'),
            'error'
        )
    }
}

watch(
    () => route.params.id,
    () => load()
)

onMounted(async () => {
    try {
        await load()
    } catch {
        router.push('/plan/ohs-opportunities')
    }
})
</script>