<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
            <header>
                <h1 class="text-lg font-semibold">{{ t('legalRegister.settings.page_title') }}</h1>
                <p class="text-sm text-neutral-600">{{ t('legalRegister.settings.page_subtitle') }}</p>
            </header>
            <nav class="flex gap-2 border-b" aria-label="Legal register settings">
                <button
                    type="button"
                    class="px-4 py-2 text-sm border-b-2 -mb-px"
                    :class="
                        tab === 'topics'
                            ? 'border-teal-600 text-teal-800 font-medium'
                            : 'border-transparent text-neutral-600'
                    "
                    @click="tab = 'topics'"
                >
                    {{ t('legalRegister.settings.tab_topics') }}
                </button>
                <button
                    type="button"
                    class="px-4 py-2 text-sm border-b-2 -mb-px"
                    :class="
                        tab === 'packs'
                            ? 'border-teal-600 text-teal-800 font-medium'
                            : 'border-transparent text-neutral-600'
                    "
                    @click="tab = 'packs'"
                >
                    {{ t('legalRegister.settings.tab_packs') }}
                </button>
            </nav>
            <SettingsTopics v-if="tab === 'topics'" />
            <SettingsPacks v-else />
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import BreadCrums from '@/components/breadCrums.vue'
import SettingsPacks from './settings-packs.vue'
import SettingsTopics from './settings-topics.vue'

const { t } = useI18n()
const route = useRoute()
const tab = ref(route.query.tab === 'packs' ? 'packs' : 'topics')

const crumbs = computed(() => [
    { name: t('nav.legalRegister'), path: '/plan/legal-register', icon: 'fa-solid fa-gavel' },
    { name: t('legalRegister.settings.page_title'), path: '/plan/legal-register/settings', icon: 'fa-solid fa-gear' },
])
</script>