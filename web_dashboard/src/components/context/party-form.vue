<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="p-4 sm:p-6 lg:p-8">
            <div class="max-w-3xl mx-auto bg-white rounded-lg shadow-sm">
                <div class="p-6 border-b">
                    <h2 class="text-lg">
                        {{
                            isEditMode
                                ? t('context.party_form.title_edit')
                                : t('context.party_form.title_add')
                        }}
                    </h2>
                </div>

                <Form
                    v-if="!loading"
                    @submit="handleSubmit"
                    :initial-values="formData"
                    class="p-6 space-y-6"
                >
                    <div class="space-y-2" v-if="showTeamSelect">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.party_form.team') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <SearcheableSelect
                            v-model="selectedTeam"
                            :values="teams"
                            :display="(team?: OrganizationUnit) => team?.name || ''"
                            :placeholder="t('context.party_form.team_placeholder')"
                            test-id="party-team-select"
                        />
                    </div>

                    <AppInputForm
                        name="name"
                        :label="t('context.party_form.name')"
                        :placeholder="t('context.party_form.name')"
                        :rules="(v: string) => (!v?.trim() ? t('context.party_form.name_required') : true)"
                        required
                        test-id="party-name-input"
                    />

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.party_form.party_type') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <Select2
                            v-model="selectedPartyType"
                            :values="partyTypeOptions"
                            :display="(o?: EnumOption) => o?.label || ''"
                            :placeholder="t('context.party_form.party_type_placeholder')"
                            test-id="party-type-select"
                        />
                    </div>

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.party_form.category') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <Select2
                            v-model="selectedCategory"
                            :values="categoryOptions"
                            :display="(o?: EnumOption) => o?.label || ''"
                            :placeholder="t('context.party_form.category_placeholder')"
                            test-id="party-category-select"
                        />
                    </div>

                    <AppTextareaForm
                        name="needsExpectations"
                        :label="t('context.party_form.needs_expectations')"
                        :placeholder="t('context.party_form.needs_expectations')"
                        :rules="
                            (v: string) =>
                                !v?.trim() ? t('context.party_form.needs_expectations_required') : true
                        "
                        required
                        test-id="party-needs-textarea"
                    />

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.party_form.legal_requirement') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <Select2
                            v-model="selectedLegalRequirement"
                            :values="legalRequirementOptions"
                            :display="(o?: EnumOption) => o?.label || ''"
                            :placeholder="t('context.party_form.legal_requirement_placeholder')"
                            test-id="party-legal-requirement-select"
                        />
                    </div>

                    <AppTextareaForm
                        name="howAddressed"
                        :label="t('context.party_form.how_addressed')"
                        :placeholder="t('context.party_form.how_addressed')"
                        test-id="party-how-addressed-textarea"
                    />

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.party_form.owner') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <SearcheableSelect
                            v-model="selectedOwner"
                            :values="users"
                            :display="displayUser"
                            :placeholder="t('context.party_form.owner_placeholder')"
                            test-id="party-owner-select"
                        />
                    </div>

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.party_form.review_date') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <input
                            v-model="reviewDateInput"
                            type="date"
                            class="block w-full rounded-md border-neutral-300 text-sm shadow-sm"
                            test-id="party-review-date"
                        />
                    </div>

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.party_form.status') }}
                        </label>
                        <Select2
                            v-model="selectedStatus"
                            :values="statusOptions"
                            :display="(o?: EnumOption) => o?.label || ''"
                            :placeholder="t('context.party_form.status')"
                            test-id="party-status-select"
                        />
                    </div>

                    <div class="flex justify-end gap-3 border-t pt-6">
                        <AppButton buttonStyle="secondary" type="button" @click="cancel" test-id="party-cancel">
                            {{ t('common.cancel') }}
                        </AppButton>
                        <AppButton
                            buttonStyle="primary"
                            type="submit"
                            :loading="saving"
                            test-id="party-save-button"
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
import type { OrganizationUnit, User } from '@/util/interfaces'
import { getOrgUnits } from '@/components/common/endpoints'
import { resolveSelectedTeam, showTeamPicker } from '@/util/teams-feature'
import {
    ContextRegisterStatus,
    createInterestedParty,
    getInterestedParty,
    INTERESTED_PARTIES_ERROR_I18N_PREFIX,
    InterestedPartyCategory,
    InterestedPartyType,
    LegalRequirementStatus,
    updateInterestedParty,
} from './endpoints'

type EnumOption = { id: string; label: string }

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const partyId = route.params.id as string | undefined
const isEditMode = !!partyId
const loading = ref(isEditMode)
const saving = ref(false)
const teams = ref<OrganizationUnit[]>([])
const selectedTeam = ref<OrganizationUnit | null>(null)
const users = ref<User[]>([])
const selectedOwner = ref<User | null>(null)
const reviewDateInput = ref('')

const selectedPartyType = ref<EnumOption | null>(null)
const selectedCategory = ref<EnumOption | null>(null)
const selectedLegalRequirement = ref<EnumOption | null>(null)
const selectedStatus = ref<EnumOption | null>(null)

const formData = ref({ name: '', needsExpectations: '', howAddressed: '' })

const showTeamSelect = computed(() => showTeamPicker(teams.value.length))

const partyTypeOptions = computed((): EnumOption[] => {
    void locale.value
    return Object.values(InterestedPartyType).map((id) => ({
        id,
        label: t(`context.parties.party_types.${id}`),
    }))
})

const categoryOptions = computed((): EnumOption[] => {
    void locale.value
    return Object.values(InterestedPartyCategory).map((id) => ({
        id,
        label: t(`context.parties.categories.${id}`),
    }))
})

const legalRequirementOptions = computed((): EnumOption[] => {
    void locale.value
    return Object.values(LegalRequirementStatus).map((id) => ({
        id,
        label: t(`context.party_form.legal_requirements.${id}`),
    }))
})

const statusOptions = computed((): EnumOption[] => {
    void locale.value
    return Object.values(ContextRegisterStatus).map((id) => ({
        id,
        label: t(`context.issues.statuses.${id}`),
    }))
})

const crumbs = computed(() => [
    {
        name: t('context.parties.breadcrumb'),
        path: '/context-of-organization/interested-parties',
        icon: 'fa-solid fa-people-group',
    },
    {
        name: isEditMode ? t('context.party_form.breadcrumb_edit') : t('context.party_form.breadcrumb_add'),
        path: '',
        icon: '',
    },
])

const displayUser = (user?: User | null) =>
    user ? `${user.fname} ${user.lname} (${user.email})` : ''

const cancel = () => {
    router.push(
        isEditMode && partyId
            ? `/context-of-organization/interested-parties/${partyId}`
            : '/context-of-organization/interested-parties'
    )
}

const handleSubmit = async (values: Record<string, string>) => {
    const team = resolveSelectedTeam(teams.value, selectedTeam.value)
    if (!team) {
        toast.showToast(t('common.error'), t('context.party_form.team_required'), 'error')
        return
    }
    if (!selectedPartyType.value?.id) {
        toast.showToast(t('common.error'), t('context.party_form.party_type_required'), 'error')
        return
    }
    if (!selectedCategory.value?.id) {
        toast.showToast(t('common.error'), t('context.party_form.category_required'), 'error')
        return
    }
    if (!selectedLegalRequirement.value?.id) {
        toast.showToast(t('common.error'), t('context.party_form.legal_requirement_required'), 'error')
        return
    }
    if (!selectedOwner.value?.id) {
        toast.showToast(t('common.error'), t('context.party_form.owner_required'), 'error')
        return
    }
    if (!reviewDateInput.value) {
        toast.showToast(t('common.error'), t('context.party_form.review_date_required'), 'error')
        return
    }

    const reviewDate = DateTime.fromISO(reviewDateInput.value, { zone: 'utc' }).startOf('day').toMillis()
    const payload = {
        teamId: Number(team.id),
        name: values.name.trim(),
        partyType: selectedPartyType.value.id as InterestedPartyType,
        category: selectedCategory.value.id as InterestedPartyCategory,
        needsExpectations: values.needsExpectations,
        legalRequirement: selectedLegalRequirement.value.id as LegalRequirementStatus,
        howAddressed: values.howAddressed?.trim() || null,
        ownerId: selectedOwner.value.id,
        reviewDate,
        status: (selectedStatus.value?.id as ContextRegisterStatus) ?? ContextRegisterStatus.ACTIVE,
    }

    saving.value = true
    try {
        if (isEditMode && partyId) {
            await updateInterestedParty(partyId, payload, authStore)
        } else {
            await createInterestedParty(payload, authStore)
        }
        toast.showToast(t('common.success'), t('context.party_form.toast_saved'), 'success')
        router.push('/context-of-organization/interested-parties')
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, INTERESTED_PARTIES_ERROR_I18N_PREFIX) ||
                t('context.party_form.toast_save_failed'),
            'error'
        )
    } finally {
        saving.value = false
    }
}

onMounted(async () => {
    users.value = (await apiGet<User[]>('/users', authStore)) || []
    teams.value = (await getOrgUnits('interested_parties', authStore)) || []
    selectedTeam.value = resolveSelectedTeam(teams.value, null)
    selectedStatus.value =
        statusOptions.value.find((s) => s.id === ContextRegisterStatus.ACTIVE) || statusOptions.value[0]

    if (isEditMode && partyId) {
        try {
            const party = await getInterestedParty(partyId, authStore)
            selectedTeam.value =
                teams.value.find((team) => Number(team.id) === party.teamId) || selectedTeam.value
            selectedOwner.value = users.value.find((u) => u.id === party.ownerId) || null
            selectedPartyType.value =
                partyTypeOptions.value.find((o) => o.id === party.partyType) || null
            selectedCategory.value =
                categoryOptions.value.find((o) => o.id === party.category) || null
            selectedLegalRequirement.value =
                legalRequirementOptions.value.find((o) => o.id === party.legalRequirement) || null
            selectedStatus.value =
                statusOptions.value.find((s) => s.id === party.status) || selectedStatus.value
            reviewDateInput.value =
                DateTime.fromMillis(party.reviewDate, { zone: 'utc' }).toISODate() || ''
            formData.value = {
                name: party.name,
                needsExpectations: party.needsExpectations,
                howAddressed: party.howAddressed || '',
            }
        } catch (error: unknown) {
            const err = error as { response?: { data?: unknown } }
            toast.showToast(
                t('common.error'),
                formatApiErrorMessage(err.response?.data, t, INTERESTED_PARTIES_ERROR_I18N_PREFIX) ||
                    t('context.party_form.toast_load_failed'),
                'error'
            )
            router.push('/context-of-organization/interested-parties')
        } finally {
            loading.value = false
        }
    } else {
        loading.value = false
    }
})
</script>