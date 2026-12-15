<template>
    <div class="space-y-4">
        <p>{{ t('purge.confirm_message', { count }) }}</p>
        <label class="block text-sm font-medium text-neutral-700" for="purge-reason">
            {{ t('purge.reason_label') }}
        </label>
        <textarea
            id="purge-reason"
            v-model="reason"
            class="w-full border border-neutral-200 rounded-md p-2 text-sm"
            rows="3"
            :placeholder="t('purge.reason_placeholder')"
        />
        <div class="flex justify-end gap-2">
            <AppButton button-style="secondary" type="button" @click="onCancel">
                {{ t('purge.cancel_button') }}
            </AppButton>
            <AppButton
                button-style="danger"
                type="button"
                test-id="purge-confirm-button"
                :disabled="!reason.trim()"
                @click="() => onConfirm(reason.trim())"
            >
                {{ t('purge.confirm_button') }}
            </AppButton>
        </div>
    </div>
</template>

<script setup lang="ts">
import AppButton from '@/components/AppButton.vue'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  count: number
  onCancel: () => void
  onConfirm: (reason: string) => void
}>()
const { t } = useI18n()
const reason = ref('')
const onCancel = () => props.onCancel()
const onConfirm = (value: string) => props.onConfirm(value)
</script>