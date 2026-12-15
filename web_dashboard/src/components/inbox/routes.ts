import Inbox from './inbox.vue'

export const INBOX_LIST_PATH = '/inbox'

export const inboxRoutes = [
    {
        path: INBOX_LIST_PATH,
        name: 'Inbox',
        component: Inbox,
        meta: {
            purpose: 'List everything waiting on the signed-in user across modules.',
            subject: 'inbox',
            actions: ['read']
        }
    }
]