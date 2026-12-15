<template>
    <div class="space-y-3" test-id="risk-assessment-participants">
        <div class="flex items-center justify-between gap-2">
            <div>
                <h3 class="text-sm font-semibold text-neutral-800">
                    {{ t('risks.assessment_form.participants_title') }}
                </h3>
                <p class="text-xs text-neutral-500">
                    {{ t('risks.assessment_form.participants_hint') }}
                </p>
            </div>
            <AppButton
                type="button"
                buttonStyle="secondary"
                test-id="add-participant-button"
                @click="addRow"
            >
                <i class="fa-solid fa-plus me-2"></i>{{ t('risks.assessment_form.participants_add') }}
            </AppButton>
        </div>

        <div
            v-for="(row, index) in rows"
            :key="row.key"
            class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end border border-neutral-100 rounded-md p-3"
            :test-id="`participant-row-${index}`"
        >
            <div class="md:col-span-7 space-y-1">
                <label class="text-xs text-neutral-600">{{
                    t('risks.assessment_form.participants_user')
                }}</label>
                <Select2
                    v-model="row.user"
                    :values="users"
                    :display="displayUser"
                    :placeholder="t('risks.assessment_form.participants_user_placeholder')"
                    :test-id="`participant-user-${index}`"
                />
            </div>
            <div class="md:col-span-4 flex items-center gap-2 pb-1">
                <input
                    :id="`non-managerial-${row.key}`"
                    type="checkbox"
                    v-model="row.nonManagerial"
                    class="rounded border-neutral-300"
                    :test-id="`participant-non-managerial-${index}`"
                />
                <label :for="`non-managerial-${row.key}`" class="text-sm text-neutral-700">
                    {{ t('risks.assessment_form.participants_non_managerial') }}
                </label>
            </div>
            <div class="md:col-span-1 flex justify-end">
                <button
                    type="button"
                    class="p-2 text-neutral-500 hover:text-red-600"
                    :test-id="`remove-participant-${index}`"
                    @click="removeRow(row.key)"
                >
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import Select2 from '../Select2.vue'
import type { RiskAssessmentParticipantRow, User } from '@/util/interfaces'
import { apiGet } from '@/util/api'
import { useAuthStore } from '@/stores/auth'

type ParticipantUser = Pick<User, 'id' | 'fname' | 'lname' | 'email'>

type ParticipantRow = {
    key: number
    user: ParticipantUser | null
    nonManagerial: boolean
}

const props = defineProps<{
    modelValue?: RiskAssessmentParticipantRow[]
}>()

const emit = defineEmits<{
    'update:modelValue': [value: RiskAssessmentParticipantRow[]]
}>()

const { t } = useI18n()
const authStore = useAuthStore()

const users = ref<User[]>([])
const rows = ref<ParticipantRow[]>([])
let keyCounter = 1

const displayUser = (user?: User | null) =>
    user ? `${user.fname} ${user.lname}`.trim() : ''

const syncEmit = () => {
    emit(
        'update:modelValue',
        rows.value
            .filter((r) => r.user?.id)
            .map((r) => ({
                userId: r.user!.id,
                nonManagerial: r.nonManagerial
            }))
    )
}

const addRow = () => {
    rows.value.push({ key: keyCounter++, user: null, nonManagerial: true })
}

const removeRow = (key: number) => {
    rows.value = rows.value.filter((r) => r.key !== key)
    syncEmit()
}

watch(rows, () => syncEmit(), { deep: true })

watch(
    () => props.modelValue,
    (incoming) => {
        if (!incoming?.length) {
            if (!rows.value.length) addRow()
            return
        }
        rows.value = incoming.map((p) => ({
            key: keyCounter++,
            user:
                p.user ??
                users.value.find((u) => u.id === p.userId) ??
                ({ id: p.userId, fname: '', lname: '', email: '' } satisfies ParticipantUser),
            nonManagerial: p.nonManagerial
        }))
    },
    { immediate: true }
)

onMounted(async () => {
    try {
        const response = (await apiGet('/users', authStore)) as User[] | { data?: User[] }
        users.value = Array.isArray(response) ? response : response.data ?? []
    } catch {
        users.value = []
    }
    if (!rows.value.length) addRow()
})
</script>