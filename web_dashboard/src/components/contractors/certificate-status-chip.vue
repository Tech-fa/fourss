<template>
    <span
        class="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium"
        :class="chipClass"
        :test-id="testId"
    >
        {{ t(`contractors.certificate_status.${status}`) }}
    </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { CertificateStatus } from './endpoints'

const props = defineProps<{
    status: CertificateStatus
    testId?: string
}>()

const { t } = useI18n()

const chipClass = computed(() => {
    switch (props.status) {
        case 'valid':
            return 'border-emerald-200 bg-emerald-50 text-emerald-900'
        case 'expiring':
            return 'border-amber-200 bg-amber-50 text-amber-900'
        case 'expired':
            return 'border-red-200 bg-red-50 text-red-900'
        default:
            return 'border-neutral-200 bg-neutral-50 text-neutral-800'
    }
})
</script>