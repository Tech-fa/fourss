<template>
    <li v-if="visibleIds.has(node.id)" role="treeitem" :aria-expanded="hasChildren ? expanded[node.id] : undefined">
        <div class="flex items-center gap-2 py-1" :style="{ paddingLeft: `${depth * 12}px` }">
            <button
                v-if="hasChildren"
                type="button"
                class="text-neutral-500"
                :aria-label="t('standardsLibrary.tree.expand', { number: node.number })"
                @click="emit('toggle', node.id)"
            >
                <i
                    class="fa-solid"
                    :class="expanded[node.id] ? 'fa-chevron-down' : 'fa-chevron-right'"
                />
            </button>
            <button
                type="button"
                class="flex flex-1 items-center gap-2 text-left text-sm"
                @click="emit('select', node.id)"
            >
                <span class="font-mono text-neutral-700">{{ node.number }}</span>
                <span class="text-neutral-900">{{ node.title }}</span>
                <span
                    v-if="node.scoring?.pointsPossible !== undefined"
                    class="rounded bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-700"
                >
                    {{ node.scoring.pointsPossible }}
                </span>
                <span
                    v-if="node.scoring?.scoringType"
                    class="rounded bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-600"
                >
                    {{ node.scoring.scoringType }}
                </span>
                <span
                    v-if="node.scoring?.verificationTechniques?.length"
                    class="text-xs text-neutral-500"
                >
                    {{ node.scoring.verificationTechniques.join('; ') }}
                </span>
                <span
                    v-if="node.scoring?.splitCells"
                    class="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900"
                >
                    {{ t('standardsLibrary.tree.split_cell_badge') }}
                </span>
                <span
                    v-if="node.scoring?.legislated"
                    class="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-900"
                >
                    {{ t('standardsLibrary.tree.legislated_badge') }}
                </span>
                <span
                    v-if="node.applicable === false"
                    class="rounded-full bg-neutral-200 px-2 py-0.5 text-xs text-neutral-700"
                >
                    {{ t('standardsLibrary.tree.not_applicable_chip') }}
                </span>
            </button>
        </div>
        <ul v-if="hasChildren && expanded[node.id]" class="space-y-1" role="group">
            <ClauseTreeNode
                v-for="child in node.children"
                :key="child.id"
                :node="child"
                :depth="depth + 1"
                :expanded="expanded"
                :visible-ids="visibleIds"
                @toggle="emit('toggle', $event)"
                @select="emit('select', $event)"
            />
        </ul>
    </li>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ClauseTreeNode as Node } from './clause-tree-utils'

const props = defineProps<{
    node: Node
    depth: number
    expanded: Record<string, boolean>
    visibleIds: Set<string>
}>()

const emit = defineEmits<{
    toggle: [string]
    select: [string]
}>()

const { t } = useI18n()
const hasChildren = computed(() => props.node.children.length > 0)
</script>