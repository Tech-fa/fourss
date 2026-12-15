<template>
    <div id="psy-templates" class="min-h-screen">
        <BreadCrums :crumbs="crumbs" />
        <main id="main-content" class="pt-6 sm:px-2 2xl:px-8 space-y-4">
            <div class="flex justify-end">
                <Can subject="psychosocial_surveys" :actions="['create']">
                    <IconTooltipButton
                        button-style="secondary"
                        href="/plan/psychosocial-surveys/templates/new"
                        test-id="psy-template-create"
                        :text="t('psychosocial_surveys.templates.add_button')"
                        icon-class="fa-solid fa-plus"
                    />
                </Can>
            </div>
            <ul class="bg-white border border-neutral-200 rounded-lg divide-y">
                <li
                    v-for="tpl in templates"
                    :key="tpl.id"
                    class="px-4 py-3 flex justify-between items-center"
                >
                    <div>
                        <p class="font-medium text-neutral-900">{{ tpl.name }}</p>
                        <p v-if="tpl.description" class="text-sm text-neutral-500">{{ tpl.description }}</p>
                    </div>
                    <div class="flex gap-3">
                        <router-link
                            :to="`/plan/psychosocial-surveys/templates/${tpl.id}`"
                            class="text-primary-700 text-sm hover:underline"
                        >
                            {{ t('common.edit') }}
                        </router-link>
                        <Can subject="psychosocial_surveys" :actions="['create']">
                            <button
                                type="button"
                                class="text-primary-700 text-sm hover:underline"
                                :aria-label="t('psychosocial_surveys.templates.copy_button', { name: tpl.name })"
                                @click="copyTemplate(tpl.id)"
                            >
                                {{ t('psychosocial_surveys.templates.copy_button_short') }}
                            </button>
                        </Can>
                    </div>
                </li>
                <li v-if="!templates.length && !loading" class="px-4 py-8 text-center text-neutral-500">
                    {{ t('psychosocial_surveys.templates.empty') }}
                </li>
            </ul>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BreadCrums from '../breadCrums.vue'
import Can from '../Can.vue'
import IconTooltipButton from '../IconTooltipButton.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { useRouter } from 'vue-router'
import {
    copyPsyTemplate,
    formatPsySurveyError,
    listPsyTemplates,
    type PsyTemplateSummary
} from './endpoints'

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const router = useRouter()

const templates = ref<PsyTemplateSummary[]>([])
const loading = ref(false)

const crumbs = computed(() => [
    { name: t('psychosocial_surveys.main.breadcrumb'), path: '/plan/psychosocial-surveys' },
    { name: t('psychosocial_surveys.templates.breadcrumb'), path: '/plan/psychosocial-surveys/templates' }
])

async function load() {
    loading.value = true
    try {
        templates.value = await listPsyTemplates(authStore)
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(t('common.error'), formatPsySurveyError(err?.response?.data, t), 'error')
    } finally {
        loading.value = false
    }
}

async function copyTemplate(id: string) {
    try {
        const res = await copyPsyTemplate(id, authStore)
        toast.showToast(t('common.success'), t('psychosocial_surveys.templates.copied'), 'success')
        if (res?.id) await router.push(`/plan/psychosocial-surveys/templates/${res.id}`)
        await load()
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(t('common.error'), formatPsySurveyError(err?.response?.data, t), 'error')
    }
}

onMounted(load)
</script>