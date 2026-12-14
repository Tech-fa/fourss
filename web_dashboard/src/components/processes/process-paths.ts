import { riskListPath } from '@/components/risks/paths'

/** Legacy process routing removed in fourss; keep stubs for ported 4es views. */
export const PROCESS_ROOT = riskListPath

export function resolveProcessId(
    _route?: { params?: Record<string, unknown>; query?: Record<string, unknown> },
    explicit?: string
): string | undefined {
    void _route
    return explicit || undefined
}

export function processListCrumb(t: (key: string) => string) {
    return {
        name: t('risks.main.breadcrumb'),
        path: riskListPath,
        icon: 'fa-solid fa-scale-balanced'
    }
}

export function processViewPath(_processId: string, _tab?: string) {
    return riskListPath
}