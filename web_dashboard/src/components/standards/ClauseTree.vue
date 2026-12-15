<template>
    <div class="space-y-3">
        <label class="block text-sm text-neutral-600" for="clause-tree-search">
            {{ t('standardsLibrary.tree.search_label') }}
        </label>
        <AppInput
            id="clause-tree-search"
            v-model="search"
            name="clauseSearch"
            hide-icon
            :placeholder="t('standardsLibrary.tree.search_placeholder')"
        />
        <ul class="space-y-1" role="tree">
            <ClauseTreeNode
                v-for="node in visibleRoots"
                :key="node.id"
                :node="node"
                :depth="0"
                :expanded="expanded"
                :visible-ids="visibleIds"
                @toggle="toggleExpand"
                @select="emit('select', $event)"
            />
        </ul>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppInput from '../AppInput.vue'
import ClauseTreeNode from './ClauseTreeNode.vue'
import {
    buildClauseTree,
    filterClauseTree,
    type ClauseTreeNode as Node
} from './clause-tree-utils'
import type { PublicClause } from './endpoints'

const props = defineProps<{
    clauses: PublicClause[]
}>()

const emit = defineEmits<{
    select: [string]
}>()

const { t } = useI18n()
const search = ref('')
const expanded = ref<Record<string, boolean>>({})

const roots = computed(() => buildClauseTree(props.clauses))
const visibleIds = computed(() => filterClauseTree(props.clauses, search.value))

const visibleRoots = computed(() => {
    const filterNode = (node: Node): Node | null => {
        const childVisible = node.children
            .map((child) => filterNode(child as Node))
            .filter((child): child is Node => child !== null)
        if (visibleIds.value.has(node.id) || childVisible.length > 0) {
            return { ...node, children: childVisible }
        }
        return null
    }
    return roots.value
        .map((node) => filterNode(node))
        .filter((node): node is Node => node !== null)
})

watch(
    roots,
    (nodes) => {
        const next: Record<string, boolean> = {}
        const walk = (list: Node[]) => {
            for (const node of list) {
                next[node.id] = true
                walk(node.children)
            }
        }
        walk(nodes)
        expanded.value = next
    },
    { immediate: true }
)

const toggleExpand = (id: string) => {
    expanded.value = { ...expanded.value, [id]: !expanded.value[id] }
}
</script>