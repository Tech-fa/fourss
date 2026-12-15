<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="p-4 sm:p-6 lg:p-8 space-y-6">
            <header class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex flex-wrap items-center gap-3 max-w-2xl">
                    <p class="text-sm text-neutral-600">{{ t('legalRegister.register.subtitle') }}</p>
                    <a
                        v-if="pendingCount > 0"
                        href="/plan/legal-register/pack-review"
                        class="inline-flex items-center rounded-full bg-amber-100 text-amber-900 text-xs font-medium px-2.5 py-1"
                    >
                        {{ t('legalRegister.pack.pending_badge', { count: pendingCount }) }}
                    </a>
                </div>
                <nav class="flex flex-wrap gap-2">
                    <Can subject="legal_instruments" :actions="['read']">
                        <AppButton buttonStyle="secondary" href="/plan/legal-register/instruments">
                            {{ t('legalRegister.register.instruments_link') }}
                        </AppButton>
                    </Can>
                    <Can subject="legal_requirements" :actions="['create']">
                        <AppButton buttonStyle="primary" href="/plan/legal-register/requirements/add">
                            {{ t('legalRegister.requirement.add_button') }}
                        </AppButton>
                    </Can>
                </nav>
            </header>

            <section class="bg-white border border-neutral-200 rounded-lg p-4 space-y-4" test-id="legal-register-filters">
                <div class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    <div>
                        <label class="text-xs text-neutral-500">{{ t('legalRegister.filters.search') }}</label>
                        <input
                            v-model="filters.search"
                            type="search"
                            class="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
                            :placeholder="t('legalRegister.filters.search_placeholder')"
                            @input="debouncedLoad"
                        />
                    </div>
                    <div>
                        <label class="text-xs text-neutral-500">{{ t('legalRegister.filters.jurisdiction') }}</label>
                        <Select2
                            v-model="selectedJurisdiction"
                            :values="jurisdictionOptions"
                            :display="(o: Option) => o.label"
                            :placeholder="t('legalRegister.filters.any')"
                            class="mt-1"
                        />
                    </div>
                    <div>
                        <label class="text-xs text-neutral-500">{{ t('legalRegister.filters.topic') }}</label>
                        <Select2
                            v-model="selectedTopic"
                            :values="topics"
                            :display="(o: LegalTopic) => o.name"
                            :placeholder="t('legalRegister.filters.any')"
                            class="mt-1"
                        />
                    </div>
                    <div>
                        <label class="text-xs text-neutral-500">{{ t('legalRegister.filters.applicability') }}</label>
                        <Select2
                            v-model="selectedApplicability"
                            :values="applicabilityOptions"
                            :display="(o: Option) => o.label"
                            :placeholder="t('legalRegister.filters.any')"
                            class="mt-1"
                        />
                    </div>
                </div>
            </section>

            <div v-if="loading" class="text-center text-neutral-500 py-12">{{ t('common.loading') }}</div>
            <p v-else-if="!groups.length" class="text-neutral-500">{{ t('legalRegister.register.empty') }}</p>
            <div v-else class="space-y-6">
                <section
                    v-for="group in groups"
                    :key="group.instrument.id"
                    class="bg-white border border-neutral-200 rounded-lg overflow-hidden"
                >
                    <header class="bg-neutral-50 px-4 py-3 flex flex-wrap justify-between gap-2 border-b">
                        <div>
                            <h2 class="font-semibold text-neutral-900">{{ group.instrument.title }}</h2>
                            <p class="text-xs text-neutral-500">
                                {{ group.instrument.citation }} ·
                                {{ t(`legalRegister.jurisdiction.${group.instrument.jurisdiction}`) }}
                            </p>
                        </div>
                        <RouterLink
                            class="text-sm text-teal-700 hover:underline"
                            :to="`/plan/legal-register/instruments/${group.instrument.id}`"
                        >
                            {{ t('legalRegister.register.view_instrument') }}
                        </RouterLink>
                    </header>
                    <ul class="divide-y divide-neutral-100">
                        <li
                            v-for="req in group.requirements"
                            :key="req.id"
                            class="px-4 py-3 hover:bg-neutral-50"
                        >
                            <RouterLink
                                class="font-medium text-teal-700"
                                :to="`/plan/legal-register/requirements/${req.id}`"
                            >
                                {{ req.section }}
                            </RouterLink>
                            <p class="text-sm text-neutral-600 mt-1">{{ req.summary }}</p>
                            <p class="text-xs text-neutral-400 mt-1">
                                {{ req.topic?.name }} ·
                                {{ t(`legalRegister.applicability.${req.applicability}`) }}
                            </p>
                        </li>
                    </ul>
                </section>
            </div>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import Select2 from '@/components/Select2.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    getRequirement,
    LEGAL_ERROR_I18N_PREFIX,
    listLegalPacks,
    listRequirements,
    listTopics,
    type LegalInstrument,
    type LegalRequirement,
    type LegalTopic,
} from './endpoints'

type Option = { id: string; label: string }

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const loading = ref(false)
const pendingCount = ref(0)
const topics = ref<LegalTopic[]>([])
const requirements = ref<LegalRequirement[]>([])
const filters = ref({ search: '' })
const selectedJurisdiction = ref<Option | null>(null)
const selectedTopic = ref<LegalTopic | null>(null)
const selectedApplicability = ref<Option | null>(null)

const jurisdictionOptions = computed<Option[]>(() => [
    { id: 'federal', label: t('legalRegister.jurisdiction.federal') },
    { id: 'ontario', label: t('legalRegister.jurisdiction.ontario') },
    { id: 'municipal', label: t('legalRegister.jurisdiction.municipal') },
])

const applicabilityOptions = computed<Option[]>(() => [
    { id: 'applicable', label: t('legalRegister.applicability.applicable') },
    { id: 'partly', label: t('legalRegister.applicability.partly') },
    { id: 'not_applicable', label: t('legalRegister.applicability.not_applicable') },
])

const crumbs = computed(() => [
    {
        name: t('nav.legalRegister'),
        path: '/plan/legal-register',
        icon: 'fa-solid fa-gavel',
    },
])

const groups = computed(() => {
    const map = new Map<string, { instrument: LegalInstrument; requirements: LegalRequirement[] }>()
    for (const req of requirements.value) {
        const inst = req.instrument
        if (!inst) continue
        if (!map.has(inst.id)) map.set(inst.id, { instrument: inst, requirements: [] })
        map.get(inst.id)!.requirements.push(req)
    }
    return [...map.values()].sort((a, b) => a.instrument.title.localeCompare(b.instrument.title))
})

let debounceTimer: ReturnType<typeof setTimeout>
const debouncedLoad = () => {
    clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => void load(), 300)
}

const load = async () => {
    loading.value = true
    try {
        const page = await listRequirements(authStore, {
            search: filters.value.search || undefined,
            jurisdiction: (selectedJurisdiction.value?.id as any) || undefined,
            topicId: selectedTopic.value?.id,
            applicability: (selectedApplicability.value?.id as any) || undefined,
            perPage: 100,
            page: 1,
        })
        requirements.value = await Promise.all(
            page.data.map((row) => getRequirement(row.id, authStore)),
        )
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                t('legalRegister.register.load_failed'),
            'error',
        )
    } finally {
        loading.value = false
    }
}

watch([selectedJurisdiction, selectedTopic, selectedApplicability], load)

onMounted(async () => {
    try {
        topics.value = await listTopics(authStore)
    } catch {
        topics.value = []
    }
    try {
        const packs = await listLegalPacks(authStore)
        pendingCount.value = packs.find((p) => p.packId === 'ontario')?.pending ?? 0
    } catch {
        pendingCount.value = 0
    }
    await load()
})
</script>