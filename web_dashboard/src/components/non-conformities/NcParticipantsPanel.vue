<template>
    <div
        class="bg-white border border-neutral-200 rounded-lg p-6 mt-4"
        test-id="nc-participants-panel"
    >
        <h4 class="text-base text-neutral-900 mb-2">{{ t('nc.participants.title') }}</h4>
        <p class="text-sm text-neutral-600 mb-4">{{ t('nc.participants.subtitle') }}</p>

        <div class="space-y-3" test-id="nc-participants-rows">
            <div
                v-for="(row, idx) in rows"
                :key="row._key"
                class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end border border-neutral-100 rounded-md p-3"
                :test-id="`nc-participant-row-${idx}`"
            >
                <div class="md:col-span-3">
                    <label class="block text-xs text-neutral-600 mb-1">{{
                        t('nc.participants.role')
                    }}</label>
                    <Select2
                        v-model="row.roleOption"
                        :values="roleOptions"
                        :display="(r: RoleOption) => r.label"
                        :placeholder="t('nc.participants.role')"
                        :disabled="!canEdit"
                        :test-id="`nc-participant-role-${idx}`"
                    />
                </div>
                <div class="md:col-span-2">
                    <label class="block text-xs text-neutral-600 mb-1">{{
                        t('nc.participants.kind')
                    }}</label>
                    <Select2
                        v-model="row.kindOption"
                        :values="kindOptions"
                        :display="(k: KindOption) => k.label"
                        :placeholder="t('nc.participants.kind')"
                        :disabled="!canEdit"
                        :test-id="`nc-participant-kind-${idx}`"
                    />
                </div>
                <div v-if="row.kindOption?.id === 'user'" class="md:col-span-5">
                    <label class="block text-xs text-neutral-600 mb-1">{{
                        t('nc.participants.user')
                    }}</label>
                    <Select2
                        v-model="row.user"
                        :values="users"
                        :display="displayUser"
                        :disabled="!canEdit"
                        :placeholder="t('nc.participants.userPlaceholder')"
                        :test-id="`nc-participant-user-${idx}`"
                    />
                </div>
                <div v-else class="md:col-span-5">
                    <label class="block text-xs text-neutral-600 mb-1">{{
                        t('nc.participants.externalName')
                    }}</label>
                    <AppInput
                        v-model="row.externalName"
                        :disabled="!canEdit"
                        :hide-icon="true"
                        :test-id="`nc-participant-external-${idx}`"
                    />
                </div>
                <div v-if="canEdit" class="md:col-span-2 flex justify-end">
                    <AppButton
                        button-style="secondary"
                        type="button"
                        :test-id="`nc-participant-remove-${idx}`"
                        @click="removeRow(idx)"
                    >
                        <i class="fa-solid fa-trash"></i>
                    </AppButton>
                </div>
            </div>
        </div>

        <AppButton
            v-if="canEdit"
            button-style="secondary"
            type="button"
            class="mt-3"
            test-id="nc-participant-add-button"
            @click="addRow"
        >
            <i class="fa-solid fa-plus me-2"></i>{{ t('nc.participants.add') }}
        </AppButton>

        <div
            v-if="context === 'investigation' && canEdit"
            class="mt-4"
            test-id="nc-no-worker-reason-field"
        >
            <label class="block text-sm text-neutral-700 mb-2">{{
                t('nc.participants.noWorkerReason')
            }}</label>
            <textarea
                v-model="noWorkerReason"
                rows="2"
                class="w-full border border-neutral-200 rounded-md px-3 py-2 text-sm"
                :placeholder="t('nc.participants.noWorkerReasonPlaceholder')"
                test-id="nc-no-worker-reason-textarea"
            />
            <p class="text-xs text-neutral-500 mt-1">{{
                t('nc.participants.noWorkerReasonHint')
            }}</p>
        </div>
        <p
            v-else-if="context === 'investigation' && noWorkerReason"
            class="mt-4 text-sm text-neutral-700"
            test-id="nc-no-worker-reason-readonly"
        >
            <span class="font-medium">{{ t('nc.participants.noWorkerReason') }}:</span>
            {{ noWorkerReason }}
        </p>

        <div v-if="canEdit" class="flex justify-end mt-4">
            <AppButton
                button-style="primary"
                :loading="saving"
                test-id="nc-participants-save-button"
                @click="save"
            >
                {{ t('nc.participants.save') }}
            </AppButton>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Select2 from '@/components/Select2.vue'
import AppButton from '@/components/AppButton.vue'
import AppInput from '@/components/AppInput.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { apiGet, apiPost } from '@/util/api'
import { formatApiErrorMessage } from '@/util/util'
import type { User } from '@/util/interfaces'
import {
    NON_CONFORMITY_ERROR_I18N_PREFIX,
    replaceInvestigationParticipants,
    replaceRcaParticipants,
    type NcParticipantInput,
    type NcParticipantRow,
} from './endpoints'

type RoleOption = { id: string; label: string }
type KindOption = { id: 'user' | 'external'; label: string }

type EditableRow = {
    _key: string
    roleOption: RoleOption | null
    kindOption: KindOption | null
    user: User | null
    externalName: string
}

const PARTICIPANT_ROLES = [
    'worker',
    'worker_representative',
    'jhsc_member',
    'supervisor',
    'manager',
    'other',
] as const

const WORKER_ROLES = new Set(['worker', 'worker_representative', 'jhsc_member'])

const props = defineProps<{
    parentId: string
    context: 'investigation' | 'rca'
    canEdit: boolean
    participants?: NcParticipantRow[]
    noWorkerParticipationReason?: string | null
    teamId?: number | null
}>()

const emit = defineEmits<{
    saved: [participants: NcParticipantRow[]]
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const rows = ref<EditableRow[]>([])
const noWorkerReason = ref(props.noWorkerParticipationReason || '')
const users = ref<User[]>([])
const saving = ref(false)

const roleOptions = computed<RoleOption[]>(() =>
    PARTICIPANT_ROLES.map((id) => ({
        id,
        label: t(`nc.participants.roles.${id}`),
    }))
)

const kindOptions = computed<KindOption[]>(() => [
    { id: 'user', label: t('nc.participants.kindUser') },
    { id: 'external', label: t('nc.participants.kindExternal') },
])

const displayUser = (u: User | null) =>
    u ? `${u.fname || ''} ${u.lname || ''}`.trim() || u.email || u.id : ''

const mapIncoming = (list: NcParticipantRow[] | undefined) => {
    if (!list?.length) {
        rows.value = []
        return
    }
    rows.value = list.map((p, i) => ({
        _key: p.id || `row-${i}`,
        roleOption: roleOptions.value.find((r) => r.id === p.participantRole) || null,
        kindOption: p.userId
            ? kindOptions.value[0]
            : p.externalName
              ? kindOptions.value[1]
              : kindOptions.value[0],
        user:
            p.userId && p.user
                ? ({
                      id: p.user.id,
                      fname: p.user.fname,
                      lname: p.user.lname,
                  } as User)
                : null,
        externalName: p.externalName || '',
    }))
}

const addRow = () => {
    rows.value.push({
        _key: `new-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        roleOption: roleOptions.value[0],
        kindOption: kindOptions.value[0],
        user: null,
        externalName: '',
    })
}

const removeRow = (idx: number) => {
    rows.value.splice(idx, 1)
}

const loadUsers = async () => {
    try {
        const teamId = props.teamId
        if (teamId != null && teamId > 0) {
            const response = (await apiPost(
                '/permissions/teams/access',
                {
                    teamIds: [teamId],
                    allTeamIds: false,
                    subject: 'non_conformities',
                },
                authStore
            )) as User[]
            users.value = response || []
        } else {
            const response = (await apiGet('/users', authStore)) as { data?: User[] }
            users.value = response?.data || (response as unknown as User[]) || []
        }
    } catch {
        users.value = []
    }
}

const buildPayload = (): NcParticipantInput[] => {
    return rows.value
        .map((row) => {
            const participantRole = row.roleOption?.id
            if (!participantRole) return null
            if (row.kindOption?.id === 'user' && row.user?.id) {
                return { participantRole, userId: row.user.id }
            }
            if (row.kindOption?.id === 'external' && row.externalName?.trim()) {
                return { participantRole, externalName: row.externalName.trim() }
            }
            return null
        })
        .filter(Boolean) as NcParticipantInput[]
}

const save = async () => {
    saving.value = true
    try {
        const participants = buildPayload()
        let saved: NcParticipantRow[]
        if (props.context === 'investigation') {
            saved = await replaceInvestigationParticipants(
                props.parentId,
                {
                    participants,
                    noWorkerParticipationReason: noWorkerReason.value?.trim() || undefined,
                },
                authStore
            )
        } else {
            saved = await replaceRcaParticipants(props.parentId, { participants }, authStore)
        }
        mapIncoming(saved)
        toast.showToast(t('common.success'), t('nc.participants.saveSuccess'), 'success')
        emit('saved', saved)
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, NON_CONFORMITY_ERROR_I18N_PREFIX) ||
                t('nc.participants.saveError'),
            'error'
        )
    } finally {
        saving.value = false
    }
}

watch(
    () => props.participants,
    (val) => mapIncoming(val),
    { deep: true }
)

watch(
    () => props.noWorkerParticipationReason,
    (val) => {
        noWorkerReason.value = val || ''
    }
)

onMounted(async () => {
    await loadUsers()
    mapIncoming(props.participants)
    if (!rows.value.length && props.canEdit) {
        addRow()
    }
})
</script>