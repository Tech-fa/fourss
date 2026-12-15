import type { RouteMeta } from 'vue-router'

/** Permission subjects on a route; empty means any signed-in user may access. */
export function routePermissionSubjects(meta: RouteMeta): string[] {
    const fromList = (meta.subjects as string[] | undefined)?.filter(Boolean)
    if (fromList?.length) {
        return fromList
    }
    const subject = meta.subject as string | undefined
    return subject ? [subject] : []
}

export function routeRequiresPermissionCheck(meta: RouteMeta): boolean {
    const actions = meta.actions as string[] | undefined
    if (!actions?.length) {
        return false
    }
    return routePermissionSubjects(meta).length > 0
}