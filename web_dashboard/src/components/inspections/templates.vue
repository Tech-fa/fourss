<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs">
            <Can subject="inspection_templates" :actions="['create']">
                <IconTooltipButton
                    buttonStyle="secondary"
                    href="/check/inspections/settings"
                    test-id="inspection-settings-link"
                    :text="t('inspections.templates.settings_link')"
                    iconClass="fa-solid fa-gear"
                />
            </Can>
        </BreadCrums>
        <main class="pt-6 sm:px-2 2xl:px-8 space-y-4">
            <form
                name="inspection-template-filters"
                class="flex flex-wrap gap-3 items-end rounded-lg border bg-white p-4"
                @submit.prevent="load"
            >
                <label class="text-sm space-y-1">
                    <span class="font-medium">{{ t('inspections.templates.search') }}</span>
                    <input
                        v-model="search"
                        type="search"
                        class="block rounded border px-2 py-1"
                        test-id="inspection-template-search"
                    />
                </label>
                <label class="text-sm space-y-1">
                    <span class="font-medium">{{ t('inspections.templates.kind') }}</span>
                    <Select2
                        v-model="kindFilter"
                        :values="kindOptions"
                        :display="(k: KindOpt) => k.label"
                        :placeholder="t('inspections.templates.all_kinds')"
                        test-id="inspection-template-kind-filter"
                    />
                </label>
                <AppButton type="submit" buttonStyle="secondary" test-id="inspection-template-filter-apply">
                    {{ t('inspections.templates.apply_filters') }}
                </AppButton>
            </form>
            <ul class="divide-y rounded-lg border bg-white">
                <li
                    v-for="tpl in templates"
                    :key="tpl.id"
                    class="flex items-center justify-between gap-4 px-4 py-3"
                    :test-id="`inspection-template-row-${tpl.id}`"
                >
                    <div>
                        <p class="font-medium">{{ displayName(tpl) }}</p>
                        <p class="text-xs text-neutral-500">
                            {{ t(`inspections.kind.${tpl.kind}`) }}
                            <span v-if="tpl.publishedVersionNumber">
                                · {{ t('inspections.templates.published_v', { n: tpl.publishedVersionNumber }) }}
                            </span>
                            <span v-if="tpl.draftVersionNumber">
                                · {{ t('inspections.templates.draft_v', { n: tpl.draftVersionNumber }) }}
                            </span>
                        </p>
                    </div>
                    <div class="flex gap-2 shrink-0">
                        <AppButton
                            buttonStyle="secondary"
                            :href="`/check/inspections/templates/${tpl.id}`"
                            test-id="inspection-template-open"
                        >
                            {{ t('inspections.templates.open') }}
                        </AppButton>
                        <AppButton
                            v-if="tpl.isStarter"
                            type="button"
                            buttonStyle="secondary"
                            test-id="inspection-template-copy"
                            @click="copyStarter(tpl.id)"
                        >
                            {{ t('inspections.templates.copy') }}
                        </AppButton>
                    </div>
                </li>
            </ul>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import BreadCrums from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import IconTooltipButton from '../IconTooltipButton.vue'
import Select2 from '../Select2.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    copyInspectionTemplate,
    INSPECTION_ERROR_I18N_PREFIX,
    inspectionApiErrorBody,
    listInspectionTemplates,
    type InspectionTemplateKind,
    type InspectionTemplateListItem,
} from './endpoints'

type KindOpt = { id: InspectionTemplateKind | ''; label: string }

const { t } = useI18n()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const templates = ref<InspectionTemplateListItem[]>([])
const search = ref('')
const kindFilter = ref<KindOpt | null>(null)

const kindOptions = computed<KindOpt[]>(() => [
    { id: '', label: t('inspections.templates.all_kinds') },
    ...(
        [
            'general',
            'jhsc_monthly',
            'equipment',
            'ppe',
            'emergency_equipment',
            'other',
        ] as InspectionTemplateKind[]
    ).map((id) => ({ id, label: t(`inspections.kind.${id}`) })),
])

const crumbs = computed(() => [
    { label: t('inspections.templates.breadcrumb'), path: '/check/inspections/templates' },
])

function displayName(tpl: InspectionTemplateListItem) {
    if (tpl.isStarter && tpl.seedKey) {
        const key = `inspections.starter.${tpl.seedKey}`
        const translated = t(key)
        return translated === key ? tpl.name : translated
    }
    return tpl.name
}

async function load() {
    try {
        templates.value = await listInspectionTemplates(authStore, {
            search: search.value.trim() || undefined,
            kind: kindFilter.value?.id || undefined,
        })
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(inspectionApiErrorBody(e), t, INSPECTION_ERROR_I18N_PREFIX) ||
                t('inspections.templates.toast_load_failed'),
            'error',
        )
    }
}

async function copyStarter(id: string) {
    try {
        const copy = await copyInspectionTemplate(authStore, id)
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

onMounted(load)
</script>