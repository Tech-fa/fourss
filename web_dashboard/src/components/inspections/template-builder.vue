<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs" />
        <main class="pt-6 sm:px-2 2xl:px-8 space-y-4">
            <p v-if="!draftReady" class="text-sm">{{ t('inspections.builder.no_draft') }}</p>
            <template v-else>
                <div class="flex justify-end gap-2">
                    <AppButton
                        type="button"
                        buttonStyle="primary"
                        :loading="saving"
                        test-id="inspection-builder-save"
                        @click="save"
                    >
                        {{ t('inspections.builder.save') }}
                    </AppButton>
                </div>
                <div class="grid lg:grid-cols-2 gap-4">
                    <section class="rounded border bg-white p-4 space-y-3">
                        <div class="flex justify-between items-center">
                            <h2 class="font-medium">{{ t('inspections.builder.sections') }}</h2>
                            <AppButton type="button" buttonStyle="secondary" test-id="inspection-add-section" @click="addSection">
                                {{ t('inspections.builder.add_section') }}
                            </AppButton>
                        </div>
                        <div
                            v-for="(section, sIdx) in sections"
                            :key="section.key"
                            class="border rounded p-3 space-y-2"
                            :test-id="`inspection-section-${sIdx}`"
                        >
                            <input
                                v-model="section.title"
                                class="w-full rounded border px-2 py-1 font-medium"
                                :placeholder="t('inspections.builder.section_title')"
                            />
                            <div class="flex gap-1">
                                <AppButton type="button" buttonStyle="secondary" @click="moveSection(sIdx, -1)">↑</AppButton>
                                <AppButton type="button" buttonStyle="secondary" @click="moveSection(sIdx, 1)">↓</AppButton>
                                <AppButton type="button" buttonStyle="secondary" @click="removeSection(sIdx)">
                                    {{ t('inspections.builder.remove_section') }}
                                </AppButton>
                            </div>
                            <ul class="space-y-1">
                                <li
                                    v-for="(item, iIdx) in section.items"
                                    :key="item.key"
                                    class="flex gap-2 items-center"
                                >
                                    <button
                                        type="button"
                                        class="text-sm text-teal-700 truncate flex-1 text-start"
                                        :class="{ 'font-semibold': selected?.key === item.key }"
                                        :test-id="`inspection-item-select-${sIdx}-${iIdx}`"
                                        @click="selectItem(section, item)"
                                    >
                                        {{ item.prompt || t('inspections.builder.untitled_item') }}
                                    </button>
                                    <AppButton type="button" buttonStyle="secondary" @click="moveItem(section, iIdx, -1)">↑</AppButton>
                                    <AppButton type="button" buttonStyle="secondary" @click="moveItem(section, iIdx, 1)">↓</AppButton>
                                </li>
                            </ul>
                            <AppButton type="button" buttonStyle="secondary" @click="addItem(section)">
                                {{ t('inspections.builder.add_item') }}
                            </AppButton>
                        </div>
                    </section>

                    <section
                        v-if="selected"
                        class="rounded border bg-white p-4 space-y-3"
                        test-id="inspection-item-editor"
                    >
                        <h2 class="font-medium">{{ t('inspections.builder.item_settings') }}</h2>
                        <label class="block text-sm">
                            {{ t('inspections.builder.prompt') }}
                            <textarea v-model="selected.prompt" rows="2" class="mt-1 w-full rounded border px-2 py-1" />
                        </label>
                        <label class="block text-sm">
                            {{ t('inspections.builder.guidance') }}
                            <textarea v-model="selected.guidance" rows="3" class="mt-1 w-full rounded border px-2 py-1" />
                        </label>
                        <label class="block text-sm">
                            {{ t('inspections.builder.answer_type') }}
                            <Select2
                                v-model="selectedAnswerType"
                                :values="answerTypeOptions"
                                :display="(o: AnswerOpt) => o.label"
                                :placeholder="t('inspections.builder.answer_type')"
                                test-id="inspection-answer-type"
                            />
                        </label>
                        <label class="flex items-center gap-2 text-sm">
                            <input v-model="selected.required" type="checkbox" test-id="inspection-item-required" />
                            {{ t('inspections.builder.required') }}
                        </label>
                        <template v-if="selected.answerType === 'number'">
                            <label class="block text-sm">
                                {{ t('inspections.builder.unit') }}
                                <input v-model="selected.unit" class="mt-1 w-full rounded border px-2 py-1" />
                            </label>
                            <div class="grid grid-cols-2 gap-2">
                                <label class="text-sm">
                                    {{ t('inspections.builder.min') }}
                                    <input v-model.number="selected.minValue" type="number" class="mt-1 w-full rounded border px-2 py-1" />
                                </label>
                                <label class="text-sm">
                                    {{ t('inspections.builder.max') }}
                                    <input v-model.number="selected.maxValue" type="number" class="mt-1 w-full rounded border px-2 py-1" />
                                </label>
                            </div>
                        </template>
                        <label class="block text-sm">
                            {{ t('inspections.builder.hazard_type') }}
                            <Select2
                                v-model="selectedHazardType"
                                :values="hazardTypeOptions"
                                :display="(h: HazardOpt) => h.label"
                                :placeholder="t('inspections.builder.hazard_placeholder')"
                                test-id="inspection-hazard-type"
                            />
                        </label>
                        <label class="block text-sm">
                            {{ t('inspections.builder.legal_reference') }}
                            <input v-model="selected.legalReference" class="mt-1 w-full rounded border px-2 py-1" />
                        </label>
                        <LegalRequirementsPanel
                            v-if="selected.id"
                            record-type="inspection_template_item"
                            :record-id="selected.id"
                            :can-edit="true"
                        />
                    </section>
                </div>
            </template>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import BreadCrums from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import Select2 from '../Select2.vue'
import LegalRequirementsPanel from '@/components/legal-register/LegalRequirementsPanel.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import { getHazardTypes } from '@/components/hazards/endpoints'
import { flattenHazardTypesForSelect } from '@/components/hazards/hazard-type-utils'
import {
    getInspectionTemplate,
    INSPECTION_ERROR_I18N_PREFIX,
    inspectionApiErrorBody,
    updateInspectionDraft,
    type DraftSectionPayload,
    type InspectionItemAnswerType,
} from './endpoints'
import { validateDraftSections } from './inspection-draft-validation'

type AnswerOpt = { id: InspectionItemAnswerType; label: string }
type HazardOpt = { id: string; label: string }
type ItemDraft = {
    key: string
    id?: string
    prompt: string
    guidance: string
    answerType: InspectionItemAnswerType
    required: boolean
    unit: string
    minValue: number | null
    maxValue: number | null
    hazardTypeId: string | null
    legalReference: string
}
type SectionDraft = { key: string; id?: string; title: string; description: string; items: ItemDraft[] }

const { t } = useI18n()
const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()

const templateName = ref('')
const sections = ref<SectionDraft[]>([])
const selected = ref<ItemDraft | null>(null)
const draftReady = ref(false)
const saving = ref(false)
const hazardTypeOptions = ref<HazardOpt[]>([])

const answerTypeOptions = computed<AnswerOpt[]>(() =>
    (['ok_deficient_na', 'number', 'text', 'photo', 'signature'] as InspectionItemAnswerType[]).map(
        (id) => ({ id, label: t(`inspections.answer_type.${id}`) }),
    ),
)

const selectedAnswerType = computed({
    get: () => answerTypeOptions.value.find((o) => o.id === selected.value?.answerType) || null,
    set: (opt: AnswerOpt | null) => {
        if (selected.value && opt) selected.value.answerType = opt.id
    },
})

const selectedHazardType = computed({
    get: () =>
        hazardTypeOptions.value.find((h) => h.id === selected.value?.hazardTypeId) || null,
    set: (opt: HazardOpt | null) => {
        if (selected.value) selected.value.hazardTypeId = opt?.id || null
    },
})

const crumbs = computed(() => [
    { label: t('inspections.templates.breadcrumb'), path: '/check/inspections/templates' },
    {
        label: templateName.value || '…',
        path: `/check/inspections/templates/${route.params.id}`,
    },
    { label: t('inspections.builder.breadcrumb'), path: route.path },
])

function newKey() {
    return `k-${Math.random().toString(36).slice(2, 9)}`
}

function buildPayload(): DraftSectionPayload[] {
    return sections.value.map((section, sIdx) => ({
        id: section.id,
        title: section.title.trim() || t('inspections.builder.section_title'),
        description: section.description || null,
        sortOrder: sIdx,
        items: section.items.map((item, iIdx) => ({
            id: item.id,
            prompt: item.prompt,
            guidance: item.guidance || null,
            answerType: item.answerType,
            required: item.required,
            unit: item.unit || null,
            minValue: item.minValue,
            maxValue: item.maxValue,
            hazardTypeId: item.hazardTypeId,
            legalReference: item.legalReference || null,
            sortOrder: iIdx,
        })),
    }))
}

function selectItem(section: SectionDraft, item: ItemDraft) {
    void section
    selected.value = item
}

function addSection() {
    sections.value.push({ key: newKey(), title: '', description: '', items: [] })
}

function removeSection(idx: number) {
    sections.value.splice(idx, 1)
    selected.value = null
}

function moveSection(idx: number, delta: number) {
    const next = idx + delta
    if (next < 0 || next >= sections.value.length) return
    const row = sections.value.splice(idx, 1)[0]
    sections.value.splice(next, 0, row)
}

function addItem(section: SectionDraft) {
    const item: ItemDraft = {
        key: newKey(),
        prompt: '',
        guidance: '',
        answerType: 'ok_deficient_na',
        required: true,
        unit: '',
        minValue: null,
        maxValue: null,
        hazardTypeId: null,
        legalReference: '',
    }
    section.items.push(item)
    selected.value = item
}

function moveItem(section: SectionDraft, idx: number, delta: number) {
    const next = idx + delta
    if (next < 0 || next >= section.items.length) return
    const row = section.items.splice(idx, 1)[0]
    section.items.splice(next, 0, row)
}

async function save() {
    const payload = buildPayload()
    const err = validateDraftSections(
        payload.map((s) => ({
            sortOrder: s.sortOrder,
            items: s.items.map((i) => ({
                answerType: i.answerType,
                minValue: i.minValue,
                maxValue: i.maxValue,
                sortOrder: i.sortOrder,
            })),
        })),
    )
    if (err) {
        toast.showToast(
            t('common.error'),
            t(`${INSPECTION_ERROR_I18N_PREFIX}.${err}`),
            'error',
        )
        return
    }
    saving.value = true
    try {
        const version = await updateInspectionDraft(authStore, String(route.params.id), payload)
        sections.value = version.sections.map((s) => ({
            key: s.id,
            id: s.id,
            title: s.title,
            description: s.description || '',
            items: s.items.map((i) => ({
                key: i.id,
                id: i.id,
                prompt: i.prompt,
                guidance: i.guidance || '',
                answerType: i.answerType,
                required: i.required,
                unit: i.unit || '',
                minValue: i.minValue,
                maxValue: i.maxValue,
                hazardTypeId: i.hazardTypeId,
                legalReference: i.legalReference || '',
            })),
        }))
        toast.showToast(t('common.success'), t('inspections.builder.toast_saved'), 'success')
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(inspectionApiErrorBody(e), t, INSPECTION_ERROR_I18N_PREFIX) ||
                t('inspections.builder.toast_save_failed'),
            'error',
        )
    } finally {
        saving.value = false
    }
}

async function load() {
    const id = String(route.params.id)
    try {
        const types = await getHazardTypes(authStore)
        hazardTypeOptions.value = flattenHazardTypesForSelect(types?.data || []).map((h) => ({
            id: h.id,
            label: h.label,
        }))
        const detail = await getInspectionTemplate(authStore, id)
        templateName.value = detail.name
        if (!detail.draft) {
            draftReady.value = false
            return
        }
        draftReady.value = true
        sections.value = detail.draft.sections.map((s) => ({
            key: s.id,
            id: s.id,
            title: s.title,
            description: s.description || '',
            items: s.items.map((i) => ({
                key: i.id,
                id: i.id,
                prompt: i.prompt,
                guidance: i.guidance || '',
                answerType: i.answerType,
                required: i.required,
                unit: i.unit || '',
                minValue: i.minValue,
                maxValue: i.maxValue,
                hazardTypeId: i.hazardTypeId,
                legalReference: i.legalReference || '',
            })),
        }))
        const itemId = route.query.item as string | undefined
        if (itemId) {
            for (const section of sections.value) {
                const found = section.items.find((i) => i.id === itemId)
                if (found) {
                    selected.value = found
                    break
                }
            }
        }
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(inspectionApiErrorBody(e), t, INSPECTION_ERROR_I18N_PREFIX) ||
                t('inspections.builder.toast_load_failed'),
            'error',
        )
    }
}

watch(
    () => route.query.item,
    () => load(),
)

onMounted(load)
</script>