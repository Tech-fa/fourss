<template>
    <form
        name="consultation-record-form"
        aria-label="Consultation record"
        class="flex flex-col gap-4 p-1"
        @submit.prevent="submit"
    >
        <p v-if="errorMessage" class="text-sm text-red-700" role="alert">{{ errorMessage }}</p>

        <div>
            <label class="block text-sm text-neutral-600 mb-1" for="consultation-topic">
                {{ t('consultation.fields.topic') }}
                <span class="text-red-700">*</span>
            </label>
            <AppInput
                id="consultation-topic"
                v-model="form.topic"
                name="topic"
                hide-icon
                test-id="consultation-topic"
            />
        </div>

        <div>
            <label class="block text-sm text-neutral-600 mb-1">
                {{ t('consultation.fields.isoItem') }}
                <span class="text-red-700">*</span>
            </label>
            <Select2
                v-model="isoItemOption"
                :values="isoItemOptions"
                :display="(o: Option) => o.label"
                :placeholder="t('consultation.fields.isoItemPlaceholder')"
                test-id="consultation-iso-item"
            />
        </div>

        <div>
            <label class="block text-sm text-neutral-600 mb-1">
                {{ t('consultation.fields.method') }}
                <span class="text-red-700">*</span>
            </label>
            <Select2
                v-model="methodOption"
                :values="methodOptions"
                :display="(o: Option) => o.label"
                :placeholder="t('consultation.fields.methodPlaceholder')"
                test-id="consultation-method"
            />
        </div>

        <div>
            <label class="block text-sm text-neutral-600 mb-1" for="consultation-held-at">
                {{ t('consultation.fields.heldAt') }}
                <span class="text-red-700">*</span>
            </label>
            <AppInput
                id="consultation-held-at"
                v-model="heldAtDate"
                name="heldAt"
                type="date"
                hide-icon
                test-id="consultation-held-at"
            />
        </div>

        <div>
            <label class="block text-sm text-neutral-600 mb-1" for="consultation-input">
                {{ t('consultation.fields.inputReceived') }}
            </label>
            <textarea
                id="consultation-input"
                v-model="form.inputReceived"
                name="inputReceived"
                rows="3"
                class="w-full border border-neutral-200 rounded-md p-2 text-sm"
                :aria-label="t('consultation.fields.inputReceived')"
            />
        </div>

        <div>
            <label class="block text-sm text-neutral-600 mb-1" for="consultation-response">
                {{ t('consultation.fields.response') }}
            </label>
            <textarea
                id="consultation-response"
                v-model="form.response"
                name="response"
                rows="3"
                class="w-full border border-neutral-200 rounded-md p-2 text-sm"
                :aria-label="t('consultation.fields.response')"
            />
        </div>

        <div>
            <div class="flex items-center justify-between mb-2">
                <h3 class="text-sm font-medium">{{ t('consultation.participants.title') }}</h3>
                <AppButton type="button" buttonStyle="secondary" test-id="consultation-add-participant" @click="addParticipant">
                    {{ t('consultation.participants.add') }}
                </AppButton>
            </div>
            <div
                v-for="(p, index) in form.participants"
                :key="index"
                class="border border-neutral-200 rounded-md p-3 mb-2 flex flex-col gap-2"
            >
                <label class="text-sm text-neutral-600">{{ t('consultation.participants.userOrName') }}</label>
                <SearcheableApiSelect2
                    v-model="p.user"
                    :results="p.userResults"
                    :placeholder="t('consultation.participants.userPlaceholder')"
                    :display="displayUser"
                    :changeQuery="(query: string) => searchUsers(query, p)"
                    test-id="consultation-participant-user"
                />
                <AppInput
                    v-model="p.name"
                    name="participantName"
                    hide-icon
                    :placeholder="t('consultation.participants.namePlaceholder')"
                    test-id="consultation-participant-name"
                />
                <label class="inline-flex items-center gap-2 text-sm">
                    <input v-model="p.nonManagerial" type="checkbox" name="nonManagerial" />
                    {{ t('consultation.participants.nonManagerial') }}
                </label>
                <label class="inline-flex items-center gap-2 text-sm">
                    <input v-model="p.workerRepresentative" type="checkbox" name="workerRepresentative" />
                    {{ t('consultation.participants.workerRepresentative') }}
                </label>
                <AppInput
                    v-model="p.roleNote"
                    name="roleNote"
                    hide-icon
                    :placeholder="t('consultation.participants.roleNotePlaceholder')"
                    test-id="consultation-participant-role-note"
                />
            </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
            <AppButton type="button" buttonStyle="secondary" test-id="consultation-cancel" @click="onClose">
                {{ t('common.cancel') }}
            </AppButton>
            <AppButton type="submit" buttonStyle="primary" :loading="saving" test-id="consultation-save">
                {{ t('common.save') }}
            </AppButton>
        </div>
    </form>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import AppInput from '../AppInput.vue'
import Select2 from '../Select2.vue'
import SearcheableApiSelect2 from '../SearcheableApiSelect2.vue'
import type { ConsultationRecord, ConsultationRecordPayload } from './endpoints'
import type { User } from '@/util/interfaces'
import { useAuthStore } from '@/stores/auth'
import { apiGet } from '@/util/api'

type Option = { value: string; label: string }

const props = defineProps<{
    recordType: string
    recordId: string
    existing?: ConsultationRecord | null
    onSubmit: (payload: ConsultationRecordPayload) => Promise<void>
    onClose: () => void
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const saving = ref(false)
const errorMessage = ref('')

const ISO_KEYS = [
    'consult_interested_parties',
    'consult_policy',
    'consult_roles',
    'consult_legal_requirements',
    'consult_objectives',
    'consult_outsourcing_contractors',
    'consult_monitoring',
    'consult_audit_programme',
    'consult_improvement',
    'participate_mechanisms',
    'participate_hazard_identification',
    'participate_hazard_actions',
    'participate_competence_training',
    'participate_communication',
    'participate_controls',
    'participate_investigations'
] as const

const METHOD_KEYS = ['meeting', 'survey', 'toolbox_talk', 'committee', 'interview', 'other'] as const

const isoItemOptions = computed(() =>
    ISO_KEYS.map((value) => ({
        value,
        label: t(`consultation.isoItems.${value}`)
    }))
)

const methodOptions = computed(() =>
    METHOD_KEYS.map((value) => ({
        value,
        label: t(`consultation.methods.${value}`)
    }))
)

const isoItemOption = ref<Option | null>(null)
const methodOption = ref<Option | null>(null)
const heldAtDate = ref('')

type ParticipantForm = {
    user: User | null
    userResults: User[]
    name: string
    nonManagerial: boolean
    workerRepresentative: boolean
    roleNote: string
}

const form = reactive({
    topic: '',
    inputReceived: '',
    response: '',
    participants: [] as ParticipantForm[]
})

function displayUser(user: User) {
    if (!user) return ''
    const full = `${user.fname ?? ''} ${user.lname ?? ''}`.trim()
    return full || user.email || user.id
}

async function searchUsers(query: string, participant: ParticipantForm) {
    if (!query?.trim()) {
        participant.userResults = []
        return
    }
    const response = await apiGet<{ data?: User[] } | User[]>(
        '/users',
        authStore,
        { search: query, page: 1, limit: 20 }
    )
    participant.userResults = Array.isArray(response)
        ? response
        : (response as { data?: User[] }).data ?? []
}

function addParticipant() {
    form.participants.push({
        user: null,
        userResults: [],
        name: '',
        nonManagerial: true,
        workerRepresentative: false,
        roleNote: ''
    })
}

function initFromExisting() {
    const existing = props.existing
    form.topic = existing?.topic ?? ''
    form.inputReceived = existing?.inputReceived ?? ''
    form.response = existing?.response ?? ''
    if (existing?.heldAt) {
        heldAtDate.value = new Date(existing.heldAt).toISOString().slice(0, 10)
    }
    isoItemOption.value =
        isoItemOptions.value.find((o) => o.value === existing?.isoItem) ?? null
    methodOption.value =
        methodOptions.value.find((o) => o.value === existing?.method) ?? null
    form.participants =
        existing?.participants?.map((p) => ({
            user: p.userId ? ({ id: p.userId } as User) : null,
            userResults: [],
            name: p.name ?? '',
            nonManagerial: p.nonManagerial,
            workerRepresentative: p.workerRepresentative ?? false,
            roleNote: p.roleNote ?? ''
        })) ?? []
}

watch(
    () => props.existing,
    () => {
        if (props.existing) {
            initFromExisting()
        } else {
            form.participants = []
            addParticipant()
        }
    },
    { immediate: true }
)

async function submit() {
    errorMessage.value = ''
    if (!form.topic.trim() || !isoItemOption.value || !methodOption.value || !heldAtDate.value) {
        errorMessage.value = t('consultation.validation.required')
        return
    }
    if (!form.participants.length) {
        errorMessage.value = t('consultation.validation.participants')
        return
    }
    const participants = form.participants.map((p) => ({
        userId: p.user?.id ?? null,
        name: p.name?.trim() || null,
        nonManagerial: p.nonManagerial,
        workerRepresentative: p.workerRepresentative,
        roleNote: p.roleNote?.trim() || null
    }))
    if (participants.some((p) => !p.userId && !p.name)) {
        errorMessage.value = t('consultation.validation.participantIdentity')
        return
    }
    const held = new Date(heldAtDate.value)
    const payload: ConsultationRecordPayload = {
        recordType: props.recordType,
        recordId: props.recordId,
        topic: form.topic.trim(),
        isoItem: isoItemOption.value.value,
        method: methodOption.value.value,
        heldAt: held.getTime(),
        inputReceived: form.inputReceived || null,
        response: form.response || null,
        participants
    }
    saving.value = true
    try {
        await props.onSubmit(payload)
        props.onClose()
    } catch (e) {
        errorMessage.value = String(e)
    } finally {
        saving.value = false
    }
}
</script>