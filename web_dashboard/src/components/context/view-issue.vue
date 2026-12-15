<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs" />
        <main class="pt-6 sm:px-2 2xl:px-8 space-y-6">
            <div v-if="loading" class="p-8 text-center text-neutral-500">{{ t('common.loading') }}</div>
            <template v-else-if="issue">
                <div class="bg-white border rounded-lg p-6 space-y-4">
                    <div class="flex flex-col sm:flex-row sm:justify-between gap-3">
                        <div>
                            <h1 class="text-xl">{{ issue.title }}</h1>
                            <p class="text-sm text-neutral-500 mt-1">
                                {{ t(`context.issues.kinds.${issue.kind}`) }}
                            </p>
                        </div>
                        <Can subject="issues" :actions="['update']">
                            <IconTooltipButton
                                buttonStyle="secondary"
                                :href="`/context-of-organization/issues/${issue.id}/edit`"
                                test-id="issue-edit-button"
                                :text="t('common.edit')"
                                iconClass="fa-solid fa-pen"
                            />
                        </Can>
                    </div>
                    <p class="text-sm text-neutral-800 whitespace-pre-wrap">{{ issue.description }}</p>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div v-if="issue.issueType">
                            <p class="text-neutral-500">{{ t('context.issue_form.issue_type') }}</p>
                            <p>{{ t(`context.issue_form.issue_types.${issue.issueType}`) }}</p>
                        </div>
                        <div v-if="issue.climateRelevant != null">
                            <p class="text-neutral-500">{{ t('context.issue_form.climate_relevant') }}</p>
                            <p>{{ issue.climateRelevant ? t('common.yes') : t('common.no') }}</p>
                        </div>
                        <div>
                            <p class="text-neutral-500">{{ t('context.issue_form.owner') }}</p>
                            <p>{{ ownerName }}</p>
                        </div>
                        <div>
                            <p class="text-neutral-500">{{ t('context.issue_form.review_date') }}</p>
                            <p>{{ reviewDateLabel }}</p>
                        </div>
                        <div>
                            <p class="text-neutral-500">{{ t('context.issue_form.status') }}</p>
                            <p>{{ t(`context.issues.statuses.${issue.status}`) }}</p>
                        </div>
                    </div>
                </div>

                <ClauseLinksPanel
                    record-type="context_issue"
                    :record-id="issue.id"
                    :can-edit="
                        authStore.hasPermissions({
                            subject: 'evidence_links',
                            actions: ['create', 'delete'],
                        }) && authStore.hasPermissions({ subject: 'issues', actions: ['update'] })
                    "
                    test-id="issue-clause-links"
                />
            </template>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import IconTooltipButton from '@/components/IconTooltipButton.vue'
import ClauseLinksPanel from '@/components/evidence/ClauseLinksPanel.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import { getContextIssue, ISSUES_ERROR_I18N_PREFIX, type ContextIssue } from './endpoints'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const issue = ref<ContextIssue | null>(null)
const loading = ref(true)

const issueId = computed(() => route.params.id as string)

const crumbs = computed(() => [
    {
        name: t('context.issues.breadcrumb'),
        path: '/context-of-organization/issues',
        icon: 'fa-solid fa-list',
    },
    { name: issue.value?.title || t('context.view_issue.title'), path: '', icon: '' },
])

const ownerName = computed(() => {
    if (!issue.value?.owner) return '—'
    return `${issue.value.owner.fname || ''} ${issue.value.owner.lname || ''}`.trim() || '—'
})

const reviewDateLabel = computed(() => {
    if (!issue.value?.reviewDate) return '—'
    return new Date(issue.value.reviewDate).toLocaleDateString()
})

onMounted(async () => {
    try {
        issue.value = await getContextIssue(issueId.value, authStore)
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, ISSUES_ERROR_I18N_PREFIX) ||
                t('context.view_issue.toast_load_failed'),
            'error'
        )
        router.push('/context-of-organization/issues')
    } finally {
        loading.value = false
    }
})
</script>