<template>
    <BreadCrums :crumbs="crumbs" />
    <main id="main-content" class="p-6">
        <div v-if="loading" class="text-sm text-neutral-500">{{ t('common.loading') }}</div>
        <form
            v-else
            name="psy-template-form"
            class="max-w-3xl space-y-6 rounded-lg border border-neutral-200 bg-white p-6"
            @submit.prevent="save"
        >
            <h1 class="text-xl text-neutral-900">{{ t('psychosocial_surveys.templates.edit_title') }}</h1>
            <label class="block text-sm text-neutral-700">
                {{ t('psychosocial_surveys.templates.field_name') }}
                <input
                    v-model="name"
                    name="name"
                    type="text"
                    required
                    class="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
                />
            </label>
            <label class="block text-sm text-neutral-700">
                {{ t('psychosocial_surveys.templates.field_description') }}
                <textarea
                    v-model="description"
                    name="description"
                    rows="2"
                    class="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
                />
            </label>

            <section v-for="(dim, di) in dimensions" :key="di" class="space-y-3 rounded-md border border-neutral-100 p-4">
                <h2 class="text-sm font-semibold text-neutral-800">
                    {{ t('psychosocial_surveys.templates.dimension_heading', { n: di + 1 }) }}
                </h2>
                <label class="block text-sm">
                    {{ t('psychosocial_surveys.templates.field_dimension_name') }}
                    <input
                        v-model="dim.name"
                        :name="`dimension-${di}-name`"
                        type="text"
                        required
                        class="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
                    />
                </label>
                <label class="block text-sm">
                    {{ t('psychosocial_surveys.templates.field_dimension_code') }}
                    <input
                        v-model="dim.code"
                        :name="`dimension-${di}-code`"
                        type="text"
                        required
                        class="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
                    />
                </label>
                <div>
                    <label class="block text-sm mb-1">{{ t('psychosocial_surveys.templates.field_hazard_type') }}</label>
                    <Select2
                        v-model="dim.selectedHazardType"
                        :values="hazardTypeOptions"
                        :placeholder="t('psychosocial_surveys.templates.placeholder_hazard_type')"
                        :display="(v: HazardType) => v?.name || ''"
                    />
                </div>
                <label class="block text-sm">
                    {{ t('psychosocial_surveys.templates.field_threshold') }}
                    <input
                        v-model.number="dim.adverseThreshold"
                        :name="`dimension-${di}-threshold`"
                        type="number"
                        min="0"
                        max="100"
                        required
                        class="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
                    />
                </label>
                <div class="space-y-2">
                    <p class="text-sm font-medium text-neutral-700">
                        {{ t('psychosocial_surveys.templates.questions') }}
                    </p>
                    <div
                        v-for="(q, qi) in dim.questions"
                        :key="qi"
                        class="space-y-2 rounded border border-dashed border-neutral-200 p-3"
                    >
                        <label class="block text-sm">
                            {{ t('psychosocial_surveys.templates.field_question_code') }}
                            <input
                                v-model="q.code"
                                :name="`dimension-${di}-q-${qi}-code`"
                                type="text"
                                required
                                class="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
                            />
                        </label>
                        <label class="block text-sm">
                            {{ t('psychosocial_surveys.templates.field_question_text') }}
                            <textarea
                                v-model="q.text"
                                :name="`dimension-${di}-q-${qi}-text`"
                                rows="2"
                                required
                                class="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
                            />
                        </label>
                        <label class="inline-flex items-center gap-2 text-sm">
                            <input
                                v-model="q.reverse"
                                :name="`dimension-${di}-q-${qi}-reverse`"
                                type="checkbox"
                            />
                            {{ t('psychosocial_surveys.templates.field_reverse') }}
                        </label>
                    </div>
                    <AppButton button-style="secondary" type="button" @click="addQuestion(dim)">
                        {{ t('psychosocial_surveys.templates.add_question') }}
                    </AppButton>
                </div>
            </section>
            <AppButton button-style="secondary" type="button" @click="addDimension">
                {{ t('psychosocial_surveys.templates.add_dimension') }}
            </AppButton>

            <Can subject="psychosocial_surveys" :actions="['update', 'create']">
                <AppButton button-style="primary" type="submit" :loading="saving">
                    {{ t('common.save') }}
                </AppButton>
            </Can>
        </form>
    </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BreadCrums from '@/components/breadCrums.vue'
import AppButton from '@/components/AppButton.vue'
import Can from '@/components/Can.vue'
import Select2 from '@/components/Select2.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import { getHazardTypes, type HazardType } from '@/components/hazards/endpoints'
import {
    PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX,
    createPsyTemplate,
    getPsyTemplate,
    updatePsyTemplate,
    type CreatePsyTemplatePayload,
    type PsyDimension,
} from './endpoints'
import {
    PSYCHOSOCIAL_SURVEYS_LIST_PATH,
    PSYCHOSOCIAL_TEMPLATES_PATH,
    psychosocialTemplatePath,
} from './routes'

type EditableDimension = PsyDimension & { selectedHazardType: HazardType | null }

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToast()

const templateId = computed(() => route.params.id as string)
const isNew = computed(() => templateId.value === 'new')
const loading = ref(true)
const saving = ref(false)
const name = ref('')
const description = ref('')
const dimensions = ref<EditableDimension[]>([])
const hazardTypeOptions = ref<HazardType[]>([])

const crumbs = computed(() => [
    {
        name: t('psychosocial_surveys.surveys.title'),
        path: PSYCHOSOCIAL_SURVEYS_LIST_PATH,
        icon: 'fa-solid fa-comments',
    },
    {
        name: t('psychosocial_surveys.templates.title'),
        path: PSYCHOSOCIAL_TEMPLATES_PATH,
        icon: 'fa-solid fa-list',
    },
    {
        name: name.value || templateId.value,
        path: psychosocialTemplatePath(templateId.value),
        icon: 'fa-solid fa-pen',
    },
])

function addQuestion(dim: EditableDimension) {
    dim.questions.push({ code: '', text: '', reverse: false })
}

function addDimension() {
    const fallbackType = hazardTypeOptions.value[0]?.id || ''
    dimensions.value.push({
        code: '',
        name: '',
        hazardTypeId: fallbackType,
        selectedHazardType: hazardTypeOptions.value.find((h) => h.id === fallbackType) || null,
        adverseThreshold: 60,
        questions: [{ code: '', text: '', reverse: false }],
    })
}

function buildPayload(): CreatePsyTemplatePayload {
    return {
        name: name.value.trim(),
        description: description.value.trim() || undefined,
        dimensions: dimensions.value.map((d, di) => ({
            code: d.code,
            name: d.name,
            hazardTypeId: d.selectedHazardType?.id || d.hazardTypeId,
            adverseThreshold: d.adverseThreshold,
            sortOrder: di,
            questions: d.questions.map((q, qi) => ({
                code: q.code,
                text: q.text,
                reverse: q.reverse,
                sortOrder: qi,
            })),
        })),
    }
}

async function save() {
    saving.value = true
    try {
        if (isNew.value) {
            const { id } = await createPsyTemplate(buildPayload(), auth)
            toast.showToast(t('common.success'), t('psychosocial_surveys.templates.saved'), 'success')
            router.push(psychosocialTemplatePath(id))
            return
        }
        await updatePsyTemplate(templateId.value, buildPayload(), auth)
        toast.showToast(t('common.success'), t('psychosocial_surveys.templates.saved'), 'success')
        router.push(PSYCHOSOCIAL_TEMPLATES_PATH)
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX) ||
                t('psychosocial_surveys.templates.save_error'),
            'error',
        )
    } finally {
        saving.value = false
    }
}

onMounted(async () => {
    try {
        const types = await getHazardTypes(auth, { perPage: 200 })
        hazardTypeOptions.value = types.data || []
        if (isNew.value) {
            addDimension()
            loading.value = false
            return
        }
        const tpl = await getPsyTemplate(templateId.value, auth)
        name.value = tpl.name
        description.value = tpl.description || ''
        dimensions.value = tpl.dimensions.map((d) => ({
            ...d,
            selectedHazardType:
                hazardTypeOptions.value.find((h) => h.id === d.hazardTypeId) ||
                d.hazardType ||
                null,
        }))
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX) ||
                t('psychosocial_surveys.templates.load_error'),
            'error',
        )
    } finally {
        loading.value = false
    }
})
</script>