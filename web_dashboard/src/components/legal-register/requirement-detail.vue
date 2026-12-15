<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main v-if="requirement" class="p-4 sm:p-6 lg:p-8 space-y-4 max-w-4xl">
            <header class="bg-white border rounded-lg p-6 flex flex-wrap justify-between gap-3">
                <div>
                    <h1 class="text-xl font-semibold">
                        {{ requirement.instrument?.citation }} — {{ requirement.section }}
                    </h1>
                    <p class="text-sm text-neutral-500 mt-1">{{ requirement.instrument?.title }}</p>
                </div>
                <Can subject="legal_requirements" :actions="['update']">
                    <AppButton
                        buttonStyle="secondary"
                        :href="`/plan/legal-register/requirements/${requirement.id}/edit`"
                    >
                        {{ t('common.edit') }}
                    </AppButton>
                </Can>
            </header>

            <Tabs v-model="currentTab" :tabs="tabLabels" />

            <section v-if="currentTab === 0" class="bg-white border rounded-lg p-6 space-y-4 text-sm">
                <p>{{ requirement.summary }}</p>
                <div class="grid md:grid-cols-2 gap-4">
                    <div>
                        <p class="text-neutral-500">{{ t('legalRegister.requirement.form.topic') }}</p>
                        <p>{{ requirement.topic?.name }}</p>
                    </div>
                    <div>
                        <p class="text-neutral-500">{{ t('legalRegister.filters.applicability') }}</p>
                        <p>{{ t(`legalRegister.applicability.${requirement.applicability}`) }}</p>
                    </div>
                    <div v-if="requirement.applicabilityRationale">
                        <p class="text-neutral-500">{{ t('legalRegister.requirement.form.rationale') }}</p>
                        <p>{{ requirement.applicabilityRationale }}</p>
                    </div>
                </div>
            </section>

            <section v-else-if="currentTab === 1" class="bg-white border rounded-lg p-6">
                <RequirementLinksTab
                    :requirement-id="requirement.id"
                    :can-edit="canEditLinks"
                />
            </section>

            <section v-else-if="currentTab === 2" class="bg-white border rounded-lg p-6">
                <ClauseLinksPanel
                    record-type="legal_requirement"
                    :record-id="requirement.id"
                    :can-edit="
                        authStore.hasPermissions({
                            subject: 'evidence_links',
                            actions: ['create', 'delete'],
                        })
                    "
                />
            </section>

            <section v-else-if="currentTab === 3" class="bg-white border rounded-lg p-6">
                <HistoryView entityType="legal_requirements" :entityId="requirement.id" />
            </section>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import AppButton from '@/components/AppButton.vue'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import Tabs from '@/components/Tabs.vue'
import HistoryView from '@/components/history-view.vue'
import ClauseLinksPanel from '@/components/evidence/ClauseLinksPanel.vue'
import RequirementLinksTab from './requirement-links-tab.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import { getRequirement, LEGAL_ERROR_I18N_PREFIX, type LegalRequirement } from './endpoints'

const { t } = useI18n()
const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()

const requirement = ref<LegalRequirement | null>(null)
const currentTab = ref(0)

const tabLabels = computed(() => [
    t('legalRegister.requirement.tabs.details'),
    t('legalRegister.requirement.tabs.links'),
    t('legalRegister.requirement.tabs.clauses'),
    t('legalRegister.requirement.tabs.history'),
])

const canEditLinks = computed(() =>
    authStore.hasPermissions({ subject: 'legal_requirements', actions: ['update'] }),
)

const crumbs = computed(() => [
    { name: t('nav.legalRegister'), path: '/plan/legal-register', icon: 'fa-solid fa-gavel' },
    {
        name: requirement.value?.section || t('legalRegister.requirement.view_title'),
        path: route.path,
        icon: 'fa-solid fa-eye',
    },
])

onMounted(async () => {
    try {
        requirement.value = await getRequirement(route.params.id as string, authStore)
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                t('legalRegister.requirement.load_failed'),
            'error',
        )
    }
})
</script>