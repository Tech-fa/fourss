<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="p-4 sm:p-6 lg:p-8">
            <div class="max-w-3xl mx-auto bg-white rounded-lg shadow-sm">
                <div class="p-6 border-b">
                    <h2 class="text-lg">
                        {{
                            isEditMode
                                ? t('context.issue_form.title_edit')
                                : t('context.issue_form.title_add')
                        }}
                    </h2>
                </div>

                <Form
                    v-if="!loading"
                    @submit="handleSubmit"
                    :initial-values="formData"
                    class="p-6 space-y-6"
                >
                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.issue_form.kind') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <Select2
                            v-model="selectedKind"
                            :values="kindOptions"
                            :display="(o?: KindOption) => o?.label || ''"
                            :placeholder="t('context.issue_form.kind_placeholder')"
                            test-id="issue-kind-select"
                        />
                    </div>

                    <div class="space-y-2" v-if="showTeamSelect">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.issue_form.team') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <SearcheableSelect
                            v-model="selectedTeam"
                            :values="teams"
                            :display="(team?: OrganizationUnit) => team?.name || ''"
                            :placeholder="t('context.issue_form.team_placeholder')"
                            test-id="issue-team-select"
                        />
                    </div>

                    <AppInputForm
                        name="title"
                        :label="t('context.issue_form.title')"
                        :placeholder="t('context.issue_form.title')"
                        :rules="(v: string) => (!v?.trim() ? t('context.issue_form.title_required') : true)"
                        required
                        test-id="issue-title-input"
                    />
                    <AppTextareaForm
                        name="description"
                        :label="t('common.Description')"
                        :placeholder="t('common.Description')"
                        :rules="(v: string) => (!v?.trim() ? t('context.issue_form.description_required') : true)"
                        required
                        test-id="issue-description-textarea"
                    />

                    <div v-if="showIssueTypeField(selectedKindValue)" class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.issue_form.issue_type') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <Select2
                            v-model="selectedIssueType"
                            :values="issueTypeOptions"
                            :display="(o?: EnumOption) => o?.label || ''"
                            :placeholder="t('context.issue_form.issue_type_placeholder')"
                            test-id="issue-type-select"
                        />
                    </div>

                    <div v-if="showClimateRelevantField(selectedKindValue)" class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.issue_form.climate_relevant') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <Select2
                            v-model="selectedClimateRelevant"
                            :values="climateOptions"
                            :display="(o?: ClimateOption) => o?.label || ''"
                            :placeholder="t('context.issue_form.climate_relevant_placeholder')"
                            test-id="issue-climate-relevant-select"
                        />
                    </div>

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.issue_form.category') }}
                        </label>
                        <Select2
                            v-model="selectedCategory"
                            :values="categoryOptions"
                            :display="(o?: EnumOption) => o?.label || ''"
                            :placeholder="t('context.issue_form.category_placeholder')"
                            test-id="issue-category-select"
                        />
                    </div>

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.issue_form.effect') }}
                        </label>
                        <Select2
                            v-model="selectedEffect"
                            :values="effectOptions"
                            :display="(o?: EnumOption) => o?.label || ''"
                            :placeholder="t('context.issue_form.effect_placeholder')"
                            test-id="issue-effect-select"
                        />
                    </div>

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.issue_form.owner') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <SearcheableSelect
                            v-model="selectedOwner"
                            :values="users"
                            :display="displayUser"
                            :placeholder="t('context.issue_form.owner_placeholder')"
                            test-id="issue-owner-select"
                        />
                    </div>

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.issue_form.review_date') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <input
                            v-model="reviewDateInput"
                            type="date"
                            class="block w-full rounded-md border-neutral-300 text-sm shadow-sm"
                            test-id="issue-review-date"
                        />
                    </div>

                    <div class="space-y-2">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('context.issue_form.status') }}
                        </label>
                        <Select2
                            v-model="selectedStatus"
                            :values="statusOptions"
                            :display="(o?: EnumOption) => o?.label || ''"
                            :placeholder="t('context.issue_form.status')"
                            test-id="issue-status-select"
                        />
                    </div>

                    <p v-if="kindValidationError" class="text-xs text-red-600" test-id="issue-kind-validation">
                        {{ kindValidationError }}
                    </p>

                    <div class="flex justify-end gap-3 border-t pt-6">
                        <AppButton buttonStyle="secondary" type="button" @click="cancel" test-id="issue-cancel">
                            {{ t('common.cancel') }}
                        </AppButton>
                        <AppButton
                            buttonStyle="primary"
                            type="submit"
                            :loading="saving"
                            test-id="issue-save-button"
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
import { computed, onMounted, ref, watch } from 'vue'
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
    ContextIssueCategory,
    ContextIssueEffect,
    ContextIssueKind,
    ContextIssueType,
    ContextRegisterStatus,
    createContextIssue,
    getContextIssue,
    ISSUES_ERROR_I18N_PREFIX,
    updateContextIssue,
} from './endpoints'
import {
    showClimateRelevantField,
    showIssueTypeField,
    validateIssueKindFields,
} from './issue-form-rules'

type KindOption = { id: ContextIssueKind; label: string }
type EnumOption = { id: string; label: string }
type ClimateOption = { id: 'yes' | 'no'; label: string; value: boolean }

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const issueId = route.params.id as string | undefined
const isEditMode = !!issueId
const loading = ref(isEditMode)
const saving = ref(false)
const teams = ref<OrganizationUnit[]>([])
const selectedTeam = ref<OrganizationUnit | null>(null)
const users = ref<User[]>([])
const selectedOwner = ref<User | null>(null)
const reviewDateInput = ref('')
const kindValidationError = ref('')

const selectedKind = ref<KindOption | null>(null)
const selectedIssueType = ref<EnumOption | null>(null)
const selectedCategory = ref<EnumOption | null>(null)
const selectedEffect = ref<EnumOption | null>(null)
const selectedStatus = ref<EnumOption | null>(null)
const selectedClimateRelevant = ref<ClimateOption | null>(null)

const formData = ref({ title: '', description: '' })

const selectedKindValue = computed(() => selectedKind.value?.id || ContextIssueKind.ISSUE)
const showTeamSelect = computed(() => showTeamPicker(teams.value.length))

const kindOptions = computed((): KindOption[] => {
    void locale.value
    return [
        { id: ContextIssueKind.ISSUE, label: t(`context.issues.kinds.${ContextIssueKind.ISSUE}`) },
        {
            id: ContextIssueKind.CLIMATE_CHANGE_DETERMINATION,
            label: t(`context.issues.kinds.${ContextIssueKind.CLIMATE_CHANGE_DETERMINATION}`),
        },
    ]
})

const issueTypeOptions = computed((): EnumOption[] => {
    void locale.value
    return Object.values(ContextIssueType).map((id) => ({
        id,
        label: t(`context.issue_form.issue_types.${id}`),
    }))
})

const categoryOptions = computed((): EnumOption[] => {
    void locale.value
    return Object.values(ContextIssueCategory).map((id) => ({
        id,
        label: t(`context.issue_form.categories.${id}`),
    }))
})

const effectOptions = computed((): EnumOption[] => {
    void locale.value
    return Object.values(ContextIssueEffect).map((id) => ({
        id,
        label: t(`context.issue_form.effects.${id}`),
    }))
})

const statusOptions = computed((): EnumOption[] => {
    void locale.value
    return Object.values(ContextRegisterStatus).map((id) => ({
        id,
        label: t(`context.issues.statuses.${id}`),
    }))
})

const climateOptions = computed((): ClimateOption[] => {
    void locale.value
    return [
        { id: 'yes', value: true, label: t('common.yes') },
        { id: 'no', value: false, label: t('common.no') },
    ]
})

const crumbs = computed(() => [
    {
        name: t('context.issues.breadcrumb'),
        path: '/context-of-organization/issues',
        icon: 'fa-solid fa-list',
    },
    {
        name: isEditMode ? t('context.issue_form.breadcrumb_edit') : t('context.issue_form.breadcrumb_add'),
        path: '',
        icon: '',
    },
])

const displayUser = (user?: User | null) =>
    user ? `${user.fname} ${user.lname} (${user.email})` : ''

watch(selectedKind, () => {
    if (!showIssueTypeField(selectedKindValue.value)) {
        selectedIssueType.value = null
    }
    if (!showClimateRelevantField(selectedKindValue.value)) {
        selectedClimateRelevant.value = null
    }
})

const cancel = () => {
    router.push(isEditMode && issueId ? `/context-of-organization/issues/${issueId}` : '/context-of-organization/issues')
}

const handleSubmit = async (values: Record<string, string>) => {
    kindValidationError.value = ''
    const team = resolveSelectedTeam(teams.value, selectedTeam.value)
    if (!team) {
        toast.showToast(t('common.error'), t('context.issue_form.team_required'), 'error')
        return
    }
    if (!selectedOwner.value?.id) {
        toast.showToast(t('common.error'), t('context.issue_form.owner_required'), 'error')
        return
    }
    if (!reviewDateInput.value) {
        toast.showToast(t('common.error'), t('context.issue_form.review_date_required'), 'error')
        return
    }

    const climateRelevant = showClimateRelevantField(selectedKindValue.value)
        ? (selectedClimateRelevant.value?.value ?? null)
        : null
  const kindError = validateIssueKindFields(selectedKindValue.value, {
        issueType: selectedIssueType.value?.id ?? null,
        climateRelevant,
    })
    if (kindError) {
        kindValidationError.value = t(`context.issue_form.${kindError}`)
        return
    }

    const reviewDate = DateTime.fromISO(reviewDateInput.value, { zone: 'utc' }).startOf('day').toMillis()
    const payload = {
        teamId: Number(team.id),
        kind: selectedKindValue.value,
        title: values.title.trim(),
        description: values.description,
        issueType: (selectedIssueType.value?.id as ContextIssueType) ?? null,
        category: (selectedCategory.value?.id as ContextIssueCategory) ?? null,
        effect: (selectedEffect.value?.id as ContextIssueEffect) ?? null,
        climateRelevant,
        ownerId: selectedOwner.value.id,
        reviewDate,
        status: (selectedStatus.value?.id as ContextRegisterStatus) ?? ContextRegisterStatus.ACTIVE,
    }

    saving.value = true
    try {
        if (isEditMode && issueId) {
            await updateContextIssue(issueId, payload, authStore)
        } else {
            await createContextIssue(payload, authStore)
        }
        toast.showToast(t('common.success'), t('context.issue_form.toast_saved'), 'success')
        router.push('/context-of-organization/issues')
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, ISSUES_ERROR_I18N_PREFIX) ||
                t('context.issue_form.toast_save_failed'),
            'error'
        )
    } finally {
        saving.value = false
    }
}

onMounted(async () => {
    const queryKind = route.query.kind as string | undefined
    users.value = (await apiGet<User[]>('/users', authStore)) || []
    teams.value = (await getOrgUnits('issues', authStore)) || []
    selectedTeam.value = resolveSelectedTeam(teams.value, null)
    selectedStatus.value =
        statusOptions.value.find((s) => s.id === ContextRegisterStatus.ACTIVE) || statusOptions.value[0]

    const defaultKind =
        queryKind === ContextIssueKind.CLIMATE_CHANGE_DETERMINATION
            ? ContextIssueKind.CLIMATE_CHANGE_DETERMINATION
            : ContextIssueKind.ISSUE
    selectedKind.value = kindOptions.value.find((k) => k.id === defaultKind) || kindOptions.value[0]

    if (isEditMode && issueId) {
        try {
            const issue = await getContextIssue(issueId, authStore)
            selectedKind.value = kindOptions.value.find((k) => k.id === issue.kind) || kindOptions.value[0]
            selectedTeam.value =
                teams.value.find((team) => Number(team.id) === issue.teamId) || selectedTeam.value
            selectedOwner.value = users.value.find((u) => u.id === issue.ownerId) || null
            if (issue.issueType) {
                selectedIssueType.value =
                    issueTypeOptions.value.find((o) => o.id === issue.issueType) || null
            }
            if (issue.climateRelevant != null) {
                selectedClimateRelevant.value =
                    climateOptions.value.find((o) => o.value === issue.climateRelevant) || null
            }
            if (issue.category) {
                selectedCategory.value =
                    categoryOptions.value.find((o) => o.id === issue.category) || null
            }
            if (issue.effect) {
                selectedEffect.value = effectOptions.value.find((o) => o.id === issue.effect) || null
            }
            selectedStatus.value =
                statusOptions.value.find((s) => s.id === issue.status) || selectedStatus.value
            reviewDateInput.value =
                DateTime.fromMillis(issue.reviewDate, { zone: 'utc' }).toISODate() || ''
            formData.value = { title: issue.title, description: issue.description }
        } catch (error: unknown) {
            const err = error as { response?: { data?: unknown } }
            toast.showToast(
                t('common.error'),
                formatApiErrorMessage(err.response?.data, t, ISSUES_ERROR_I18N_PREFIX) ||
                    t('context.issue_form.toast_load_failed'),
                'error'
            )
            router.push('/context-of-organization/issues')
        } finally {
            loading.value = false
        }
    } else {
        loading.value = false
    }
})
</script>