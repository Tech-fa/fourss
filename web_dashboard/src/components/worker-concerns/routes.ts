export const CONCERNS_SUBMIT_PATH = '/do/concerns/new'
export const CONCERNS_MY_PATH = '/do/concerns/my'
export const CONCERNS_TRACK_PATH = '/do/concerns/track'
export const CONCERNS_LIST_PATH = '/do/concerns'
export const CONCERNS_SETTINGS_PATH = '/do/concerns/settings'

export function concernDetailPath(id: string) {
    return `/do/concerns/${encodeURIComponent(id)}`
}

export const workerConcernsRoutes = [
    {
        path: CONCERNS_SUBMIT_PATH,
        name: 'SubmitWorkerConcern',
        component: () => import('./submit.vue'),
        meta: {
            actions: ['read'],
            purpose:
                'Any signed-in user submits a suggestion or concern, optionally with photos and anonymous tracking.',
        },
    },
    {
        path: CONCERNS_MY_PATH,
        name: 'MyWorkerConcerns',
        component: () => import('./my-list.vue'),
        meta: {
            actions: ['read'],
            purpose: 'List the caller’s named suggestions and concerns and read responses.',
        },
    },
    {
        path: CONCERNS_TRACK_PATH,
        name: 'TrackWorkerConcern',
        component: () => import('./track.vue'),
        meta: {
            actions: ['read'],
            purpose: 'Look up an anonymous submission with its tracking code.',
        },
    },
    {
        path: CONCERNS_SETTINGS_PATH,
        name: 'WorkerConcernSettings',
        component: () => import('./settings.vue'),
        meta: {
            subject: 'worker_concern_settings',
            actions: ['read', 'update'],
            purpose: 'Choose which team handles new worker suggestions and concerns.',
        },
    },
    {
        path: `${CONCERNS_LIST_PATH}/:id`,
        name: 'WorkerConcernDetail',
        component: () => import('./detail.vue'),
        meta: {
            subject: 'worker_concerns',
            actions: ['read', 'update'],
            purpose: 'Handlers triage one item, respond, raise actions and change status.',
        },
    },
    {
        path: CONCERNS_LIST_PATH,
        name: 'WorkerConcernsList',
        component: () => import('./handler-list.vue'),
        meta: {
            subject: 'worker_concerns',
            actions: ['read'],
            purpose: 'Handlers filter and open worker suggestions and concerns for their teams.',
        },
    },
]