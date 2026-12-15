<template>
    <Breadcrumb :crumbs="breadcrumbCrumbs" />
    <main id="main-content" class="p-6">
        <h1 class="text-xl font-semibold mb-2">{{ t('standardsCrosswalks.transitions.title') }}</h1>
        <p v-if="plan" class="text-sm text-neutral-600 mb-4">
            {{ plan.status === 'completed' ? t('standardsCrosswalks.transitions.status_completed') : t('standardsCrosswalks.transitions.status_open') }}
        </p>
        <AppButton v-if="plan" buttonStyle="primary" type="button" @click="bulkRemap">
            {{ t('standardsCrosswalks.transitions.bulk_remap') }}
        </AppButton>
        <ul v-if="plan" class="mt-6 space-y-3">
            <li
                v-for="item in plan.items"
                :key="item.id"
                class="border border-neutral-200 rounded p-3"
            >
                <p class="font-medium">{{ item.oldNumber }} — {{ item.oldTitle }}</p>
                <p class="text-sm">{{ item.classification }} / {{ item.decision }}</p>
            </li>
        </ul>
    </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import Breadcrumb from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import { apiGet, apiPost } from '@/util/api'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const auth = useAuthStore()
const route = useRoute()
const plan = ref<{
    id: string
    status: string
    items: { id: string; oldNumber: string; oldTitle: string; classification: string; decision: string }[]
} | null>(null)

const breadcrumbCrumbs = computed(() => [
    { name: t('nav.standards'), path: '/plan/standards' },
    { name: t('standardsCrosswalks.transitions.title'), path: '/plan/standards/transitions' },
    { name: t('standardsCrosswalks.transitions.open_plan'), path: route.path }
])

onMounted(async () => {
    plan.value = await apiGet(`/standards/transitions/${route.params.id}`, auth)
})

const bulkRemap = async () => {
    if (!plan.value) return
    await apiPost(`/standards/transitions/${plan.value.id}/bulk-remap`, {}, auth)
    plan.value = await apiGet(`/standards/transitions/${route.params.id}`, auth)
}
</script>