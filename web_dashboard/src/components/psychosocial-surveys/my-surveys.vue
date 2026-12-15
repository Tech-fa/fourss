<template>
    <div id="my-psy-surveys" class="min-h-screen">
        <BreadCrums :crumbs="crumbs" />
        <main class="pt-6 px-4 max-w-lg">
            <ul class="bg-white border border-neutral-200 rounded-lg divide-y">
                <li v-for="inv in invitations" :key="inv.id" class="px-4 py-4 flex justify-between gap-4">
                    <div>
                        <p class="font-medium">{{ inv.survey?.title }}</p>
                        <p class="text-sm text-neutral-500">
                            {{ t('psychosocial_surveys.my_surveys.closes') }}
                            {{ inv.survey ? formatDate(inv.survey.closesAt) : '' }}
                        </p>
                    </div>
                    <router-link
                        :to="`/surveys/${inv.surveyId}/respond`"
                        class="text-primary-700 text-sm font-medium shrink-0"
                    >
                        {{ t('psychosocial_surveys.respond.submit') }}
                    </router-link>
                </li>
                <li v-if="!invitations.length && !loading" class="px-4 py-8 text-center text-neutral-500">
                    {{ t('psychosocial_surveys.my_surveys.empty') }}
                </li>
            </ul>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BreadCrums from '../breadCrums.vue'
import { useAuthStore } from '@/stores/auth'
import { formatPsySurveyError, listMyPsySurveys, type PsyInvitation } from './endpoints'
import { useToast } from '@/stores/notification'

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const invitations = ref<PsyInvitation[]>([])
const loading = ref(false)

const crumbs = computed(() => [{ name: t('psychosocial_surveys.my_surveys.title'), path: '/surveys' }])

function formatDate(ms: number) {
    return new Date(ms).toLocaleDateString()
}

onMounted(async () => {
    loading.value = true
    try {
        invitations.value = await listMyPsySurveys(authStore)
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(t('common.error'), formatPsySurveyError(err?.response?.data, t), 'error')
    } finally {
        loading.value = false
    }
})
</script>