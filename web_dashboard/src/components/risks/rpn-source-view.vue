<template>
    <div
        class="bg-white rounded-lg shadow-lg md:w-[700px] w-full h-[600px] overflow-y-auto"
        test-id="rpn-source-modal"
    >
        <div class="p-6 border-b sticky top-0 bg-white z-10">
            <div class="flex items-center justify-between" test-id="rpn-source-modal-header">
                <h2 class="text-lg font-semibold" test-id="rpn-source-modal-title">
                    {{ title }}
                </h2>
                <button
                    class="text-neutral-400 hover:text-neutral-600 outline-none"
                    @click="props.close"
                    test-id="rpn-source-modal-close"
                >
                    <i class="fa-solid fa-xmark text-xl"></i>
                </button>
            </div>
        </div>

        <div class="p-6 space-y-6" v-if="rpn">
            <!-- RPN Score -->
            <div class="bg-neutral-50 p-4 rounded-md">
                <div class="flex items-center justify-between">
                    <span class="font-semibold">{{ t('risks.rpn_source_view.score_label') }}</span>
                    <span class="text-2xl font-bold">{{ rpn.score }}</span>
                </div>
            </div>

            <!-- Creator Information -->
            <div class="space-y-3">
                <h3 class="font-semibold text-lg">{{ t('risks.rpn_source_view.section_creator') }}</h3>
                <div class="bg-neutral-50 p-4 rounded-md space-y-2" v-if="rpn.createdBy">
                    <div class="flex items-center gap-2">
                        <i class="fa-solid fa-user text-neutral-500"></i>
                        <span class="font-medium">
                            {{ rpn.createdBy.fname }} {{ rpn.createdBy.lname }}
                        </span>
                    </div>
                    <div class="flex items-center gap-2 text-sm text-neutral-600">
                        <i class="fa-solid fa-envelope text-neutral-500"></i>
                        <span>{{ rpn.createdBy.email }}</span>
                    </div>
                    <div
                        class="flex items-center gap-2 text-sm text-neutral-600"
                        v-if="rpn.createdAt"
                    >
                        <i class="fa-solid fa-calendar text-neutral-500"></i>
                        <span>{{ formatCreatedAt(rpn.createdAt) }}</span>
                    </div>
                </div>
                <div class="bg-neutral-50 p-4 rounded-md text-neutral-500" v-else>
                    {{ t('risks.rpn_source_view.creator_unavailable') }}
                </div>
            </div>

            <!-- Selected Factors and Scales -->
            <div class="space-y-3">
                <h3 class="font-semibold text-lg">{{ t('risks.rpn_source_view.section_factors') }}</h3>
                <div class="space-y-3" v-if="selectedScales.length > 0">
                    <div
                        v-for="(scaleInfo, index) in selectedScales"
                        :key="index"
                        class="bg-neutral-50 p-4 rounded-md"
                        :test-id="`factor-scale-${index}`"
                    >
                        <div class="flex items-center justify-between mb-2">
                            <span class="font-medium">{{ scaleInfo.factorTitle }}</span>
                            <span class="text-sm text-neutral-600"
                                >{{ t('risks.rpn_source_view.scale_value') }} {{ scaleInfo.scale }}</span
                            >
                        </div>
                        <div class="text-sm text-neutral-600">
                            <span class="font-medium">{{ t('risks.rpn_source_view.selected_scale') }}</span>
                            {{ scaleInfo.scaleName }}
                        </div>
                    </div>
                </div>
                <div class="bg-neutral-50 p-4 rounded-md text-neutral-500" v-else>
                    {{ t('risks.rpn_source_view.scales_unavailable') }}
                </div>
            </div>

            <!-- Calculation Details -->
            <div class="space-y-3">
                <h3 class="font-semibold text-lg">{{ t('risks.rpn_source_view.section_calculation') }}</h3>
                <div class="bg-neutral-50 p-4 rounded-md">
                    <div class="text-sm space-y-1">
                        <div v-if="selectedScales.length > 0">
                            <span class="font-medium">{{ t('risks.rpn_source_view.formula_label') }}</span>
                            <span class="ml-2" dir="ltr">
                                {{ selectedScales.map((s) => s.scale).join(' × ') }} =
                                {{ rpn.score }}
                            </span>
                        </div>
                        <div v-else class="text-neutral-500">
                            {{ t('risks.rpn_source_view.calc_unavailable') }}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { DateTime } from 'luxon'
import type { Rpn, RpnView, RiskFactorScale, ScaleInfo } from '@/util/interfaces'

const { t, locale, te } = useI18n()

const formatCreatedAt = (ts: number) => {
    const loc = locale.value?.toLowerCase().startsWith('ar') ? 'ar' : 'en'
    return DateTime.fromMillis(+ts).setZone('utc').setLocale(loc).toFormat('dd MMM yyyy')
}

const props = defineProps<{
    rpn: Rpn | RpnView | null
    stage?: 'inherent' | 'current' | 'residual' | 'initial'
    /** @deprecated use stage */
    type?: 'pre' | 'post'
    factors: { [key: string]: RiskFactorScale[] }
    close: () => void
}>()

const title = computed(() => {
    const stage =
        props.stage ??
        (props.type === 'pre' ? 'current' : props.type === 'post' ? 'residual' : undefined)
    const normalized = stage === 'initial' ? 'current' : stage
    if (normalized) {
        const key = `risks.rpn_source_view.title_${normalized}`
        if (te(key)) return t(key)
    }
    if (props.type === 'pre') return t('risks.rpn_source_view.title_pre')
    if (props.type === 'post') return t('risks.rpn_source_view.title_post')
    return t('risks.rpn_source_view.score_label')
})

const normalizeScaleIds = (scaleIds: number[] | string[] | string | undefined): number[] => {
    if (!scaleIds) return []
    if (typeof scaleIds === 'string') {
        return scaleIds
            .split(',')
            .map((id: string) => parseInt(id.trim(), 10))
            .filter((id: number) => !isNaN(id))
    }
    if (Array.isArray(scaleIds)) {
        return scaleIds
            .map((id: number | string) => (typeof id === 'string' ? parseInt(id, 10) : id))
            .filter((id: number) => !isNaN(id))
    }
    return []
}

const selectedScales = computed<ScaleInfo[]>(() => {
    if (!props.rpn || !props.factors) return []

    if ('factors' in props.rpn && props.rpn.factors?.length) {
        return props.rpn.factors.map((f) => ({
            factorTitle: f.factorTitle,
            scale: f.scaleValue,
            scaleName: f.scaleName
        }))
    }

    const normalizedScaleIds = normalizeScaleIds(props.rpn.scaleIds)

    if (normalizedScaleIds.length > 0) {
        const scales: ScaleInfo[] = []

        // Iterate through factors to find matching scales
        for (const [factorTitle, factorScales] of Object.entries(props.factors)) {
            const selectedScale = factorScales.find((scale) => {
                if (scale.id === undefined) return false
                // Compare as numbers to handle type mismatches
                const scaleIdNum = typeof scale.id === 'string' ? parseInt(scale.id, 10) : scale.id
                return normalizedScaleIds.includes(scaleIdNum)
            })

            if (selectedScale) {
                scales.push({
                    factorTitle,
                    scale: selectedScale.scale,
                    scaleName: selectedScale.scaleName || ''
                })
            }
        }

        return scales
    }

    if (props.rpn.factorIds && props.rpn.factorIds.length > 0) {
        const scales: ScaleInfo[] = []

        for (const [factorTitle, factorScales] of Object.entries(props.factors)) {
            const firstScale = factorScales[0]
            if (firstScale) {
                scales.push({
                    factorTitle,
                    scale: firstScale.scale,
                    scaleName: firstScale.scaleName || ''
                })
            }
        }

        return scales
    }

    return []
})
</script>
