<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { SignaturePadSubmit } from './endpoints'

const emit = defineEmits<{
    confirm: [SignaturePadSubmit]
}>()

const { t } = useI18n()

const activeTab = ref<'draw' | 'type'>('draw')
const typedName = ref('')
const hasStroke = ref(false)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const containerRef = ref<HTMLDivElement | null>(null)

let ctx: CanvasRenderingContext2D | null = null
let drawing = false

const canConfirm = computed(() => {
    if (activeTab.value === 'type') {
        return typedName.value.trim().length > 0
    }
    return hasStroke.value
})

function resizeCanvas() {
    const canvas = canvasRef.value
    const container = containerRef.value
    if (!canvas || !container) return
    const width = container.clientWidth
    const height = Math.max(160, Math.round(width * 0.45))
    const ratio = window.devicePixelRatio || 1
    canvas.width = Math.floor(width * ratio)
    canvas.height = Math.floor(height * ratio)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    ctx = canvas.getContext('2d')
    if (!ctx) {
        return
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 2
    ctx.strokeStyle = '#111827'
}

function pointerPos(event: PointerEvent) {
    const canvas = canvasRef.value
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}

function onPointerDown(event: PointerEvent) {
    if (!ctx) return
    drawing = true
    canvasRef.value?.setPointerCapture(event.pointerId)
    const { x, y } = pointerPos(event)
    ctx.beginPath()
    ctx.moveTo(x, y)
}

function onPointerMove(event: PointerEvent) {
    if (!drawing || !ctx) return
    const { x, y } = pointerPos(event)
    ctx.lineTo(x, y)
    ctx.stroke()
    hasStroke.value = true
}

function onPointerUp(event: PointerEvent) {
    if (!drawing) return
    drawing = false
    canvasRef.value?.releasePointerCapture(event.pointerId)
}

function clearCanvas() {
    const canvas = canvasRef.value
    if (!canvas || !ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    hasStroke.value = false
}

function onClear() {
    if (activeTab.value === 'draw') {
        clearCanvas()
        return
    }
    typedName.value = ''
}

function onConfirm() {
    if (!canConfirm.value) return
    if (activeTab.value === 'type') {
        emit('confirm', { method: 'typed', typedName: typedName.value.trim() })
        return
    }
    const canvas = canvasRef.value
    if (!canvas) return
    emit('confirm', { method: 'drawn', imageData: canvas.toDataURL('image/png') })
}

watch(activeTab, async (tab) => {
    if (tab === 'draw') {
        await nextTick()
        resizeCanvas()
    }
})

onMounted(() => {
    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
})

onBeforeUnmount(() => {
    window.removeEventListener('resize', resizeCanvas)
})
</script>

<template>
    <section
        class="w-full max-w-full border border-neutral-200 rounded-lg p-3 bg-white"
        aria-label="Signature pad"
        test-id="signature-pad"
    >
        <span id="signature-pad-heading" class="sr-only">{{ t('signatures.pad.heading') }}</span>
        <div class="flex gap-2 mb-3" role="tablist" :aria-label="t('signatures.pad.tabsLabel')">
            <button
                type="button"
                role="tab"
                :aria-selected="activeTab === 'draw'"
                class="px-3 py-1 rounded text-sm border"
                :class="activeTab === 'draw' ? 'bg-neutral-900 text-white' : 'bg-white'"
                test-id="signature-tab-draw"
                @click="activeTab = 'draw'"
            >
                {{ t('signatures.pad.tabDraw') }}
            </button>
            <button
                type="button"
                role="tab"
                :aria-selected="activeTab === 'type'"
                class="px-3 py-1 rounded text-sm border"
                :class="activeTab === 'type' ? 'bg-neutral-900 text-white' : 'bg-white'"
                test-id="signature-tab-type"
                @click="activeTab = 'type'"
            >
                {{ t('signatures.pad.tabType') }}
            </button>
        </div>

        <div v-show="activeTab === 'draw'" ref="containerRef" class="w-full">
            <label :for="'signature-canvas'" class="block text-sm text-neutral-600 mb-1">
                {{ t('signatures.pad.drawLabel') }}
            </label>
            <canvas
                id="signature-canvas"
                ref="canvasRef"
                class="border border-neutral-300 rounded bg-white touch-none w-full max-w-full block"
                test-id="signature-canvas"
                @pointerdown.prevent="onPointerDown"
                @pointermove.prevent="onPointerMove"
                @pointerup.prevent="onPointerUp"
                @pointercancel.prevent="onPointerUp"
            />
        </div>

        <div v-show="activeTab === 'type'">
            <label :for="'signature-typed-name'" class="block text-sm text-neutral-600 mb-1">
                {{ t('signatures.pad.typeLabel') }}
            </label>
            <input
                id="signature-typed-name"
                v-model="typedName"
                name="signatureTypedName"
                type="text"
                class="w-full border border-neutral-300 rounded px-3 py-2"
                test-id="signature-typed-input"
            />
        </div>

        <div class="flex gap-2 mt-3">
            <button
                type="button"
                class="px-3 py-2 border rounded text-sm"
                test-id="signature-clear-button"
                :aria-label="t('signatures.pad.clear')"
                @click="onClear"
            >
                {{ t('signatures.pad.clear') }}
            </button>
            <button
                type="button"
                class="px-3 py-2 rounded text-sm bg-neutral-900 text-white disabled:opacity-40"
                test-id="signature-confirm-button"
                :disabled="!canConfirm"
                :aria-label="t('signatures.pad.confirm')"
                @click="onConfirm"
            >
                {{ t('signatures.pad.confirm') }}
            </button>
        </div>
    </section>
</template>