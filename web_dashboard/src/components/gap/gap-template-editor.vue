<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs" />
        <main v-if="template" class="pt-6 sm:px-2 2xl:px-8 space-y-6">
            <header class="rounded border bg-white p-4 space-y-2">
                <h1 class="text-lg font-semibold">{{ template.name }}</h1>
                <p class="text-sm">{{ t(`gap.template_status.${template.status}`) }}</p>
                <div class="flex flex-wrap gap-4 items-end">
                    <p class="text-sm">
                        {{ t('gap.editor.scale') }}:
                        <Select2
                            v-model="selectedScale"
                            :values="scales"
                            :disabled="template.builtIn || template.status !== 'draft'"
                            :display="(s?: GapScale) => s?.name || ''"
                            :placeholder="t('gap.editor.scale_placeholder')"
                            test-id="gap-editor-scale"
                        />
                    </p>
                    <label class="flex items-center gap-2 text-sm">
                        <input v-model="template.twoPart" type="checkbox" :disabled="template.builtIn" />
                        {{ t('gap.editor.two_part') }}
                    </label>
                </div>
            </header>

            <section class="rounded border bg-white p-4">
                <h2 class="font-medium mb-3">{{ t('gap.editor.questions') }}</h2>
                <ul class="space-y-2 text-sm">
                    <li v-for="q in questions" :key="q.id" class="border-b pb-2">
                        {{ q.text }}
                    </li>
                </ul>
            </section>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import BreadCrums from '../breadCrums.vue'
import Select2 from '../Select2.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    GAP_ERROR_I18N_PREFIX,
    gapApiErrorBody,
    getGapTemplate,
    listGapQuestions,
    listGapScales,
    type GapQuestion,
    type GapScale,
    type GapTemplate,
} from './endpoints'

const { t } = useI18n()
const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()

const template = ref<GapTemplate | null>(null)
const questions = ref<GapQuestion[]>([])
const scales = ref<GapScale[]>([])
const selectedScale = ref<GapScale | null>(null)

const crumbs = computed(() => [
    { label: t('gap.templates.breadcrumb'), path: '/check/gap-assessments/templates' },
    { label: template.value?.name || '…', path: route.path },
])

onMounted(async () => {
    try {
        const id = String(route.params.id)
        template.value = await getGapTemplate(authStore, id)
        questions.value = await listGapQuestions(authStore, id)
        scales.value = await listGapScales(authStore)
        selectedScale.value = scales.value.find((s) => s.id === template.value?.scaleId) || null
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(gapApiErrorBody(e), t, GAP_ERROR_I18N_PREFIX) || t('gap.editor.toast_load_failed'),
            'error',
        )
    }
})
</script>