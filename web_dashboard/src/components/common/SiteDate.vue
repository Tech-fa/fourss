<template>
    <time :datetime="iso" :test-id="testId">{{ formatted }}</time>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { DEFAULT_SITE_TIME_ZONE, formatSiteTimestamp } from '@/util/site-time'

const props = withDefaults(
    defineProps<{
        timestampMs: number
        timeZone?: string | null
        testId?: string
    }>(),
    {
        timeZone: null,
        testId: 'site-date',
    }
)

const { locale } = useI18n()

const zone = computed(() => props.timeZone || DEFAULT_SITE_TIME_ZONE)

const formatted = computed(() =>
    formatSiteTimestamp(props.timestampMs, zone.value, locale.value)
)

const iso = computed(() => new Date(props.timestampMs).toISOString())
</script>