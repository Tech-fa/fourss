<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />

        <main id="main-content" class="px-6 py-8">
            <Tabs :tabs="tabs" v-model="currentTab" />
            <Can subject="hazard_types" :actions="['read']" showIfNoPermission>
                <HazardTypes v-if="currentTab === 0" />
            </Can>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BreadCrums from '../breadCrums.vue'
import Can from '../Can.vue'
import Tabs from '@/components/Tabs.vue'
import HazardTypes from './hazard-types.vue'

const { t } = useI18n()
const currentTab = ref(0)

const crumbs = computed(() => [
    {
        name: t('nav.hazards'),
        path: '/plan/hazards',
        icon: 'fa-solid fa-triangle-exclamation'
    },
    {
        name: t('hazards.settings.breadcrumb_settings'),
        path: '/plan/hazards/settings',
        icon: 'fa-solid fa-gear'
    }
])

const tabs = computed(() => [t('hazards.settings.tab_hazard_types')])
</script>
