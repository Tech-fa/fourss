<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs" />
        <main v-if="detail" class="pt-6 sm:px-2 2xl:px-8 space-y-6">
            <header class="rounded border bg-white p-4 space-y-3">
                <h1 class="text-lg font-semibold">{{ displayName }}</h1>
                <p v-if="detail.description" class="text-sm text-neutral-600">{{ detail.description }}</p>
                <p class="text-sm">{{ t(`inspections.kind.${detail.kind}`) }}</p>
                <div class="flex flex-wrap gap-2">
                    <Can subject="inspection_templates" :actions="['update']">
                        <AppButton
                            v-if="detail.published && !detail.draft"
                            type="button"
                            buttonStyle="primary"
                            test-id="inspection-start-draft"
                            @click="startDraft"
                        >
                            {{ t('inspections.detail.start_draft') }}
                        </AppButton>
                        <AppButton
                            v-if="detail.draft"
                            buttonStyle="secondary"
                            :href="`/check/inspections/templates/${detail.id}/builder`"
                            test-id="inspection-open-builder"
                        >
                            {{ t('inspections.detail.open_builder') }}
                        </AppButton>
                    </Can>
                    <Can subject="inspection_templates" :actions="['publish']">
                        <AppButton
                            v-if="detail.draft"
                            type="button"
                            buttonStyle="primary"
                            test-id="inspection-publish-draft"
                            @click="publish"
                        >
                            {{ t('inspections.detail.publish') }}
                        </AppButton>
                        <AppButton
                            v-if="detail.published"
                            type="button"
                            buttonStyle="secondary"
                            test-id="inspection-retire"
                            @click="retire"
                        >
                            {{ t('inspections.detail.retire') }}
                        </AppButton>
                    </Can>
                    <Can subject="inspection_templates" :actions="['create']">
                        <AppButton type="button" buttonStyle="secondary" test-id="inspection-copy" @click="copyTpl">
                            {{ t('inspections.templates.copy') }}
                        </AppButton>
                    </Can>
                </div>
            </header>

            <section class="rounded border bg-white p-4">
                <h2 class="font-medium mb-3">{{ t('inspections.detail.versions') }}</h2>
                <ul class="divide-y text-sm">
                    <li
                        v-for="v in detail.versions"
                        :key="v.id"
                        class="flex justify-between py-2 gap-2"
                    >
                        <span>
                            {{ t('inspections.detail.version_n', { n: v.versionNumber }) }}
                            — {{ t(`inspections.version_status.${v.status}`) }}
                        </span>
                        <AppButton
                            type="button"
                            buttonStyle="secondary"
                            :test-id="`inspection-version-view-${v.versionNumber}`"
                            @click="viewVersion(v.versionNumber)"
                        >
                            {{ t('inspections.detail.view_version') }}
                        </AppButton>
                    </li>
                </ul>
            </section>

            <section class="rounded border bg-white p-4 space-y-4">
                <h2 class="font-medium">{{ t('inspections.detail.scope') }}</h2>
                <form name="inspection-template-links" class="space-y-4" @submit.prevent="saveLinks">
                    <div>
                        <p class="text-sm font-medium mb-2">{{ t('inspections.detail.sites') }}</p>
                        <p class="text-xs text-neutral-500 mb-2">{{ t('inspections.detail.sites_hint') }}</p>
                        <ul class="space-y-2">
                            <li
                                v-for="(link, idx) in siteLinks"
                                :key="idx"
                                class="flex flex-wrap gap-2 items-end"
                            >
                                <Select2
                                    v-model="link.site"
                                    :values="sites"
                                    :display="(s: SiteSummary) => s?.name || ''"
                                    :placeholder="t('inspections.detail.site_placeholder')"
                                    test-id="inspection-link-site"
                                />
                                <Select2
                                    v-model="link.area"
                                    :values="link.site?.areas || []"
                                    :display="(a: { id: string; name: string }) => a?.name || ''"
                                    :placeholder="t('inspections.detail.area_placeholder')"
                                    test-id="inspection-link-area"
                                />
                                <AppButton type="button" buttonStyle="secondary" @click="siteLinks.splice(idx, 1)">
                                    {{ t('inspections.detail.remove_site') }}
                                </AppButton>
                            </li>
                        </ul>
                        <AppButton type="button" buttonStyle="secondary" class="mt-2" @click="addSiteLink">
                            {{ t('inspections.detail.add_site') }}
                        </AppButton>
                    </div>
                    <label class="block text-sm">
                        {{ t('inspections.detail.equipment_types') }}
                        <SearcheableMultiSelect
                            v-model="selectedEquipmentTypes"
                            :results="equipmentTypes"
                            :display="(e: EquipmentType) => e?.name || ''"
                            :placeholder="t('inspections.detail.equipment_placeholder')"
                            test-id="inspection-link-equipment"
                        />
                    </label>
                    <label class="block text-sm">
                        {{ t('inspections.detail.clauses') }}
                        <SearcheableApiMultiSelect
                            v-model="selectedClauses"
                            :results="clauseSearchResults"
                            :display="clauseDisplay"
                            :change-query="searchClauses"
                            :placeholder="t('inspections.detail.clauses_placeholder')"
                            test-id="inspection-link-clauses"
                        />
                    </label>
                    <Can subject="inspection_templates" :actions="['update']">
                        <AppButton type="submit" buttonStyle="primary" :loading="savingLinks" test-id="inspection-save-links">
                            {{ t('inspections.detail.save_links') }}
                        </AppButton>
                    </Can>
                </form>
            </section>

            <dialog v-if="versionView" open class="rounded-lg border p-4 bg-white max-w-3xl w-full max-h-[80vh] overflow-y-auto">
                <h3 class="font-medium mb-2">
                    {{ t('inspections.detail.version_n', { n: versionView.versionNumber }) }}
                </h3>
                <div v-for="section in versionView.sections" :key="section.id" class="mb-4">
                    <h4 class="font-medium">{{ section.title }}</h4>
                    <ul class="list-disc ps-5 text-sm">
                        <li v-for="item in section.items" :key="item.id">{{ item.prompt }}</li>
                    </ul>
                </div>
                <AppButton type="button" buttonStyle="secondary" class="mt-4" @click="versionView = null">
                    {{ t('inspections.detail.close') }}
                </AppButton>
            </dialog>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BreadCrums from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import Select2 from '../Select2.vue'
import SearcheableApiMultiSelect from '../SearcheableApiMultiSelect.vue'
import SearcheableMultiSelect from '../SearcheableMultiSelect.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import { getSiteOptions, type SiteSummary } from '@/components/sites/endpoints'
import { searchClauses as searchClausesApi, type PublicClause } from '@/components/standards/endpoints'
import {
    copyInspectionTemplate,
    getInspectionTemplate,
    getInspectionTemplateVersion,
    INSPECTION_ERROR_I18N_PREFIX,
    inspectionApiErrorBody,
    listEquipmentTypes,
    publishInspectionDraft,
    retireInspectionTemplate,
    startInspectionDraft,
    updateInspectionTemplateLinks,
    type EquipmentType,
    type InspectionTemplateDetail,
    type InspectionVersionDetail,
} from './endpoints'

type SiteLinkRow = { site: SiteSummary | null; area: { id: string; name: string } | null }

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const detail = ref<InspectionTemplateDetail | null>(null)
const versionView = ref<InspectionVersionDetail | null>(null)
const sites = ref<SiteSummary[]>([])
const equipmentTypes = ref<EquipmentType[]>([])
const siteLinks = ref<SiteLinkRow[]>([])
const selectedEquipmentTypes = ref<EquipmentType[]>([])
const selectedClauses = ref<PublicClause[]>([])
const clauseSearchResults = ref<PublicClause[]>([])
const savingLinks = ref(false)

const clauseDisplay = (c: PublicClause) => `${c.number} ${c.title}`

const displayName = computed(() => {
    const d = detail.value
    if (!d) return '…'
    if (d.isStarter && d.seedKey) {
        const key = `inspections.starter.${d.seedKey}`
        const translated = t(key)
        return translated === key ? d.name : translated
    }
    return d.name
})

const crumbs = computed(() => [
    { label: t('inspections.templates.breadcrumb'), path: '/check/inspections/templates' },
    { label: displayName.value, path: route.path },
])

async function searchClauses(query: string) {
    if (!query.trim()) {
        clauseSearchResults.value = []
        return
    }
    clauseSearchResults.value = await searchClausesApi(query, authStore)
}

async function load() {
    const id = String(route.params.id)
    try {
        detail.value = await getInspectionTemplate(authStore, id)
        sites.value = await getSiteOptions(authStore)
        equipmentTypes.value = await listEquipmentTypes(authStore)
        siteLinks.value = (detail.value.sites || []).map((s) => {
            const site = sites.value.find((x) => x.id === s.siteId) || null
            const area = site?.areas?.find((a) => a.id === s.siteAreaId) || null
            return { site, area }
        })
        selectedEquipmentTypes.value = equipmentTypes.value.filter((e) =>
            detail.value!.equipmentTypeIds.includes(e.id),
        )
        if (detail.value.clauseIds.length) {
            selectedClauses.value = await Promise.all(
                detail.value.clauseIds.map((id) =>
                    searchClausesApi(id, authStore, 1).then((r) => r[0]).catch(() => null),
                ),
            ).then((rows) => rows.filter(Boolean) as PublicClause[])
        } else {
            selectedClauses.value = []
        }
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(inspectionApiErrorBody(e), t, INSPECTION_ERROR_I18N_PREFIX) ||
                t('inspections.detail.toast_load_failed'),
            'error',
        )
    }
}

function addSiteLink() {
    siteLinks.value.push({ site: null, area: null })
}

async function saveLinks() {
    if (!detail.value) return
    savingLinks.value = true
    try {
        const sitesPayload = siteLinks.value
            .filter((r) => r.site)
            .map((r) => ({
                siteId: r.site!.id,
                siteAreaId: r.area?.id || null,
            }))
        detail.value = await updateInspectionTemplateLinks(authStore, detail.value.id, {
            sites: sitesPayload,
            equipmentTypeIds: selectedEquipmentTypes.value.map((e) => e.id),
            clauseIds: selectedClauses.value.map((c) => c.id),
        })
        toast.showToast(t('common.success'), t('inspections.detail.toast_links_saved'), 'success')
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(inspectionApiErrorBody(e), t, INSPECTION_ERROR_I18N_PREFIX) ||
                t('inspections.detail.toast_links_failed'),
            'error',
        )
    } finally {
        savingLinks.value = false
    }
}

async function startDraft() {
    if (!detail.value) return
    try {
        await startInspectionDraft(authStore, detail.value.id)
        toast.showToast(t('common.success'), t('inspections.detail.toast_draft_started'), 'success')
        await load()
        router.push(`/check/inspections/templates/${detail.value.id}/builder`)
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(inspectionApiErrorBody(e), t, INSPECTION_ERROR_I18N_PREFIX) ||
                t('inspections.detail.toast_draft_failed'),
            'error',
        )
    }
}

async function publish() {
    if (!detail.value) return
    try {
        detail.value = await publishInspectionDraft(authStore, detail.value.id)
        toast.showToast(t('common.success'), t('inspections.detail.toast_published'), 'success')
        await load()
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(inspectionApiErrorBody(e), t, INSPECTION_ERROR_I18N_PREFIX) ||
                t('inspections.detail.toast_publish_failed'),
            'error',
        )
    }
}

async function retire() {
    if (!detail.value) return
    try {
        detail.value = await retireInspectionTemplate(authStore, detail.value.id)
        toast.showToast(t('common.success'), t('inspections.detail.toast_retired'), 'success')
        await load()
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(inspectionApiErrorBody(e), t, INSPECTION_ERROR_I18N_PREFIX) ||
                t('inspections.detail.toast_retire_failed'),
            'error',
        )
    }
}

async function copyTpl() {
    if (!detail.value) return
    try {
        const copy = await copyInspectionTemplate(authStore, detail.value.id)
        toast.showToast(t('common.success'), t('inspections.templates.toast_copied'), 'success')
        router.push(`/check/inspections/templates/${copy.id}`)
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(inspectionApiErrorBody(e), t, INSPECTION_ERROR_I18N_PREFIX) ||
                t('inspections.templates.toast_copy_failed'),
            'error',
        )
    }
}

async function viewVersion(versionNumber: number) {
    if (!detail.value) return
    try {
        versionView.value = await getInspectionTemplateVersion(
            authStore,
            detail.value.id,
            versionNumber,
        )
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(inspectionApiErrorBody(e), t, INSPECTION_ERROR_I18N_PREFIX) ||
                t('inspections.detail.toast_version_failed'),
            'error',
        )
    }
}

onMounted(load)
</script>