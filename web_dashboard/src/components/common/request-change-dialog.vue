<template>
    <form
        class="flex flex-col gap-4"
        name="action-change-request-form"
        aria-label="Request action change"
        @submit.prevent="submit"
    >
        <div>
            <label class="block text-sm text-neutral-600 mb-1" for="acr-type">
                {{ t('actionChangeRequest.typeLabel') }}
            </label>
            <Select2
                id="acr-type"
                v-model="typeOption"
                :values="typeOptions"
                :display="(o: { label: string }) => o.label"
                :placeholder="t('actionChangeRequest.typeLabel')"
                test-id="action-change-request-type"
            />
        </div>

        <div v-if="typeOption?.id === 'due_date'">
            <label class="block text-sm text-neutral-600 mb-1" for="acr-due-date">
                {{ t('actionChangeRequest.newDueDateLabel') }}
            </label>
            <AppInput
                id="acr-due-date"
                v-model="dueDate"
                name="proposedDueDate"
                type="date"
                hide-icon
                test-id="action-change-request-due-date"
            />
        </div>

        <div v-else-if="typeOption?.id === 'owner'">
            <label class="block text-sm text-neutral-600 mb-1" for="acr-owner">
                {{ t('actionChangeRequest.newOwnerLabel') }}
            </label>
            <Select2
                id="acr-owner"
                v-model="newOwner"
                :values="people"
                :display="displayUser"
                :placeholder="t('actionChangeRequest.newOwnerLabel')"
                test-id="action-change-request-owner"
            />
        </div>

        <div>
            <label class="block text-sm text-neutral-600 mb-1" for="acr-reason">
                {{ t('actionChangeRequest.reasonLabel') }}
            </label>
            <AppInput
                id="acr-reason"
                v-model="reason"
                name="reason"
                hide-icon
                test-id="action-change-request-reason"
            />
        </div>

        <div class="flex justify-end gap-2">
            <AppButton type="button" buttonStyle="secondary" @click="emit('close')">
                {{ t('common.cancel') }}
            </AppButton>
            <AppButton type="submit" buttonStyle="primary" :loading="loading" test-id="action-change-request-submit">
                {{ t('actionChangeRequest.submit') }}
            </AppButton>
        </div>
    </form>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import AppInput from '../AppInput.vue'
import Select2 from '../Select2.vue'
import { useAuthStore } from '@/stores/auth'
import { apiPost } from '@/util/api'
import type { User } from '@/util/interfaces'
import {
    ACTION_CHANGE_REQUEST_ERROR_I18N_PREFIX,
    createActionChangeRequest
} from './endpoints'
import { formatApiErrorMessage } from '@/util/util'
import { useToast } from '@/stores/notification'

const props = defineProps<{
    actionId: string
    parentPermissionSubject: string
}>()

const emit = defineEmits<{
    (e: 'close'): void
    (e: 'saved'): void
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const loading = ref(false)
const reason = ref('')
const dueDate = ref('')
const newOwner = ref<User | null>(null)
const people = ref<User[]>([])
const typeOption = ref<{ id: 'due_date' | 'owner'; label: string } | null>(null)

const typeOptions = computed(() => [
    { id: 'due_date' as const, label: t('actionChangeRequest.typeDueDate') },
    { id: 'owner' as const, label: t('actionChangeRequest.typeOwner') }
])

const displayUser = (user?: User | null) =>
    user ? `${user.fname || ''} ${user.lname || ''}`.trim() || user.email || '' : ''

const dueDateMillis = (value: string) => {
    const [year, month, day] = value.split('-').map(Number)
    if (!year || !month || !day) return undefined
    return Date.UTC(year, month - 1, day)
}

const loadPeople = async () => {
    people.value = await apiPost<User[]>(
        '/permissions/users/access',
        {
            subject: 'immediate_actions',
            combination: [{ subject: props.parentPermissionSubject }]
        },
        authStore
    )
}

const submit = async () => {
    if (!typeOption.value?.id || reason.value.trim().length < 10) return
    loading.value = true
    try {
        await createActionChangeRequest(
            props.actionId,
            {
                type: typeOption.value.id,
                reason: reason.value.trim(),
                ...(typeOption.value.id === 'due_date' && dueDate.value
                    ? { proposedDueDate: dueDateMillis(dueDate.value) }
                    : {}),
                ...(typeOption.value.id === 'owner' && newOwner.value?.id
                    ? { proposedOwnerId: newOwner.value.id }
                    : {})
            },
            authStore
        )
        emit('saved')
        emit('close')
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(
                error?.response?.data,
                t,
                ACTION_CHANGE_REQUEST_ERROR_I18N_PREFIX
            ) || t('actionChangeRequest.saveError'),
            'error'
        )
    } finally {
        loading.value = false
    }
}

onMounted(() => {
    typeOption.value = typeOptions.value[0]
    loadPeople()
})
</script>