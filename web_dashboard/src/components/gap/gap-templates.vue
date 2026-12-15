<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs">
            <Can subject="gap_templates" :actions="['read']">
                <IconTooltipButton
                    buttonStyle="secondary"
                    href="/check/gap-assessments/scales"
                    test-id="gap-scales-link"
                    :text="t('gap.templates.scales_link')"
                    iconClass="fa-solid fa-sliders"
                />
            </Can>
        </BreadCrums>
        <main class="pt-6 sm:px-2 2xl:px-8">
            <ul class="divide-y rounded-lg border bg-white">
                <li
                    v-for="tpl in templates"
                    :key="tpl.id"
                    class="flex items-center justify-between px-4 py-3"
                    :test-id="`gap-template-row-${tpl.id}`"
                >
                    <div>
                        <p class="font-medium">{{ tpl.name }}</p>
                        <p class="text-xs text-neutral-500">{{ t(`gap.template_status.${tpl.status}`) }}</p>
                    </div>
                    <div class="flex gap-2">
                        <AppButton
                            buttonStyle="secondary"
                            :href="`/check/gap-assessments/templates/${tpl.id}`"
                            test-id="gap-template-open"
                        >
                            {{ t('gap.templates.open') }}
                        </AppButton>
                        <AppButton
                            v-if="tpl.builtIn"
                            type="button"
                            buttonStyle="secondary"
                            test-id="gap-template-copy"
                            @click="copyBuiltIn(tpl.id)"
                        >
                            {{ t('gap.templates.copy') }}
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
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    copyGapTemplate,
    GAP_ERROR_I18N_PREFIX,
    gapApiErrorBody,
    listGapTemplates,
    type GapTemplate,
} from './endpoints'

const { t } = useI18n()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const templates = ref<GapTemplate[]>([])

const crumbs = computed(() => [
    { label: t('gap.main.breadcrumb'), path: '/check/gap-assessments' },
    { label: t('gap.templates.breadcrumb'), path: '/check/gap-assessments/templates' },
])

onMounted(async () => {
    try {
        templates.value = await listGapTemplates(authStore)
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(gapApiErrorBody(e), t, GAP_ERROR_I18N_PREFIX) || t('gap.templates.toast_load_failed'),
            'error',
        )
    }
})

async function copyBuiltIn(id: string) {
    try {
        const copy = await copyGapTemplate(authStore, id)
        toast.showToast(t("common.success"), t('gap.templates.toast_copied'), "success")
        router.push(`/check/gap-assessments/templates/${copy.id}`)
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(gapApiErrorBody(e), t, GAP_ERROR_I18N_PREFIX) || t('gap.templates.toast_copy_failed'),
            'error',
        )
    }
}
</script>