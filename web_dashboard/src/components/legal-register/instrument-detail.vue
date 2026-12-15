<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main v-if="instrument" class="p-4 sm:p-6 lg:p-8 space-y-6 max-w-4xl">
            <header class="bg-white border rounded-lg p-6 flex flex-wrap justify-between gap-4">
                <div>
                    <h1 class="text-xl font-semibold">{{ instrument.title }}</h1>
                    <p class="text-sm text-neutral-500 mt-1">{{ instrument.citation }}</p>
                </div>
                <Can subject="legal_instruments" :actions="['update']">
                    <AppButton
                        buttonStyle="secondary"
                        :href="`/plan/legal-register/instruments/${instrument.id}/edit`"
                    >
                        {{ t('common.edit') }}
                    </AppButton>
                </Can>
            </header>

            <section class="bg-white border rounded-lg p-6 grid md:grid-cols-2 gap-4 text-sm">
                <div>
                    <p class="text-neutral-500">{{ t('legalRegister.filters.jurisdiction') }}</p>
                    <p>{{ t(`legalRegister.jurisdiction.${instrument.jurisdiction}`) }}</p>
                </div>
                <div>
                    <p class="text-neutral-500">{{ t('legalRegister.instrument.form.type') }}</p>
                    <p>{{ t(`legalRegister.instrumentType.${instrument.instrumentType}`) }}</p>
                </div>
                <div v-if="instrument.sourceUrl">
                    <p class="text-neutral-500">{{ t('legalRegister.instrument.form.source_url') }}</p>
                    <a :href="instrument.sourceUrl" class="text-teal-700 break-all" target="_blank" rel="noopener">
                        {{ instrument.sourceUrl }}
                    </a>
                </div>
                <div v-if="instrument.notes">
                    <p class="text-neutral-500">{{ t('legalRegister.instrument.form.notes') }}</p>
                    <p>{{ instrument.notes }}</p>
                </div>
            </section>

            <section class="bg-white border rounded-lg p-6">
                <div class="flex justify-between items-center mb-4">
                    <h2 class="font-semibold">{{ t('legalRegister.requirement.list_title') }}</h2>
                    <Can subject="legal_requirements" :actions="['create']">
                        <AppButton
                            buttonStyle="primary"
                            :href="`/plan/legal-register/requirements/add?instrumentId=${instrument.id}`"
                        >
                            {{ t('legalRegister.requirement.add_button') }}
                        </AppButton>
                    </Can>
                </div>
                <p v-if="reqLoading" class="text-neutral-500">{{ t('common.loading') }}</p>
                <ul v-else class="divide-y">
                    <li v-for="req in requirements" :key="req.id" class="py-3">
                        <RouterLink
                            class="text-teal-700 font-medium"
                            :to="`/plan/legal-register/requirements/${req.id}`"
                        >
                            {{ req.section }}
                        </RouterLink>
                        <p class="text-sm text-neutral-600">{{ req.summary }}</p>
                    </li>
                </ul>
                <p v-if="!reqLoading && !requirements.length" class="text-neutral-500 text-sm">
                    {{ t('legalRegister.requirement.empty_for_instrument') }}
                </p>
            </section>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import AppButton from '@/components/AppButton.vue'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    getInstrument,
    getRequirement,
    LEGAL_ERROR_I18N_PREFIX,
    listRequirements,
    type LegalInstrument,
    type LegalRequirement,
} from './endpoints'

const { t } = useI18n()
const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()

const instrument = ref<LegalInstrument | null>(null)
const requirements = ref<LegalRequirement[]>([])
const reqLoading = ref(false)

const crumbs = computed(() => [
    { name: t('nav.legalRegister'), path: '/plan/legal-register', icon: 'fa-solid fa-gavel' },
    { name: t('legalRegister.instruments.title'), path: '/plan/legal-register/instruments', icon: 'fa-solid fa-book' },
    {
        name: instrument.value?.title || t('legalRegister.instrument.view_title'),
        path: route.path,
        icon: 'fa-solid fa-eye',
    },
])

const loadRequirements = async (instrumentId: string) => {
    reqLoading.value = true
    try {
        const page = await listRequirements(authStore, { instrumentId, perPage: 200, page: 1 })
        requirements.value = await Promise.all(
            page.data.map((r) => getRequirement(r.id, authStore)),
        )
    } finally {
        reqLoading.value = false
    }
}

onMounted(async () => {
    try {
        instrument.value = await getInstrument(route.params.id as string, authStore)
        await loadRequirements(instrument.value.id)
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                t('legalRegister.instrument.form.load_failed'),
            'error',
        )
    }
})
</script>