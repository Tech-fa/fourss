<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs" />
        <main class="pt-6 sm:px-2 2xl:px-8">
            <EquipmentTypesTab />
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BreadCrums from '../breadCrums.vue'
import EquipmentTypesTab from './equipment-types.vue'

const { t } = useI18n()

const crumbs = computed(() => [
    { label: t('inspections.templates.breadcrumb'), path: '/check/inspections/templates' },
    { label: t('inspections.settings.breadcrumb'), path: '/check/inspections/settings' },
])
</script>