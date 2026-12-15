<template>
    <Can subject="immediate_actions" :actions="['create']">
        <form
            v-if="canEdit"
            class="bg-white border border-neutral-200 rounded-lg p-4 mb-4 flex flex-col gap-3"
            test-id="immediate-action-form"
            @submit.prevent="submitCreate"
        >
            <div>
                <label class="block text-sm text-neutral-600 mb-1" for="ia-description">
                    {{ t('immediateActions.descriptionLabel') }}
                    <span class="text-red-700">*</span>
                </label>
                <AppInput
                    id="ia-description"
                    v-model="description"
                    name="description"
                    hide-icon
                    test-id="immediate-action-description"
                />
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                    <label class="block text-sm text-neutral-600 mb-1">
                        {{ t('immediateActions.assigneeLabel') }}
                        <span class="text-red-700">*</span>
                    </label>
                    <Select2
                        v-model="assignee"
                        :values="people"
                        :display="displayUser"
                        :placeholder="t('immediateActions.assigneeLabel')"
                        test-id="immediate-action-assignee"
                    />
                </div>
                <div>
                    <label class="block text-sm text-neutral-600 mb-1">
                        {{ t('immediateActions.verifierLabel') }}
                        <span class="text-red-700">*</span>
                    </label>
                    <Select2
                        v-model="verifier"
                        :values="verifierChoices"
                        :display="displayUser"
                        :placeholder="t('immediateActions.verifierLabel')"
                        test-id="immediate-action-verifier"
                    />
                </div>
                <div>
                    <label class="block text-sm text-neutral-600 mb-1" for="ia-due-date">
                        {{ t('immediateActions.dueDateLabel') }}
                    </label>
                    <AppInput
                        id="ia-due-date"
                        v-model="dueDate"
                        name="dueDate"
                        type="date"
                        hide-icon
                        test-id="immediate-action-due-date"
                    />
                </div>
                <div>
                    <label class="block text-sm text-neutral-600 mb-1">
                        {{ t('immediateActions.priorityLabel') }}
                    </label>
                    <Select2
                        v-model="priority"
                        :values="priorityOptions"
                        :display="(p: { label: string }) => p.label"
                        :placeholder="t('immediateActions.priorityLabel')"
                        test-id="immediate-action-priority"
                    />
                </div>
                <div>
                    <label class="block text-sm text-neutral-600 mb-1">
                        {{ t('immediateActions.hierarchyLabel') }}
                    </label>
                    <Select2
                        v-model="hierarchyLevel"
                        :values="hierarchyOptions"
                        :display="(h: { label: string }) => h.label"
                        :placeholder="t('immediateActions.hierarchyLabel')"
                        test-id="immediate-action-hierarchy"
                    />
                </div>
            </div>
            <div v-if="showJustification" test-id="immediate-action-justification-field">
                <label class="block text-sm text-neutral-600 mb-1" for="ia-justification">
                    {{ t('immediateActions.justificationLabel') }}
                </label>
                <AppInput
                    id="ia-justification"
                    v-model="hierarchyJustification"
                    name="hierarchyJustification"
                    hide-icon
                    test-id="immediate-action-justification"
                />
            </div>
            <AppButton type="submit" buttonStyle="primary" :loading="saving" test-id="immediate-action-add">
                {{ t('immediateActions.addButton') }}
            </AppButton>
        </form>
    </Can>

    <Table
        :cols="columns"
        :column-labels="columnLabels"
        :rows="rows"
        :entities="actions"
        :page="1"
        :total="actions.length"
        :per-page="Math.max(actions.length, 1)"
        :total-pages="1"
        :entity-name="t('immediateActions.listTitle')"
        :loading="loading"
        subject="immediate_actions"
        :skip-padding="true"
        min-width="960px"
        :hide-edit="() => true"
        :hide-delete="() => true"
        :view-path="(row: { id: string }) => `/tasks/immediate-actions/${row.id}`"
        :on-next-page="noop"
        :on-previous-page="noop"
        :set-page="noop"
        :on-success="loadActions"
        test-id="immediate-actions-table"
    />
</template>

<script setup lang="ts">
import { computed, h, markRaw, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import AppInput from '../AppInput.vue'
import Can from '../Can.vue'
import Select2 from '../Select2.vue'
import Table from '../Table.vue'
import { createAction, listActions, IMMEDIATE_ACTION_ERROR_I18N_PREFIX } from './endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { apiPost } from '@/util/api'
import { formatApiErrorMessage, formatDateToDay } from '@/util/util'
import { ImmediateActionStatus, type User } from '@/util/interfaces'

const props = defineProps<{
    parentType: string
    parentId: string
    parentPermissionSubject: string
    organizationUnitId?: number
    canEdit?: boolean
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const loading = ref(true)
const saving = ref(false)
const description = ref('')
const dueDate = ref('')
const assignee = ref<User | null>(null)
const verifier = ref<User | null>(null)
const people = ref<User[]>([])
const actions = ref<any[]>([])
const priority = ref({ id: 'medium', label: '' })
const hierarchyLevel = ref<{ id: string; label: string } | null>(null)
const hierarchyJustification = ref('')

const priorityOptions = computed(() =>
    ['low', 'medium', 'high'].map((id) => ({
        id,
        label: t(`immediateActions.priority.${id}`)
    }))
)

const hierarchyOptions = computed(() =>
    ['elimination', 'substitution', 'engineering', 'administrative', 'ppe'].map((id) => ({
        id,
        label: t(`immediateActions.hierarchy.${id}`)
    }))
)

const showJustification = computed(() => {
    const level = hierarchyLevel.value?.id
    return level === 'administrative' || level === 'ppe'
})

const verifierChoices = computed(() =>
    people.value.filter((p) => p.id !== assignee.value?.id)
)

watch(assignee, () => {
    if (verifier.value?.id && verifier.value.id === assignee.value?.id) {
        verifier.value = null
    }
})

const columns = ['description', 'assignee', 'priority', 'dueDate', 'status']
const noop = () => {}

const columnLabels = computed(() => ({
    description: t('immediateActions.tableDescription'),
    assignee: t('immediateActions.tableAssignee'),
    priority: t('immediateActions.tablePriority'),
    dueDate: t('immediateActions.tableDueDate'),
    status: t('immediateActions.tableStatus')
}))

const displayUser = (user?: User | null) =>
    user ? `${user.fname || ''} ${user.lname || ''}`.trim() || user.email || '' : ''

const statusLabel = (status?: string) => {
    const key = `immediateActions.status.${status || 'open'}`
    const label = t(key)
    return label === key ? status || '' : label
}

const statusPill = (status?: string) =>
    markRaw({
        setup() {
            return () =>
                h(
                    'span',
                    { class: 'inline-flex px-2 py-0.5 text-xs font-medium rounded-full' },
                    statusLabel(status)
                )
        }
    })

const rows = computed(() =>
    actions.value.map((action) => ({
        id: action.id,
        description: action.description,
        assignee: displayUser(action.assignedTo),
        priority: action.priority
            ? t(`immediateActions.priority.${action.priority}`)
            : '',
        dueDate: action.dueDate ? formatDateToDay(Number(action.dueDate)) : '',
        status: statusPill(action.status)
    }))
)

const loadPeople = async () => {
    const users = await apiPost<User[]>(
        '/permissions/users/access',
        {
            subject: 'immediate_actions',
            combination: [{ subject: props.parentPermissionSubject }]
        },
        authStore
    )
    people.value = users || []
    if (!assignee.value && people.value.length === 1) assignee.value = people.value[0]
}

const loadActions = async () => {
    loading.value = true
    try {
        const response = await listActions(authStore, {
            parentType: props.parentType,
            parentId: props.parentId
        })
        actions.value = (response as any[]) || []
    } catch (error: any) {
        actions.value = []
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, IMMEDIATE_ACTION_ERROR_I18N_PREFIX) ||
                t('immediateActions.loadError'),
            'error'
        )
    } finally {
        loading.value = false
    }
}

const dueDateMillis = (value: string) => {
    const [year, month, day] = value.split('-').map(Number)
    if (!year || !month || !day) return undefined
    return Date.UTC(year, month - 1, day)
}

const submitCreate = async () => {
    const text = description.value.trim()
    if (!text || !assignee.value?.id || !verifier.value?.id) return
    saving.value = true
    try {
        await createAction(authStore, {
            parentType: props.parentType,
            parentId: props.parentId,
            description: text,
            assigneeUserId: assignee.value.id,
            verifierUserId: verifier.value.id,
            ...(dueDate.value ? { dueDate: dueDateMillis(dueDate.value) } : {}),
            priority: priority.value?.id || 'medium',
            ...(hierarchyLevel.value?.id
                ? {
                      hierarchyLevel: hierarchyLevel.value.id,
                      ...(hierarchyJustification.value.trim()
                          ? { hierarchyJustification: hierarchyJustification.value.trim() }
                          : {})
                  }
                : {})
        })
        description.value = ''
        dueDate.value = ''
        hierarchyJustification.value = ''
        await loadActions()
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, IMMEDIATE_ACTION_ERROR_I18N_PREFIX) ||
                t('immediateActions.saveError'),
            'error'
        )
    } finally {
        saving.value = false
    }
}

onMounted(async () => {
    priority.value = priorityOptions.value.find((p) => p.id === 'medium') || priorityOptions.value[1]
    await Promise.all([loadPeople(), loadActions()])
})
</script>