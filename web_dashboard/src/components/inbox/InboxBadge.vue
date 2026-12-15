<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { apiGet } from '@/util/api'
import type { InboxSummaryResponse } from './endpoints'

const props = withDefaults(
    defineProps<{
        refreshMs?: number
    }>(),
    { refreshMs: 60_000 }
)

const authStore = useAuthStore()
const overdue = ref(0)
let timer: number | null = null
let requestId = 0

const load = async () => {
    const id = ++requestId
    try {
        const summary = await apiGet<InboxSummaryResponse>('/inbox/summary', authStore)
        if (id !== requestId) return
        overdue.value = summary.overdue ?? 0
    } catch {
        if (id !== requestId) return
        overdue.value = 0
    }
}

onMounted(() => {
    void load()
    timer = window.setInterval(() => void load(), props.refreshMs)
})

onUnmounted(() => {
    if (timer != null) {
        window.clearInterval(timer)
    }
})

defineExpose({ refresh: load })
</script>

<template>
    <span
        v-if="overdue > 0"
        class="ms-auto inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-xs font-semibold text-white"
        data-testid="inbox-overdue-badge"
        :aria-label="$t('inbox.badge.overdue', { count: overdue })"
    >
        {{ overdue }}
    </span>
</template>