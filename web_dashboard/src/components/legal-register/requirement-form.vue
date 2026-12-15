<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
            <form
                id="legal-requirement-form"
                name="legal-requirement-form"
                class="bg-white border rounded-lg p-6 space-y-6"
                @submit.prevent="submit"
            >
                <h1 class="text-lg font-semibold">
                    {{
                        isEdit
                            ? t('legalRegister.requirement.form.title_edit')
                            : t('legalRegister.requirement.form.title_add')
                    }}
                </h1>

                <div v-if="!isEdit">
                    <label class="text-sm font-medium">{{ t('legalRegister.instruments.entity_name') }} *</label>
                    <SearcheableApiSelect2
                        v-model="selectedInstrument"
                        :results="instrumentResults"
                        :display="(i: LegalInstrument) => `${i.citation} — ${i.title}`"
                        :changeQuery="onInstrumentQuery"
                        :placeholder="t('legalRegister.requirement.form.instrument_placeholder')"
                        class="mt-1"
                    />
                    <p v-if="showValidation && instrumentError" class="text-xs text-red-600 mt-1">
                        {{ t(instrumentError) }}
                    </p>
                </div>

                <div>
                    <label class="text-sm font-medium">{{ t('legalRegister.requirement.form.section') }} *</label>
                    <input v-model="form.section" class="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
                </div>
                <div>
                    <label class="text-sm font-medium">{{ t('legalRegister.requirement.form.summary') }} *</label>
                    <textarea v-model="form.summary" rows="4" class="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
                    <p class="text-xs text-neutral-500 mt-1">{{ t('legalRegister.requirement.form.summary_hint') }}</p>
                </div>
                <div>
                    <label class="text-sm font-medium">{{ t('legalRegister.requirement.form.topic') }} *</label>
                    <Select2
                        v-model="selectedTopic"
                        :values="topics"
                        :display="(o: LegalTopic) => o.name"
                        :placeholder="t('legalRegister.filters.any')"
                        class="mt-1"
                    />
                </div>
                <div>
                    <label class="text-sm font-medium">{{ t('legalRegister.filters.applicability') }} *</label>
                    <Select2
                        v-model="selectedApplicability"
                        :values="applicabilityOptions"
                        :display="(o: Option) => o.label"
                        :placeholder="t('legalRegister.filters.any')"
                        class="mt-1"
                    />
                </div>
                <div v-if="needsRationale">
                    <label class="text-sm font-medium">{{ t('legalRegister.requirement.form.rationale') }} *</label>
                    <textarea
                        v-model="form.applicabilityRationale"
                        rows="2"
                        class="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                    />
                </div>

                <div class="flex items-center gap-2">
                    <input id="allSites" v-model="form.allSites" type="checkbox" class="rounded border" />
                    <label for="allSites" class="text-sm">{{ t('legalRegister.requirement.form.all_sites') }}</label>
                </div>

                <div v-if="showTeamSelect" class="space-y-2">
                    <label class="text-sm font-medium">{{ t('legalRegister.requirement.form.team') }} *</label>
                    <Select2
                        v-model="selectedTeam"
                        :values="teams"
                        :display="(team: OrganizationUnit) => team.name"
                        :placeholder="t('legalRegister.filters.any')"
                        class="mt-1"
                    />
                </div>

                <div class="space-y-2">
                    <label class="text-sm font-medium">{{ t('legalRegister.requirement.form.owner') }} *</label>
                    <SearcheableApiSelect2
                        v-model="selectedOwner"
                        :results="ownerResults"
                        :display="(u: UserRow) => u.name"
                        :changeQuery="onOwnerQuery"
                        :placeholder="t('legalRegister.requirement.form.owner_placeholder')"
                        class="mt-1"
                    />
                </div>

                <footer class="flex justify-end gap-2">
                    <AppButton buttonStyle="secondary" type="button" href="/plan/legal-register">
                        {{ t('common.cancel') }}
                    </AppButton>
                    <AppButton buttonStyle="primary" type="submit" :disabled="saving">
                        {{ t('common.save') }}
                    </AppButton>
                </footer>
            </form>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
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
    createRequirement,
    getInstrument,
    getLegalRequirementTeams,
    getRequirement,
    LEGAL_ERROR_I18N_PREFIX,
    listInstruments,
    listTopics,
    updateRequirement,
    type LegalApplicability,
    type LegalInstrument,
    type LegalTopic,
} from './endpoints'
import {
    requirementFormIsValid,
    validateRequirementInstrument,
    type RequirementFormValues,
} from './requirement-form-rules'

type Option = { id: string; label: string }
type UserRow = { id: string; name: string }

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const isEdit = computed(() => Boolean(route.params.id && route.path.endsWith('/edit')))
const requirementId = computed(() => route.params.id as string | undefined)
const showValidation = ref(false)
const saving = ref(false)

const topics = ref<LegalTopic[]>([])
const teams = ref<OrganizationUnit[]>([])
const instrumentResults = ref<LegalInstrument[]>([])
const ownerResults = ref<UserRow[]>([])
const selectedInstrument = ref<LegalInstrument | null>(null)
const selectedTopic = ref<LegalTopic | null>(null)
const selectedApplicability = ref<Option | null>(null)
const selectedTeam = ref<OrganizationUnit | null>(null)
const selectedOwner = ref<UserRow | null>(null)

const form = ref({
    section: '',
    summary: '',
    applicabilityRationale: '',
    allSites: true,
    instrumentId: '',
})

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

const instrumentError = computed(() => {
    const msg = validateRequirementInstrument(selectedInstrument.value?.id || form.value.instrumentId)
    return msg === true ? '' : msg
})

const crumbs = computed(() => [
    { name: t('nav.legalRegister'), path: '/plan/legal-register', icon: 'fa-solid fa-gavel' },
    {
        name: isEdit.value
            ? t('legalRegister.requirement.form.title_edit')
            : t('legalRegister.requirement.form.title_add'),
        path: route.path,
        icon: 'fa-solid fa-pen',
    },
])

const buildValues = (): RequirementFormValues => ({
    instrumentId: selectedInstrument.value?.id || form.value.instrumentId,
    section: form.value.section,
    summary: form.value.summary,
    topicId: selectedTopic.value?.id || '',
    applicability: (selectedApplicability.value?.id as LegalApplicability) || '',
    applicabilityRationale: form.value.applicabilityRationale,
    allSites: form.value.allSites,
    ownerId: selectedOwner.value?.id || '',
    teamId: selectedTeam.value?.id ?? teams.value[0]?.id ?? null,
})

const onInstrumentQuery = async (query: string) => {
    if (!query.trim()) return
    const page = await listInstruments(authStore, { search: query.trim(), perPage: 15 })
    instrumentResults.value = page.data
}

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

const submit = async () => {
    showValidation.value = true
    if (!requirementFormIsValid(buildValues(), { requireInstrument: !isEdit.value })) {
        toast.showToast(t('common.error'), t('legalRegister.requirement.form.validation_failed'), 'error')
        return
    }
    saving.value = true
    try {
        const payload = {
            instrumentId: buildValues().instrumentId!,
            section: form.value.section.trim(),
            summary: form.value.summary.trim(),
            topicId: selectedTopic.value!.id,
            applicability: selectedApplicability.value!.id as LegalApplicability,
            applicabilityRationale: needsRationale.value
                ? form.value.applicabilityRationale.trim()
                : undefined,
            allSites: form.value.allSites,
            ownerId: selectedOwner.value!.id,
            teamId: Number(selectedTeam.value?.id ?? teams.value[0]?.id),
        }
        if (isEdit.value && requirementId.value) {
            const { instrumentId: _i, ...updateBody } = payload
            await updateRequirement(requirementId.value, updateBody, authStore)
            router.push(`/plan/legal-register/requirements/${requirementId.value}`)
        } else {
            const res = await createRequirement(payload, authStore)
            router.push(`/plan/legal-register/requirements/${res.id}`)
        }
        toast.showToast(t('common.success'), t('legalRegister.requirement.form.saved'), 'success')
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                t('legalRegister.requirement.form.save_failed'),
            'error',
        )
    } finally {
        saving.value = false
    }
}

onMounted(async () => {
    topics.value = await listTopics(authStore)
    teams.value = await getLegalRequirementTeams(authStore)
    if (teams.value.length === 1) selectedTeam.value = teams.value[0]
    const qInstrument = route.query.instrumentId as string | undefined
    if (qInstrument) {
        selectedInstrument.value = await getInstrument(qInstrument, authStore)
        form.value.instrumentId = qInstrument
    }
    if (isEdit.value && requirementId.value) {
        const row = await getRequirement(requirementId.value, authStore)
        form.value.section = row.section
        form.value.summary = row.summary
        form.value.applicabilityRationale = row.applicabilityRationale || ''
        form.value.allSites = row.allSites
        form.value.instrumentId = row.instrumentId
        selectedTopic.value = row.topic || topics.value.find((t) => t.id === row.topicId) || null
        selectedApplicability.value = {
            id: row.applicability,
            label: t(`legalRegister.applicability.${row.applicability}`),
        }
        selectedTeam.value = teams.value.find((tm) => tm.id === row.teamId) || null
        if (row.owner) {
            selectedOwner.value = {
                id: row.ownerId,
                name:
                    `${row.owner.fname || ''} ${row.owner.lname || ''}`.trim() ||
                    (row.owner as { email?: string }).email ||
                    row.ownerId,
            }
        }
    }
})
</script>