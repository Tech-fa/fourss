import type { RiskScoreBand, Rpn, RpnView } from '@/util/interfaces'

export type ScoreCardStage = 'inherent' | 'current' | 'residual'

export function rpnScore(rpn: RpnView | { score?: number } | null | undefined): number | null {
    if (!rpn || rpn.score == null || Number(rpn.score) === 0) return null
    return Number(rpn.score)
}

export function rpnBand(rpn: RpnView | Rpn | null | undefined): RiskScoreBand | null {
    if (!rpn || !('band' in rpn)) return null
    return rpn.band ?? null
}

export const SCORE_WARNING_I18N_KEYS: Record<string, string> = {
    current_above_inherent: 'risks.score_cards.warning_current_above_inherent',
    residual_above_current: 'risks.score_cards.warning_residual_above_current'
}