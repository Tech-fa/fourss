<template>
    <Breadcrumb :crumbs="breadcrumbCrumbs" />
    <main id="main-content" class="p-6">
        <h1 class="text-xl font-semibold mb-2">{{ t('evidenceBinder.title') }}</h1>
        <p class="text-sm text-neutral-600 mb-6">{{ t('evidenceBinder.subtitle') }}</p>

        <form name="evidence-binder-filters" class="flex flex-wrap gap-4 items-end mb-6" @submit.prevent="reload">
            <label class="text-sm block min-w-[14rem]">
                {{ t('evidenceBinder.version_label') }}
                <Select2
                    v-model="versionId"
                    :values="versionOptions"
                    :placeholder="t('evidenceBinder.version_label')"
                    :display="versionLabel"
                    optional
                />
            </label>
            <label class="flex items-center gap-2 text-sm">
                <input v-model="staleOnly" name="staleOnly" type="checkbox" />
                {{ t('evidenceBinder.filter_stale') }}
            </label>
            <label class="flex items-center gap-2 text-sm">
                <input v-model="withoutOwner" name="withoutOwner" type="checkbox" />
                {{ t('evidenceBinder.filter_no_owner') }}
            </label>
            <AppButton buttonStyle="primary" type="submit">{{ t('evidenceBinder.load_button') }}</AppButton>
            <Can subject="evidence_binder" :actions="['update']">
                <AppButton buttonStyle="secondary" type="button" @click="showSettings = true">
                    {{ t('evidenceBinder.settings.open') }}
                </AppButton>
            </Can>
        </form>

        <div v-if="loading" class="flex justify-center py-12"><Spinner width="3" /></div>
        <div v-else-if="summary" class="grid gap-6 lg:grid-cols-[1fr_minmax(18rem,24rem)]">
            <div class="overflow-x-auto">
                <table class="w-full text-sm border border-neutral-200">
                    <thead class="bg-neutral-50">
                        <tr>
                            <th class="p-2 text-left">{{ t('evidenceBinder.table.clause') }}</th>
                            <th class="p-2 text-left">{{ t('evidenceBinder.table.owner') }}</th>
                            <th class="p-2 text-right">{{ t('evidenceBinder.table.documents') }}</th>
                            <th class="p-2 text-right">{{ t('evidenceBinder.table.records') }}</th>
                            <th class="p-2 text-left">{{ t('evidenceBinder.table.last_evidence') }}</th>
                            <th class="p-2 text-left">{{ t('evidenceBinder.table.audit') }}</th>
                            <th
                                v-if="summary.openNonconformitiesAvailable"
                                class="p-2 text-right"
                            >
                                {{ t('evidenceBinder.table.open_ncs') }}
                            </th>
                            <th class="p-2 text-left">{{ t('evidenceBinder.table.stale') }}</th>
                            <th class="p-2 text-right">{{ t('evidenceBinder.table.candidates') }}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="row in summary.rows"
                            :key="row.clauseId"
                            class="border-t border-neutral-100 cursor-pointer hover:bg-neutral-50"
                            @click="openClause(row.clauseId)"
                        >
                            <td class="p-2" :style="{ paddingLeft: `${8 + row.depth * 12}px` }">
                                <span class="font-medium">{{ row.number }}</span> {{ row.title }}
                            </td>
                            <td class="p-2">{{ row.owner?.name ?? '—' }}</td>
                            <td class="p-2 text-right">{{ row.controllingDocumentCount }}</td>
                            <td class="p-2 text-right">{{ row.recordCount }}</td>
                            <td class="p-2">
                                {{ row.latestRecordDate ? formatDateToDay(row.latestRecordDate) : '—' }}
                            </td>
                            <td class="p-2">{{ row.latestInternalAuditResult.gradeCode }}</td>
                            <td v-if="summary.openNonconformitiesAvailable" class="p-2 text-right">
                                {{ row.openNonconformityCount ?? 0 }}
                            </td>
                            <td class="p-2">
                                <span
                                    v-if="row.stale"
                                    class="text-xs rounded bg-amber-100 text-amber-900 px-2 py-0.5"
                                >
                                    {{ t('evidenceBinder.stale_badge') }}
                                </span>
                            </td>
                            <td class="p-2 text-right">{{ row.candidateCount }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <BinderClauseDrawer
                :detail="clauseDetail"
                :user-options="userOptions"
                :saving-owner="savingOwner"
                @save-owner="onSaveOwner"
                @accept="onAccept"
                @dismiss="onDismiss"
            />
        </div>

        <BinderSettingsDialog
            :open="showSettings"
            :initial-months="summary?.staleMonths ?? 12"
            :saving="savingSettings"
            @close="showSettings = false"
            @save="onSaveSettings"
        />
    </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Breadcrumb from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import Select2 from '../Select2.vue'
import Spinner from '../Spinner.vue'
import BinderClauseDrawer from './binder-clause-drawer.vue'
import BinderSettingsDialog from './binder-settings-dialog.vue'
import {
    acceptBinderCandidate,
    dismissBinderCandidate,
    fetchBinderClause,
    fetchBinderSummary,
    updateBinderSettings,
    putClauseOwner,
    type BinderClauseDetail,
    type BinderSummary,
} from './binder-endpoints'
import { fetchStandardsLibrary } from '../standards/endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage, formatDateToDay } from '@/util/util'
import { apiPost } from '@/util/api'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToast()

const loading = ref(false)
const versionId = ref<string | null>(null)
const versionOptions = ref<{ id: string; label: string }[]>([])
const staleOnly = ref(false)
const withoutOwner = ref(false)
const summary = ref<BinderSummary | null>(null)
const clauseDetail = ref<BinderClauseDetail | null>(null)
const showSettings = ref(false)
const savingSettings = ref(false)
const savingOwner = ref(false)
const userOptions = ref<{ id: string; label: string }[]>([])

const breadcrumbCrumbs = computed(() => [
    { name: t('nav.audit'), path: '/check/audits' },
    { name: t('evidenceBinder.title'), path: '/check/evidence-binder' },
])

function versionLabel(opt: { id: string; label: string }) {
    return opt.label
}

onMounted(async () => {
    try {
        const library = await fetchStandardsLibrary(auth)
        const versions: { id: string; label: string }[] = []
        for (const std of library) {
            for (const v of std.versions) {
                versions.push({
                    id: v.id,
                    label: `${std.shortName ?? std.name} ${v.label}`,
                })
            }
        }
        versionOptions.value = versions
        const iso = versions.find((v) => /45001/i.test(v.label))
        versionId.value = iso?.id ?? versions[0]?.id ?? null
        const access = await apiPost<{ id: string; name: string }[]>(
            '/permissions/users/access',
            {
                subject: 'evidence_binder',
                combination: [{ subject: 'evidence_binder' }],
            },
            auth
        )
        userOptions.value = (access ?? []).map((u) => ({
            id: u.id,
            label: u.name,
        }))
        if (versionId.value) {
            await reload()
        }
    } catch (e) {
        toast.showToast(t('common.error'), formatApiErrorMessage(e, t, 'errors.api'), 'error')
    }
})

async function reload() {
    if (!versionId.value) return
    loading.value = true
    try {
        summary.value = await fetchBinderSummary(auth, {
            standardVersionId: versionId.value,
            staleOnly: staleOnly.value,
            withoutOwner: withoutOwner.value,
        })
        clauseDetail.value = null
    } catch (e) {
        toast.showToast(t('common.error'), formatApiErrorMessage(e, t, 'errors.api'), 'error')
    } finally {
        loading.value = false
    }
}

async function openClause(clauseId: string) {
    try {
        clauseDetail.value = await fetchBinderClause(auth, clauseId)
    } catch (e) {
        toast.showToast(t('common.error'), formatApiErrorMessage(e, t, 'errors.api'), 'error')
    }
}

async function onSaveOwner(userId: string) {
    if (!clauseDetail.value) return
    savingOwner.value = true
    try {
        const owner = await putClauseOwner(auth, clauseDetail.value.clauseId, userId)
        clauseDetail.value = { ...clauseDetail.value, owner }
        await reload()
    } catch (e) {
        toast.showToast(t('common.error'), formatApiErrorMessage(e, t, 'errors.api'), 'error')
    } finally {
        savingOwner.value = false
    }
}

async function onAccept(linkId: string) {
    if (!clauseDetail.value) return
    try {
        await acceptBinderCandidate(auth, clauseDetail.value.clauseId, linkId)
        clauseDetail.value = await fetchBinderClause(auth, clauseDetail.value.clauseId)
        await reload()
    } catch (e) {
        toast.showToast(t('common.error'), formatApiErrorMessage(e, t, 'errors.api'), 'error')
    }
}

async function onDismiss(linkId: string) {
    if (!clauseDetail.value) return
    try {
        await dismissBinderCandidate(auth, clauseDetail.value.clauseId, linkId)
        clauseDetail.value = await fetchBinderClause(auth, clauseDetail.value.clauseId)
        await reload()
    } catch (e) {
        toast.showToast(t('common.error'), formatApiErrorMessage(e, t, 'errors.api'), 'error')
    }
}

async function onSaveSettings(months: number) {
    savingSettings.value = true
    try {
        await updateBinderSettings(auth, months)
        showSettings.value = false
        await reload()
    } catch (e) {
        toast.showToast(t('common.error'), formatApiErrorMessage(e, t, 'errors.api'), 'error')
    } finally {
        savingSettings.value = false
    }
}
</script>