<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs" />
        <main class="pt-6 sm:px-2 2xl:px-8 space-y-6">
            <section v-for="scale in scales" :key="scale.id" class="rounded-lg border bg-white p-4">
                <h2 class="font-semibold flex items-center gap-2">
                    {{ scale.name }}
                    <span v-if="scale.builtIn" class="text-xs text-neutral-500">{{ t('gap.scales.builtin') }}</span>
                </h2>
                <table class="mt-3 w-full text-sm">
                    <thead>
                        <tr class="text-left text-neutral-600">
                            <th class="py-1">{{ t('gap.scales.col_label') }}</th>
                            <th>{{ t('gap.scales.col_score') }}</th>
                            <th>{{ t('gap.scales.col_gap') }}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="level in scale.levels" :key="level.id ?? level.key ?? level.value">
                            <td class="py-1">
                                <span class="inline-block w-3 h-3 rounded-full me-2" :style="{ background: level.color }" />
                                {{ localizedLevel(scale.key, level.key) || level.label }}
                            </td>
                            <td>{{ level.isNotApplicable ? t('gap.scales.na') : level.scorePercent }}</td>
                            <td>{{ level.isGap ? t('gap.scales.yes') : t('gap.scales.no') }}</td>
                        </tr>
                    </tbody>
                </table>
            </section>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BreadCrums from '../breadCrums.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import { GAP_ERROR_I18N_PREFIX, gapApiErrorBody, listGapScales, type GapScale } from './endpoints'

const { t, te } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const scales = ref<GapScale[]>([])

const crumbs = computed(() => [
    { label: t('gap.main.breadcrumb'), path: '/check/gap-assessments' },
    { label: t('gap.scales.breadcrumb'), path: '/check/gap-assessments/scales' },
])

function localizedLevel(scaleKey: string | null, levelKey?: string | null) {
    if (!scaleKey || !levelKey) return ''
    const path = `gap.scales.${scaleKey}.${levelKey}`
    return te(path) ? t(path) : ''
}

onMounted(async () => {
    try {
        scales.value = await listGapScales(authStore)
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(gapApiErrorBody(e), t, GAP_ERROR_I18N_PREFIX) || t('gap.scales.toast_load_failed'),
            'error',
        )
    }
})
</script>