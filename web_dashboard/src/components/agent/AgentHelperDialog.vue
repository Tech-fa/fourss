<template>
    <div
        class="w-[32rem] max-w-[calc(100vw-2rem)] bg-white text-start"
        :dir="locale === 'ar' ? 'rtl' : 'ltr'"
        test-id="agent-helper-dialog"
    >
        <div class="flex items-center justify-between border-b p-6">
            <h2 class="text-lg">Agent helper</h2>
            <button
                type="button"
                class="text-neutral-400 hover:text-neutral-600"
                aria-label="Close"
                @click="onClose"
            >
                <i class="fa-solid fa-xmark text-xl"></i>
            </button>
        </div>

        <div class="space-y-4 p-6">
            <div class="rounded-md border border-red-300 bg-red-50 p-3 text-red-950" role="alert" test-id="agent-helper-warning">
                <p class="text-sm font-semibold">Warning</p>
                <p class="mt-1 text-sm leading-6">
                    An agent can open pages and fill fields in this tab. It can also read the login token in this
                    browser and call the API as you. It cannot click submit or save in this tab. You confirm those
                    yourself. The helper reconnects when you reload this tab and stops when you sign out.
                </p>
            </div>
            <p class="text-sm leading-6 text-neutral-700">
                <template v-if="hosted">
                    Buho connects other agents to this tab automatically. Copy the MCP URL below into Cursor or
                    Claude Code when you need it elsewhere.
                </template>
                <template v-else>
                    This tab keeps the agent helper on while it is open. Copy the MCP URL into another agent's MCP
                    settings, or copy the full handoff text for Cursor or Claude Code.
                </template>
            </p>
            <p class="text-sm text-neutral-800" aria-live="polite">{{ statusText }}</p>
            <div v-if="state.mcpUrl" class="space-y-2">
                <label class="block text-sm font-semibold text-neutral-800" for="agent-helper-mcp-url"> MCP URL </label>
                <div class="flex gap-2">
                    <input
                        id="agent-helper-mcp-url"
                        class="min-w-0 flex-1 rounded-md border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm text-neutral-800"
                        dir="ltr"
                        readonly
                        spellcheck="false"
                        :value="state.mcpUrl"
                        test-id="agent-helper-mcp-url"
                        @focus="selectMcpUrl"
                    />
                    <AppButton
                        button-style="secondary"
                        type="button"
                        test-id="agent-helper-copy-url"
                        @click="copyMcpUrl"
                    >
                        {{ copiedUrl ? 'Copied' : 'Copy URL' }}
                    </AppButton>
                </div>
            </div>
            <div v-if="handoff" class="space-y-2">
                <label class="block text-sm font-semibold text-neutral-800" for="agent-helper-handoff">
                    Pass this to the agent
                </label>
                <textarea
                    id="agent-helper-handoff"
                    class="h-40 w-full resize-y rounded-md border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm leading-6 text-neutral-800"
                    dir="ltr"
                    readonly
                    spellcheck="false"
                    :value="handoff"
                    test-id="agent-helper-handoff"
                    @focus="selectHandoff"
                />
            </div>
        </div>

        <div class="flex justify-end gap-3 rounded-b-lg border-t bg-neutral-50 p-6">
            <AppButton button-style="secondary" type="button" test-id="agent-helper-close" @click="onClose">
                Close
            </AppButton>
            <AppButton
                v-if="handoff"
                button-style="primary"
                type="button"
                test-id="agent-helper-copy"
                @click="copyHandoff"
            >
                {{ copiedHandoff ? 'Copied' : 'Copy for the agent' }}
            </AppButton>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import { agentHandoff } from '@/agent/confirmation'
import { agentHelperState, hostedByBuho, subscribeAgentHelper, type AgentHelperState } from '@/agent/helper-client'

defineProps<{
    onClose: () => void
}>()

const { locale } = useI18n()
const hosted = hostedByBuho()
const state = ref<AgentHelperState>(agentHelperState())
const copiedUrl = ref(false)
const copiedHandoff = ref(false)
const handoff = computed(() => (state.value.mcpUrl ? agentHandoff(state.value.mcpUrl) : ''))
let unsubscribe = () => {}
let copiedUrlTimer = 0
let copiedHandoffTimer = 0

onMounted(() => {
    unsubscribe = subscribeAgentHelper((next) => {
        state.value = next
    })
})

onUnmounted(() => {
    unsubscribe()
    window.clearTimeout(copiedUrlTimer)
    window.clearTimeout(copiedHandoffTimer)
})

const statusText = computed(() => {
    if (state.value.message) return state.value.message
    if (state.value.status === 'connecting') return 'Connecting to this dev server.'
    if (state.value.status === 'connected') return 'This tab is listening.'
    return 'Waiting to connect.'
})

function selectMcpUrl(event: FocusEvent) {
    const input = event.target
    if (input instanceof HTMLInputElement) input.select()
}

function selectHandoff(event: FocusEvent) {
    const input = event.target
    if (input instanceof HTMLTextAreaElement) input.select()
}

async function copyText(text: string, which: 'url' | 'handoff') {
    try {
        await navigator.clipboard.writeText(text)
        if (which === 'url') {
            copiedUrl.value = true
            window.clearTimeout(copiedUrlTimer)
            copiedUrlTimer = window.setTimeout(() => {
                copiedUrl.value = false
            }, 2000)
        } else {
            copiedHandoff.value = true
            window.clearTimeout(copiedHandoffTimer)
            copiedHandoffTimer = window.setTimeout(() => {
                copiedHandoff.value = false
            }, 2000)
        }
    } catch {
        if (which === 'url') copiedUrl.value = false
        else copiedHandoff.value = false
    }
}

function copyMcpUrl() {
    if (!state.value.mcpUrl) return
    void copyText(state.value.mcpUrl, 'url')
}

function copyHandoff() {
    if (!handoff.value) return
    void copyText(handoff.value, 'handoff')
}
</script>