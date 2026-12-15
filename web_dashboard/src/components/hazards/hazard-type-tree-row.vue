<template>
    <div :class="depth ? 'ms-6 border-s border-neutral-200 ps-4' : ''">
        <div
            class="flex items-center justify-between gap-3 py-2"
            :test-id="`hazard-type-row-${node.id}`"
        >
            <div class="flex items-center gap-2 min-w-0">
                <span class="font-medium truncate">{{ displayName(node) }}</span>
                <span
                    v-if="node.isSystem"
                    class="text-xs px-2 py-0.5 rounded bg-neutral-100 text-neutral-600"
                    test-id="hazard-type-system-badge"
                >
                    {{ t('hazards.hazard_types.system_badge') }}
                </span>
            </div>
            <div class="flex gap-2 shrink-0">
                <Can subject="hazard_types" :actions="['update']">
                    <AppButton
                        v-if="!node.isSystem"
                        buttonStyle="secondary"
                        class="!p-1"
                        type="button"
                        :test-id="`edit-hazard-type-${node.id}`"
                        @click="emit('edit', node)"
                    >
                        <i class="fa-solid fa-pen-to-square"></i>
                    </AppButton>
                </Can>
                <Can subject="hazard_types" :actions="['delete']">
                    <AppButton
                        v-if="!node.isSystem"
                        buttonStyle="secondary"
                        class="!p-1"
                        type="button"
                        :warn-before="t('hazards.hazard_types.delete_confirm')"
                        :test-id="`delete-hazard-type-${node.id}`"
                        @click="emit('delete', node)"
                    >
                        <i class="fa-solid fa-trash"></i>
                    </AppButton>
                </Can>
            </div>
        </div>
        <HazardTypeTreeRow
            v-for="child in node.children || []"
            :key="child.id"
            :node="child"
            :depth="depth + 1"
            @edit="emit('edit', $event)"
            @delete="emit('delete', $event)"
        />
    </div>
</template>

<script setup lang="ts">
import HazardTypeTreeRow from './hazard-type-tree-row.vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import type { HazardType } from './endpoints'
import { displayHazardTypeName } from './hazard-type-utils'

defineProps<{
    node: HazardType
    depth: number
}>()

const emit = defineEmits<{
    edit: [HazardType]
    delete: [HazardType]
}>()

const { t } = useI18n()

const displayName = (node: HazardType) => displayHazardTypeName(node, t)
</script>