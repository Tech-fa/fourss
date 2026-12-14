export type MatrixFactorScale = { selected?: boolean; scale: number }

export type MatrixFactor = {
    weight?: number
    scales: MatrixFactorScale[]
}

export type MatrixRange = {
    min: number
    max: number
    order?: number
}

export function calculateMatrixMaxScore(factors: MatrixFactor[]) {
    const selectedScales = factors.reduce(
        (count, factor) =>
            count + factor.scales.filter((scale) => scale.selected).length,
        0
    )
    const maxPossibleScore = factors.reduce((total, factor) => {
        const highestScale = Math.max(
            ...factor.scales
                .filter((scale) => scale.selected)
                .map((scale) => scale.scale)
        )
        const factorWeight = factor.weight || 1
        return total * (highestScale || 1) * factorWeight
    }, 1)
    return { maxPossibleScore, selectedScales }
}

export function distributeMatrixRangeValues(
    factors: MatrixFactor[],
    ranges: MatrixRange[]
): MatrixRange[] {
    if (factors.length < 2 || ranges.length < 2) {
        return ranges
    }
    const { maxPossibleScore } = calculateMatrixMaxScore(factors)
    const sortedRanges = [...ranges].sort((a, b) => (a.order || 0) - (b.order || 0))
    const totalPoints = maxPossibleScore + 1
    const rangeCount = sortedRanges.length
    const pointsNeededForGaps = rangeCount - 1
    const pointsNeededForRanges = rangeCount
    const distributionPoints = Math.max(
        0,
        totalPoints - pointsNeededForGaps - pointsNeededForRanges
    )
    const pointsPerRange = Math.floor(distributionPoints / rangeCount)
    const extraPoints = distributionPoints % rangeCount
    let currentStart = 0
    sortedRanges.forEach((range, index) => {
        range.min = currentStart
        let rangeSize = 1 + pointsPerRange
        if (index < extraPoints) rangeSize += 1
        if (index === sortedRanges.length - 1) {
            range.max = maxPossibleScore
        } else {
            range.max = currentStart + rangeSize - 1
            currentStart = range.max + 1
        }
    })
    return sortedRanges
}