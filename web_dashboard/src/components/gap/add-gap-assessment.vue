<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs" />
        <main class="pt-6 sm:px-2 2xl:px-8 max-w-3xl">
            <form class="space-y-4" name="add-gap-assessment-form" @submit.prevent="save">
                <div>
                    <label class="text-sm font-medium">{{ t('gap.form.title') }}</label>
                    <input v-model="title" class="mt-1 w-full rounded border border-neutral-300 px-3 py-2" test-id="gap-title" />
                </div>
                <div>
                    <label class="text-sm font-medium">{{ t('gap.form.template') }}</label>
                    <Select2
                        v-model="selectedTemplate"
                        :values="publishedTemplates"
                        :display="(tpl?: GapTemplate) => tpl?.name || ''"
                        :placeholder="t('gap.form.template_placeholder')"
                        test-id="gap-template-select"
                    />
                </div>
                <div>
                    <label class="text-sm font-medium">{{ t('gap.form.team') }}</label>
                    <Select2
                        v-model="selectedTeam"
                        :values="teams"
                        :display="(row?: { id: number; name: string }) => row?.name || ''"
                        :placeholder="t('gap.form.team_placeholder')"
                        test-id="gap-team-select"
                    />
                </div>
                <div>
                    <label class="text-sm font-medium">{{ t('gap.form.site') }}</label>
                    <Select2
                        v-model="selectedSite"
                        :values="sites"
                        :display="(row?: { id: string; name: string }) => row?.name || ''"
                        :placeholder="t('gap.form.site_placeholder')"
                        test-id="gap-site-select"
                    />
                </div>
                <div>
                    <label class="text-sm font-medium">{{ t('gap.form.lead_assessor') }}</label>
                    <Select2
                        v-model="selectedLead"
                        :values="leads"
                        :display="(u?: { fname?: string; lname?: string }) => `${u?.fname || ''} ${u?.lname || ''}`.trim()"
                        :placeholder="t('gap.form.lead_placeholder')"
                        test-id="gap-lead-select"
                    />
                </div>
                <div class="flex gap-3 pt-4">
                    <AppButton type="submit" buttonStyle="primary" test-id="gap-save-button" :loading="saving">
                        {{ t('gap.form.save') }}
                    </AppButton>
                    <AppButton type="button" buttonStyle="secondary" href="/check/gap-assessments">
                        {{ t('common.cancel') }}
                    </AppButton>
                </div>
            </form>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import BreadCrums from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import Select2 from '../Select2.vue'
import { useAuthStore } from '@/stores/auth'
import { apiGet, apiPost } from '@/util/api'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    createGapAssessment,
    GAP_ERROR_I18N_PREFIX,
    gapApiErrorBody,
    listGapTemplates,
    type GapTemplate,
} from './endpoints'

const { t } = useI18n()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const title = ref('')
const templates = ref<GapTemplate[]>([])
const selectedTemplate = ref<GapTemplate | null>(null)
const teams = ref<{ id: number; name: string }[]>([])
const sites = ref<{ id: string; name: string }[]>([])
const leads = ref<{ id: string; fname?: string; lname?: string }[]>([])
const selectedTeam = ref<{ id: number; name: string } | null>(null)
const selectedSite = ref<{ id: string; name: string } | null>(null)
const selectedLead = ref<{ id: string; fname?: string; lname?: string } | null>(null)
const saving = ref(false)

const publishedTemplates = computed(() => templates.value.filter((tpl) => tpl.status === 'published'))

const crumbs = computed(() => [
    { label: t('gap.main.breadcrumb'), path: '/check/gap-assessments' },
    { label: t('gap.form.title_add'), path: '/check/gap-assessments/add' },
])

onMounted(async () => {
    try {
        const [tpls, teamList, siteList, userList] = await Promise.all([
            listGapTemplates(authStore),
            apiPost<{ id: number; name: string }[]>(
                'permissions/teams/user',
                { subject: 'gap_assessments' },
                authStore,
            ),
            apiGet<{ id: string; name: string }[]>('sites/options', authStore),
            apiPost<{ id: string; fname?: string; lname?: string }[]>(
                'permissions/users/access',
                { subject: 'gap_assessments' },
                authStore,
            ),
        ])
        templates.value = tpls
        teams.value = teamList ?? []
        sites.value = siteList ?? []
        leads.value = userList ?? []
        if (teams.value.length === 1) {
            selectedTeam.value = teams.value[0]
        }
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(gapApiErrorBody(e), t, GAP_ERROR_I18N_PREFIX) || t('gap.form.toast_templates_failed'),
            'error',
        )
    }
})

async function save() {
    if (!selectedTemplate.value || !selectedTeam.value || !selectedLead.value || !title.value.trim()) {
        toast.showToast(t("common.error"), t('gap.form.validation_required'), "error")
        return
    }
    saving.value = true
    try {
        const created = await createGapAssessment(authStore, {
            templateId: selectedTemplate.value.id,
            title: title.value.trim(),
            teamId: selectedTeam.value.id,
            siteId: selectedSite.value?.id ?? null,
            leadAssessorId: selectedLead.value.id,
        })
        toast.showToast(t("common.success"), t('gap.form.toast_created'), "success")
        router.push(`/check/gap-assessments/${created.id}`)
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(gapApiErrorBody(e), t, GAP_ERROR_I18N_PREFIX) || t('gap.form.toast_create_failed'),
            'error',
        )
    } finally {
        saving.value = false
    }
}
</script>