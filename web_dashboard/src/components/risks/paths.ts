export const riskRoutePrefix = '/plan/risk-management'

export const riskListPath = '/plan/risk-management'

type PathId = string | number | string[]

const asId = (value: PathId) => (Array.isArray(value) ? String(value[0]) : String(value))

const riskBase = riskRoutePrefix

/** Legacy first argument (process id) is ignored after the fourss port. */
export const riskPaths = {
    list: (_legacyProcessId?: string) => riskListPath,
    settings: (_legacyProcessId?: string, tab?: number | string) => {
        const path = `${riskBase}/settings`
        return tab === undefined || tab === '' ? path : `${path}?currentTab=${tab}`
    },
    factors: (_legacyProcessId?: string) => `${riskBase}/settings/factors`,
    factorEdit: (_legacyProcessId: string | undefined, id: PathId) =>
        `${riskBase}/settings/factors/${asId(id)}/edit`,
    matrix: (_legacyProcessId?: string) => `${riskBase}/settings/matrix`,
    matrixEdit: (_legacyProcessId: string | undefined, id: PathId) =>
        `${riskBase}/settings/matrix/${asId(id)}/edit`,
    activities: (_legacyProcessId?: string, redirect?: string) => {
        const path = `${riskBase}/activities`
        return redirect ? `${path}?redirect=${encodeURIComponent(redirect)}` : path
    },
    activityEdit: (_legacyProcessId: string | undefined, id: PathId, redirect?: string) => {
        const path = `${riskBase}/activities/${asId(id)}/edit`
        return redirect ? `${path}?redirect=${encodeURIComponent(redirect)}` : path
    },
    assessmentsAdd: (_legacyProcessId?: string) => `${riskBase}/assessments`,
    assessmentView: (_legacyProcessId: string | undefined, id: PathId) =>
        `${riskBase}/assessments/${asId(id)}`,
    assessmentEdit: (_legacyProcessId: string | undefined, id: PathId, fromDetail = false) => {
        const path = `${riskBase}/assessments/${asId(id)}/edit`
        return fromDetail ? `${path}?from=detail` : path
    },
    riskAdd: (_legacyProcessId: string | undefined, assessmentId: PathId) =>
        `${riskBase}/assessments/${asId(assessmentId)}/risks`,
    riskView: (_legacyProcessId: string | undefined, assessmentId: PathId, riskId: PathId) =>
        `${riskBase}/assessments/${asId(assessmentId)}/risks/${asId(riskId)}`,
    riskEdit: (
        _legacyProcessId: string | undefined,
        assessmentId: PathId,
        riskId: PathId,
        fromDetail = false
    ) => {
        const path = `${riskBase}/assessments/${asId(assessmentId)}/risks/${asId(riskId)}/edit`
        return fromDetail ? `${path}?from=detail` : path
    },
    immediateAction: (
        _legacyProcessId: string | undefined,
        assessmentId: PathId,
        riskId: PathId,
        actionId: PathId
    ) =>
        `${riskBase}/assessments/${asId(assessmentId)}/risks/${asId(riskId)}/immediate-actions/${asId(actionId)}`
}

export function riskCrumbs(
    t: (key: string) => string,
    _legacyProcessId?: string,
    extra: Array<{ name: string; path?: string; icon?: string; 'test-id'?: string }> = []
) {
    return [
        {
            name: t('risks.main.breadcrumb'),
            path: riskPaths.list(),
            icon: 'fa-solid fa-scale-balanced'
        },
        ...extra
    ]
}