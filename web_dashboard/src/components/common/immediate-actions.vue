<template>
    <div test-id="immediate-actions-placeholder" class="text-sm text-neutral-500">
        {{ t('immediateActions.loading') }}
    </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{
    entityId?: string
    parentEntity?: string
    organizationUnitId?: number
    canEdit?: boolean
    borderless?: boolean
    showFilters?: boolean
    cardVariant?: string
    permissionSubject?: string
    parentPermissionSubject?: string
    layout?: string
}>()

const { t } = useI18n()
</script>