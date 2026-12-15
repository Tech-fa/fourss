<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs">
            <Can v-if="assessment && assessment.status !== 'completed'" subject="gap_assessments" :actions="['update']">
                <AppButton type="button" buttonStyle="primary" test-id="gap-complete-button" :loading="completing" @click="complete">
                    {{ t('gap.view.complete') }}
                </AppButton>
            </Can>
        </BreadCrums>

        <main v-if="assessment" class="pt-6 sm:px-2 2xl:px-8 space-y-4">
            <header class="rounded-lg border bg-white p-4">
                <h1 class="text-lg font-semibold">{{ assessment.title }}</h1>
                <p class="text-sm text-neutral-600">{{ t(`gap.status.${assessment.status}`) }}</p>
            </header>

            <div class="grid gap-4">
                <GapItemPanel
                    v-for="item in items"
                    :key="item.id"
                    :item="item"
                    :levels="scaleLevels"
                    :users="users"
                    :read-only="assessment.status === 'completed'"
                    @saved="onItemSaved"
                />
            </div>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import BreadCrums from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import GapItemPanel from './gap-item-panel.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import { apiPost } from '@/util/api'
import {
    completeGapAssessment,
    GAP_ERROR_I18N_PREFIX,
    gapApiErrorBody,
    getGapAssessment,
    getGapTemplate,
    listGapItems,
    listGapScales,
    type GapAssessment,
    type GapItem,
    type GapScaleLevel,
} from './endpoints'

const { t } = useI18n()
const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()

const assessment = ref<GapAssessment | null>(null)
const items = ref<GapItem[]>([])
const scaleLevels = ref<GapScaleLevel[]>([])
const users = ref<{ id: string; fname?: string; lname?: string }[]>([])
const completing = ref(false)

const crumbs = computed(() => [
    { label: t('gap.main.breadcrumb'), path: '/check/gap-assessments' },
    { label: assessment.value?.title || '…', path: route.path },
])

async function load() {
    const id = String(route.params.id)
    assessment.value = await getGapAssessment(authStore, id)
    items.value = await listGapItems(authStore, id)
    const template = await getGapTemplate(authStore, assessment.value.templateId)
    const scales = await listGapScales(authStore)
    scaleLevels.value = scales.find((s) => s.id === template.scaleId)?.levels ?? []
    users.value =
        (await apiPost('permissions/users/access', { subject: 'gap_assessments' }, authStore)) ?? []
}

function onItemSaved(updated: GapItem) {
    items.value = items.value.map((row) => (row.id === updated.id ? updated : row))
}

async function complete() {
    if (!assessment.value) return
    completing.value = true
    try {
        assessment.value = await completeGapAssessment(authStore, assessment.value.id)
        toast.showToast(t("common.success"), t('gap.view.toast_completed'), "success")
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(gapApiErrorBody(e), t, GAP_ERROR_I18N_PREFIX) || t('gap.view.toast_complete_failed'),
            'error',
        )
    } finally {
        completing.value = false
    }
}

onMounted(async () => {
    try {
        await load()
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(gapApiErrorBody(e), t, GAP_ERROR_I18N_PREFIX) || t('gap.view.toast_load_failed'),
            'error',
        )
    }
})
</script>