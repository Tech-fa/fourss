<template>
    <Breadcrumb :crumbs="breadcrumbCrumbs" />
    <main id="main-content" class="p-6 grid gap-6 lg:grid-cols-2">
        <div v-if="loading" class="col-span-2 flex justify-center py-16">
            <Spinner width="3" />
        </div>
        <template v-else>
            <section class="rounded-lg border border-neutral-200 bg-white p-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <h1 class="text-lg font-semibold">{{ versionLabel }}</h1>
                    <Can
                        v-if="versionKey === 'cor-2020'"
                        subject="standard_library"
                        :actions="['create']"
                    >
                        <AppButton buttonStyle="primary" type="button" @click="showCorImport = true">
                            {{ t('standardsLibrary.corImport.open_button') }}
                        </AppButton>
                    </Can>
                </div>
                <ClauseTree class="mt-4" :clauses="clauses" @select="openClause" />
            </section>
            <ClauseDrawer
                :clause="activeClause"
                :saving-licensed="savingLicensed"
                @edit-applicability="showApplicability = true"
                @save-licensed="saveLicensed"
            />
        </template>
        <ApplicabilityDialog
            :open="showApplicability"
            :clause-number="activeClause?.number ?? ''"
            :initial-applicable="activeClause?.applicable !== false"
            :saving="savingApplicability"
            @close="showApplicability = false"
            @save="saveApplicability"
        />
        <CorImportDialog
            :open="showCorImport"
            @close="showCorImport = false"
            @imported="onCorImported"
        />
    </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import Breadcrumb from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import Spinner from '../Spinner.vue'
import ApplicabilityDialog from './applicability-dialog.vue'
import CorImportDialog from './cor-import-dialog.vue'
import ClauseDrawer from './clause-drawer.vue'
import ClauseTree from './ClauseTree.vue'
import {
    fetchClause,
    fetchStandardsLibrary,
    fetchVersionClauses,
    setClauseApplicability,
    setClauseLicensedText,
    type PublicClause
} from './endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'

const { t } = useI18n()
const route = useRoute()
const auth = useAuthStore()
const toast = useToast()

const loading = ref(true)
const clauses = ref<PublicClause[]>([])
const versionLabel = ref('')
const versionKey = ref('')
const activeClause = ref<PublicClause | null>(null)
const showCorImport = ref(false)
const showApplicability = ref(false)
const savingApplicability = ref(false)
const savingLicensed = ref(false)

const versionId = computed(() => String(route.params.versionId ?? ''))

const breadcrumbCrumbs = computed(() => [
    { name: t('nav.standards'), path: '/plan/standards', icon: 'fa-solid fa-certificate' },
    { name: t('standardsLibrary.library.title'), path: '/plan/standards/library' },
    {
        name: t('standardsLibrary.version.title'),
        path: `/plan/standards/library/${versionId.value}`
    }
])

const load = async () => {
    loading.value = true
    try {
        const [library, tree] = await Promise.all([
            fetchStandardsLibrary(auth),
            fetchVersionClauses(versionId.value, auth)
        ])
        clauses.value = tree
        const version =
            library
                .flatMap((standard) => standard.versions)
                .find((item) => item.id === versionId.value) ?? null
        versionLabel.value = version?.label ?? ''
        versionKey.value = version?.key ?? ''
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.standard')
        toast.showToast(t('common.error'), raw, 'error')
    } finally {
        loading.value = false
    }
}

const openClause = async (clauseId: string) => {
    try {
        activeClause.value = await fetchClause(clauseId, auth)
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.standard')
        toast.showToast(t('common.error'), raw, 'error')
    }
}

const saveApplicability = async (body: { applicable: boolean; justification?: string }) => {
    if (!activeClause.value) return
    savingApplicability.value = true
    try {
        await setClauseApplicability(activeClause.value.id, body, auth)
        await load()
        activeClause.value = await fetchClause(activeClause.value.id, auth)
        showApplicability.value = false
        toast.showToast(t('common.success'), t('standardsLibrary.applicability.saved'), 'success')
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.standard')
        toast.showToast(t('common.error'), raw, 'error')
    } finally {
        savingApplicability.value = false
    }
}

const saveLicensed = async (text: string | null) => {
    if (!activeClause.value) return
    savingLicensed.value = true
    try {
        await setClauseLicensedText(activeClause.value.id, { licensedText: text }, auth)
        activeClause.value = await fetchClause(activeClause.value.id, auth)
        toast.showToast(t('common.success'), t('standardsLibrary.drawer.licensed_saved'), 'success')
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.standard')
        toast.showToast(t('common.error'), raw, 'error')
    } finally {
        savingLicensed.value = false
    }
}

const onCorImported = async () => {
    await load()
}

onMounted(load)
</script>