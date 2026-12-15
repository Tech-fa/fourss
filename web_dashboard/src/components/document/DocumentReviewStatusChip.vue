<template>
    <span
        class="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium"
        :class="chipClass"
        :test-id="testId ?? `document-review-status-${status}`"
    >
        {{ t(`document.review.status.${status}`) }}
    </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { DocumentReviewStatus } from '@/util/interfaces'
import { documentReviewStatusChipClass } from '@/util/document-review'

const props = defineProps<{
    status: DocumentReviewStatus
    testId?: string
}>()

const { t } = useI18n()

const chipClass = computed(() => documentReviewStatusChipClass(props.status))
</script>