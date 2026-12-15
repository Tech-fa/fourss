<template>
    <div class="space-y-3" test-id="risk-score-cards">
        <div
            v-if="scoreWarnings?.length"
            class="flex flex-col gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2"
            test-id="score-warnings-banner"
        >
            <div
                v-for="warning in scoreWarnings"
                :key="warning"
                class="flex items-start gap-2"
                :test-id="`score-warning-${warning}`"
            >
                <i class="fa-solid fa-triangle-exclamation mt-0.5"></i>
                <span>{{ t(SCORE_WARNING_I18N_KEYS[warning] || warning) }}</span>
            </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div
                v-for="card in cards"
                :key="card.stage"
                class="rounded-lg border border-neutral-200 p-4 bg-neutral-50"
                :test-id="`score-card-${card.stage}`"
            >
                <div class="flex items-center justify-between gap-2 mb-2">
                    <h3 class="text-sm font-semibold text-neutral-800">
                        {{ t(`risks.score_cards.stage_${card.stage}`) }}
                    </h3>
                    <Can v-if="canAssignRpn && !monitored" :subjects="['risks']" :actions="['assign_rpn']">
                        <button
                            type="button"
                            class="text-neutral-600 hover:text-neutral-900"
                            :title="
                                card.score
                                    ? t('risks.score_cards.edit_score')
                                    : t('risks.score_cards.add_score')
                            "
                            :test-id="`edit-${card.stage}-rpn-button`"
                            @click="emit('edit', card.stage)"
                        >
                            <i
                                class="fa-solid"
                                :class="card.score ? 'fa-pen-to-square' : 'fa-plus'"
                            ></i>
                        </button>
                    </Can>
                </div>
                <div v-if="card.score != null" class="space-y-2">
                    <div class="flex items-center gap-2">
                        <span
                            class="w-4 h-4 rounded-full shrink-0"
                            :style="{ backgroundColor: card.colour || '#9ca3af' }"
                        ></span>
                        <span class="text-2xl font-semibold" :test-id="`${card.stage}-rpn-score`">
                            {{ card.score }}
                        </span>
                        <span
                            v-if="card.title"
                            class="text-sm text-neutral-600"
                            :test-id="`${card.stage}-rpn-band`"
                        >
                            {{ card.title }}
                        </span>
                    </div>
                    <Can :subjects="['risks']" :actions="['read']">
                        <button
                            type="button"
                            class="text-sm text-primary-700 hover:underline"
                            :test-id="`view-${card.stage}-rpn-source-button`"
                            @click="emit('viewSource', card.stage)"
                        >
                            {{ t('risks.score_cards.view_source') }}
                        </button>
                    </Can>
                </div>
                <p v-else class="text-sm text-neutral-500" :test-id="`${card.stage}-rpn-empty`">
                    {{ t('risks.score_cards.no_score') }}
                </p>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Can from '../Can.vue'
import type { RiskRangeSetting, Rpn, RpnView } from '@/util/interfaces'
import {
    SCORE_WARNING_I18N_KEYS,
    type ScoreCardStage,
    rpnBand,
    rpnScore
} from './score-cards'

const props = defineProps<{
    inherentRpn?: RpnView | Rpn | null
    currentRpn?: RpnView | Rpn | null
    residualRpn?: RpnView | Rpn | null
    scoreWarnings?: string[]
    ranges?: RiskRangeSetting[]
    canAssignRpn?: boolean
    monitored?: boolean
}>()

const emit = defineEmits<{
    edit: [stage: ScoreCardStage]
    viewSource: [stage: ScoreCardStage]
}>()

const { t } = useI18n()

const colourFromRanges = (score: number) => {
    const range = props.ranges?.find((r) => score >= r.min && score <= r.max)
    return range?.range?.color
}

const cardMeta = (rpn: RpnView | Rpn | null | undefined, score: number | null) => {
    const band = rpnBand(rpn ?? undefined)
    return {
        score,
        title: band?.title ?? '',
        colour: band?.colour ?? (score != null ? colourFromRanges(score) : undefined) ?? ''
    }
}

const cards = computed(() => {
    const stages: { stage: ScoreCardStage; rpn?: RpnView | Rpn | null }[] = [
        { stage: 'inherent', rpn: props.inherentRpn },
        { stage: 'current', rpn: props.currentRpn },
        { stage: 'residual', rpn: props.residualRpn }
    ]
    return stages.map(({ stage, rpn }) => ({
        stage,
        ...cardMeta(rpn, rpnScore(rpn ?? null))
    }))
})

const scoreWarnings = computed(() => props.scoreWarnings ?? [])

</script>