<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
            <header class="flex flex-wrap justify-between gap-3 items-center">
                <h1 class="text-lg font-semibold">
                    {{ t('legalRegister.pack.review.title') }}
                </h1>
                <p v-if="rows.length" class="text-sm text-neutral-600">
                    {{ t('legalRegister.pack.review.progress', { current: index + 1, total: rows.length }) }}
                </p>
            </header>

            <p v-if="loading" class="text-neutral-500">{{ t('common.loading') }}</p>
            <p v-else-if="!rows.length" class="text-neutral-600">
                {{ t('legalRegister.pack.review.empty') }}
            </p>

            <template v-else-if="current">
                <section class="bg-white border rounded-lg p-4 text-sm space-y-1">
                    <p class="font-medium text-neutral-900">{{ current.instrumentTitle }}</p>
                    <p class="text-neutral-500">{{ current.instrumentCitation }} · {{ current.section }}</p>
                    <p v-if="current.reviewNote" class="text-amber-700 text-xs mt-2">{{ current.reviewNote }}</p>
                </section>

                <form
                    name="pack-requirement-review-form"
                    class="bg-white border rounded-lg p-6 space-y-4"
                    @submit.prevent="accept"
                >
                    <div>
                        <label class="text-sm font-medium">{{ t('legalRegister.requirement.form.summary') }}</label>
                        <textarea v-model="form.summary" rows="4" class="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
                    </div>
                    <div>
                        <label class="text-sm font-medium">{{ t('legalRegister.requirement.form.topic') }}</label>
                        <Select2
                            v-model="selectedTopic"
                            :values="topics"
                            :display="(o: LegalTopic) => o.name"
                            :placeholder="t('legalRegister.filters.any')"
                            class="mt-1"
                        />
                    </div>
                    <div>
                        <label class="text-sm font-medium">{{ t('legalRegister.filters.applicability') }}</label>
                        <Select2
                            v-model="selectedApplicability"
                            :values="applicabilityOptions"
                            :display="(o: Option) => o.label"
                            :placeholder="t('legalRegister.filters.any')"
                            class="mt-1"
                        />
                    </div>
                    <div v-if="needsRationale">
                        <label class="text-sm font-medium">{{ t('legalRegister.requirement.form.rationale') }}</label>
                        <textarea
                            v-model="form.applicabilityRationale"
                            rows="2"
                            class="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                        />
                    </div>
                    <div v-if="showTeamSelect">
                        <label class="text-sm font-medium">{{ t('legalRegister.requirement.form.team') }}</label>
                        <Select2
                            v-model="selectedTeam"
                            :values="teams"
                            :display="(team: OrganizationUnit) => team.name"
                            :placeholder="t('legalRegister.filters.any')"
                            class="mt-1"
                        />
                    </div>
                    <div>
                        <label class="text-sm font-medium">{{ t('legalRegister.requirement.form.owner') }}</label>
                        <SearcheableApiSelect2
                            v-model="selectedOwner"
                            :results="ownerResults"
                            :display="(u: UserRow) => u.name"
                            :changeQuery="onOwnerQuery"
                            :placeholder="t('legalRegister.requirement.form.owner_placeholder')"
                            class="mt-1"
                        />
                    </div>
                    <footer class="flex flex-wrap justify-between gap-2 pt-2">
                        <div class="flex gap-2">
                            <AppButton type="button" buttonStyle="secondary" :disabled="index === 0" @click="go(-1)">
                                {{ t('legalRegister.pack.review.previous') }}
                            </AppButton>
                            <AppButton
                                type="button"
                                buttonStyle="secondary"
                                :disabled="index >= rows.length - 1"
                                @click="go(1)"
                            >
                                {{ t('legalRegister.pack.review.next') }}
                            </AppButton>
                        </div>
                        <div class="flex gap-2">
                            <AppButton type="button" buttonStyle="secondary" @click="rejectOpen = true">
                                {{ t('legalRegister.pack.review.reject') }}
                            </AppButton>
                            <AppButton type="submit" buttonStyle="primary" :disabled="saving">
                                {{ t('legalRegister.pack.review.accept') }}
                            </AppButton>
                        </div>
                    </footer>
                </form>
            </template>

            <form
                v-if="rejectOpen"
                name="pack-reject-form"
                class="bg-white border rounded-lg p-4 space-y-3"
                @submit.prevent="reject"
            >
                <label class="text-sm font-medium">{{ t('legalRegister.pack.review.reject_reason') }}</label>
                <textarea v-model="rejectReason" rows="3" class="w-full rounded-md border px-3 py-2 text-sm" required />
                <footer class="flex justify-end gap-2">
                    <AppButton type="button" buttonStyle="secondary" @click="rejectOpen = false">
                        {{ t('common.cancel') }}
                    </AppButton>
                    <AppButton type="submit" buttonStyle="primary" :disabled="saving">
                        {{ t('legalRegister.pack.review.reject_confirm') }}
                    </AppButton>
                </footer>
            </form>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import AppButton from '@/components/AppButton.vue'
import BreadCrums from '@/components/breadCrums.vue'
import Select2 from '@/components/Select2.vue'
import SearcheableApiSelect2 from '@/components/SearcheableApiSelect2.vue'
import { getUsersWithPermissions } from '@/components/common/endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import type { OrganizationUnit } from '@/util/interfaces'
import { formatApiErrorMessage } from '@/util/util'
import {
    acceptPackRequirement,
    getLegalRequirementTeams,
    LEGAL_ERROR_I18N_PREFIX,
    listPendingRequirements,
    listTopics,
    rejectPackRequirement,
    type LegalApplicability,
    type LegalTopic,
    type PendingPackRow,
} from './endpoints'
import { requirementFormIsValid, type RequirementFormValues } from './requirement-form-rules'

type Option = { id: string; label: string }
type UserRow = { id: string; name: string }

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const loading = ref(true)
const saving = ref(false)
const rows = ref<PendingPackRow[]>([])
const index = ref(Number(route.query.index) || 0)
const topics = ref<LegalTopic[]>([])
const teams = ref<OrganizationUnit[]>([])
const ownerResults = ref<UserRow[]>([])
const selectedTopic = ref<LegalTopic | null>(null)
const selectedApplicability = ref<Option | null>(null)
const selectedTeam = ref<OrganizationUnit | null>(null)
const selectedOwner = ref<UserRow | null>(null)
const rejectOpen = ref(false)
const rejectReason = ref('')

const form = ref({
    section: '',
    summary: '',
    applicabilityRationale: '',
})

const current = computed(() => rows.value[index.value] ?? null)
const showTeamSelect = computed(() => teams.value.length > 1)

const applicabilityOptions = computed<Option[]>(() =>
    (['applicable', 'partly', 'not_applicable'] as LegalApplicability[]).map((id) => ({
        id,
        label: t(`legalRegister.applicability.${id}`),
    })),
)

const needsRationale = computed(
    () =>
        selectedApplicability.value?.id === 'partly' ||
        selectedApplicability.value?.id === 'not_applicable',
)

const crumbs = computed(() => [
    { name: t('nav.legalRegister'), path: '/plan/legal-register', icon: 'fa-solid fa-gavel' },
    { name: t('legalRegister.pack.review.title'), path: '/plan/legal-register/pack-review', icon: 'fa-solid fa-list-check' },
])

const loadRows = async () => {
    loading.value = true
    try {
        const grouped = await listPendingRequirements(authStore)
        rows.value = grouped.flatMap((g) =>
            g.requirements.map((r) => ({
                ...r,
                instrumentTitle: g.instrument.title,
                instrumentCitation: g.instrument.citation,
            })),
        )
        if (index.value >= rows.value.length) index.value = 0
    } finally {
        loading.value = false
    }
}

const hydrateCurrent = () => {
    const row = current.value
    if (!row) return
    form.value.section = row.section
    form.value.summary = row.summary
    form.value.applicabilityRationale = ''
    selectedTopic.value = topics.value.find((tpc) => tpc.id === row.topicId) || null
    selectedApplicability.value = null
    selectedOwner.value = null
    rejectReason.value = ''
    rejectOpen.value = false
}

watch(current, hydrateCurrent)

const buildValues = (): RequirementFormValues => ({
    instrumentId: 'pack',
    section: form.value.section,
    summary: form.value.summary,
    topicId: selectedTopic.value?.id || '',
    applicability: (selectedApplicability.value?.id as LegalApplicability) || '',
    applicabilityRationale: form.value.applicabilityRationale,
    allSites: true,
    ownerId: selectedOwner.value?.id || '',
    teamId: selectedTeam.value?.id ?? teams.value[0]?.id ?? null,
})

const onOwnerQuery = async (query: string) => {
    const users = await getUsersWithPermissions('legal_requirements', authStore, {
        teamIds: selectedTeam.value?.id ? [selectedTeam.value.id] : [],
    })
    ownerResults.value = users
        .filter((u) => {
            const name = `${u.fname || ''} ${u.lname || ''}`.trim() || u.email || ''
            return !query.trim() || name.toLowerCase().includes(query.toLowerCase())
        })
        .map((u) => ({
            id: u.id,
            name: `${u.fname || ''} ${u.lname || ''}`.trim() || u.email || u.id,
        }))
}

const go = (delta: number) => {
    index.value = Math.min(Math.max(0, index.value + delta), rows.value.length - 1)
    router.replace({ query: { index: String(index.value) } })
}

const accept = async () => {
    if (!current.value) return
    if (!requirementFormIsValid(buildValues(), { requireInstrument: false })) {
        toast.showToast(t('common.error'), t('legalRegister.requirement.form.validation_failed'), 'error')
        return
    }
    saving.value = true
    try {
        await acceptPackRequirement(
            current.value.id,
            {
                section: form.value.section.trim(),
                summary: form.value.summary.trim(),
                topicId: selectedTopic.value!.id,
                applicability: selectedApplicability.value!.id as LegalApplicability,
                applicabilityRationale: needsRationale.value
                    ? form.value.applicabilityRationale.trim()
                    : undefined,
                allSites: true,
                ownerId: selectedOwner.value!.id,
                teamId: Number(selectedTeam.value?.id ?? teams.value[0]?.id),
            },
            authStore,
        )
        toast.showToast(t('common.success'), t('legalRegister.pack.review.accepted'), 'success')
        rows.value.splice(index.value, 1)
        if (index.value >= rows.value.length) index.value = Math.max(0, rows.value.length - 1)
        hydrateCurrent()
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                t('legalRegister.pack.review.save_failed'),
            'error',
        )
    } finally {
        saving.value = false
    }
}

const reject = async () => {
    if (!current.value || !rejectReason.value.trim()) return
    saving.value = true
    try {
        await rejectPackRequirement(current.value.id, { reason: rejectReason.value.trim() }, authStore)
        toast.showToast(t('common.success'), t('legalRegister.pack.review.rejected'), 'success')
        rows.value.splice(index.value, 1)
        if (index.value >= rows.value.length) index.value = Math.max(0, rows.value.length - 1)
        hydrateCurrent()
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                t('legalRegister.pack.review.save_failed'),
            'error',
        )
    } finally {
        saving.value = false
        rejectOpen.value = false
    }
}

onMounted(async () => {
    topics.value = await listTopics(authStore)
    teams.value = await getLegalRequirementTeams(authStore)
    if (teams.value.length === 1) selectedTeam.value = teams.value[0]
    await loadRows()
    hydrateCurrent()
})
</script>