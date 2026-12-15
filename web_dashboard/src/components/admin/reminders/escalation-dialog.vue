<template>
    <div class="bg-white rounded-lg p-6 w-full max-w-2xl" test-id="escalation-dialog">
        <h2 class="text-xl font-medium mb-4">
            {{ escalation ? t('reminders.escalations.edit') : t('reminders.escalations.add') }}
        </h2>
        <div class="space-y-4">
            <div>
                <label class="block text-sm font-bold mb-1" for="escalation-source">{{
                    t('reminders.record_type')
                }}</label>
                <select id="escalation-source" v-model="form.sourceKey" class="w-full border rounded px-2 py-2">
                    <option v-for="source in sources" :key="source.key" :value="source.key">
                        {{ t(source.labelKey) }}
                    </option>
                </select>
            </div>
            <div>
                <label class="block text-sm font-bold mb-1" for="escalation-anchor">{{
                    t('reminders.date')
                }}</label>
                <select id="escalation-anchor" v-model="form.anchorKey" class="w-full border rounded px-2 py-2">
                    <option v-for="anchor in currentSource?.anchors ?? []" :key="anchor.key" :value="anchor.key">
                        {{ t(anchor.labelKey) }}
                    </option>
                </select>
            </div>
            <div>
                <label class="block text-sm font-bold mb-1" for="escalation-level">{{
                    t('reminders.escalations.level')
                }}</label>
                <select id="escalation-level" v-model.number="form.level" class="w-full border rounded px-2 py-2">
                    <option :value="1">1</option>
                    <option :value="2">2</option>
                </select>
            </div>
            <div>
                <label class="block text-sm font-bold mb-1" for="escalation-overdue">{{
                    t('reminders.escalations.overdue_days')
                }}</label>
                <AppInput id="escalation-overdue" v-model="form.overdueDays" type="number" min="1" hide-icon />
            </div>
            <fieldset>
                <legend class="text-sm font-bold">{{ t('reminders.escalations.recipients') }}</legend>
                <label v-for="key in recipientChoices" :key="key" class="flex items-center gap-2">
                    <input v-model="form.recipientKeys" type="checkbox" :value="key" />
                    {{ t(`reminders.escalations.recipient_${key}`) }}
                </label>
            </fieldset>
            <fieldset>
                <legend class="text-sm font-bold">{{ t('reminders.statuses_label') }}</legend>
                <label v-for="status in currentSource?.statuses ?? []" :key="status.key" class="flex items-center gap-2">
                    <input v-model="form.statusKeys" type="checkbox" :value="status.key" />
                    {{ t(status.labelKey) }}
                </label>
            </fieldset>
            <label class="flex items-center gap-2">
                <input v-model="form.enabled" type="checkbox" />
                {{ t('reminders.enabled_label') }}
            </label>
        </div>
        <div class="flex justify-end gap-2 mt-6">
            <AppButton buttonStyle="secondary" test-id="escalation-cancel" @click="onCancel">{{
                t('common.cancel')
            }}</AppButton>
            <AppButton buttonStyle="primary" test-id="escalation-save" @click="submit">{{
                t('reminders.escalations.save')
            }}</AppButton>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import AppInput from '@/components/AppInput.vue'
import type { ReminderEscalation, ReminderEscalationInput, ReminderSource } from './types'

const props = defineProps<{
    sources: ReminderSource[]
    escalation?: ReminderEscalation
    onCancel: () => void
    onSubmit: (payload: ReminderEscalationInput) => Promise<void>
}>()

const { t } = useI18n()
const recipientChoices = ['manager', 'site_owner', 'top_management'] as const

const form = reactive<ReminderEscalationInput>({
    sourceKey: props.escalation?.sourceKey ?? props.sources[0]?.key ?? '',
    anchorKey: props.escalation?.anchorKey ?? props.sources[0]?.anchors[0]?.key ?? '',
    level: props.escalation?.level ?? 1,
    overdueDays: props.escalation?.overdueDays ?? 7,
    recipientKeys: [...(props.escalation?.recipientKeys ?? ['manager'])],
    statusKeys: [...(props.escalation?.statusKeys ?? [])],
    enabled: props.escalation?.enabled ?? true
})

const currentSource = computed(() => props.sources.find((s) => s.key === form.sourceKey))

async function submit() {
    await props.onSubmit({ ...form, overdueDays: Number(form.overdueDays) })
}
</script>