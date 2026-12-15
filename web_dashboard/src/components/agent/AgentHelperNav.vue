<template>
    <div
        v-if="aiStatus.agentHelper"
        class="flex w-full min-w-0 items-center gap-x-1 text-sm font-semibold text-black"
        test-id="agent-helper-nav"
    >
        <button type="button" class="flex min-w-0 flex-1 items-center gap-x-4 text-start" @click="openModal">
            <i class="fa-solid fa-link text-lg text-primary"></i>
            <span class="truncate">Agent helper</span>
        </button>
    </div>
</template>

<script setup lang="ts">
import { useAiStatusStore } from '@/components/ai/store/useAiStatus'
import { useDialog } from '@/stores/dialog'
import AgentHelperDialog from './AgentHelperDialog.vue'

const dialog = useDialog()
const aiStatus = useAiStatusStore()

function openModal() {
    dialog.openDialog(AgentHelperDialog, {
        onClose: () => dialog.closeDialog()
    })
}
</script>