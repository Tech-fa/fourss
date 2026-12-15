<template>
    <div class="bg-white rounded-lg max-w-2xl mx-auto flex flex-col max-h-[90vh]" test-id="rpn-modal">
        <div class="flex items-center justify-between p-6 pb-4 shrink-0">
            <h2 class="text-xl" test-id="rpn-modal-title">{{ modalTitle }}</h2>
            <button
                class="text-neutral-500 outline-none"
                @click="props.cancel"
                test-id="rpn-modal-close"
            >
                <i class="fa-solid fa-times"></i>
            </button>
        </div>

        <div class="space-y-6 px-6 overflow-y-auto flex-1 min-h-0">
            <div
                v-for="[factor, scales] in Object.entries(props.factors)"
                :key="factor"
                class="space-y-3"
                :test-id="`factor-select-${factor}`"
            >
                <label class="block">{{ factor }}</label>
                <Select2
                    :values="scales"
                    :placeholder="t('risks.add_rpn.placeholder_factor', { label: factor })"
                    :display="(scale: RiskFactorScale) => `${scale?.scaleName}`"
                    sortBy="scale"
                    v-model="selectedValues[factor]"
                />
            </div>

            <div id="rpn-result" class="bg-neutral-50 p-4 rounded-md mb-4">
                <div class="flex items-center justify-between">
                    <span>{{ t('risks.add_rpn.calculated_rpn') }}</span>
                    <span class="text-2xl" test-id="rpn-calculated-value">{{ calculatedRPN }}</span>
                </div>
                <div
                    v-if="calculatedRPN >= (props.threshold ?? 100)"
                    class="mt-2 text-sm text-neutral-600"
                >
                    <i class="fa-solid fa-triangle-exclamation mr-2"></i>
                    {{
                        t('risks.add_rpn.exceeds_threshold', {
                            value: props.threshold ?? 100
                        })
                    }}
                </div>
            </div>
        </div>

        <div class="flex justify-end gap-3 p-6 pt-4 border-t shrink-0">
            <AppButton buttonStyle="secondary" @click="props.cancel" test-id="rpn-cancel-button"
                >{{ t('common.cancel') }}</AppButton
            >
            <AppButton
                buttonStyle="primary"
                @click="handleConfirm"
                :loading="loading"
                test-id="rpn-confirm-button"
            >
                {{ t('risks.add_rpn.confirm') }}
            </AppButton>
        </div>
    </div>
</template>

<script setup lang="ts">
import Select2 from '../Select2.vue'
import AppButton from '../AppButton.vue'
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import type { RiskFactorScale } from '@/util/interfaces'
import { useToast } from '@/stores/notification'

const props = defineProps<{
    factors: { [key: string]: RiskFactorScale[] }
    threshold?: number
    stage?: 'inherent' | 'current' | 'residual' | 'initial'
    confirm: (values: { rpn: number; scaleIds: string[] }) => void | Promise<void>
    cancel: () => void
    initialData?: {
        rpn?: number
        factorsIds?: number[]
        scaleIds?: string[] | number[]
    }
}>()

const loading = ref(false)
const selectedValues = ref<Record<string, RiskFactorScale>>({})
const toast = useToast()
const { t, te } = useI18n()

const stageKey = computed(() => {
    const raw = props.stage === 'initial' ? 'current' : props.stage
    return raw ? `risks.add_rpn.modal_title_${raw}` : 'risks.add_rpn.modal_title'
})

const modalTitle = computed(() => {
    const key = stageKey.value
    return te(key) ? t(key) : t('risks.add_rpn.modal_title')
})

const calculatedRPN = computed(() => {
    const values = Object.values(selectedValues.value)
    if (values.length !== Object.keys(props.factors).length) return 0

    return values.reduce((acc, scale) => acc * scale.scale, 1)
})
onMounted(() => {
    if (props.initialData) {
        let newMap: Record<string, RiskFactorScale> = {}
        const idsToMatch = props.initialData.scaleIds || props.initialData.factorsIds || []

        for (const [factor, scales] of Object.entries(props.factors)) {
            const scale = scales.find((scale) => {
                if (scale.id === undefined) return false
                const scaleIdNum = typeof scale.id === 'string' ? parseInt(scale.id, 10) : scale.id
                return idsToMatch.some((id) => {
                    const idNum = typeof id === 'string' ? parseInt(id, 10) : id
                    return idNum === scaleIdNum
                })
            })
            if (scale) {
                newMap[factor] = scale
            }
        }
        selectedValues.value = newMap
    }
})
const handleConfirm = async () => {
    if (calculatedRPN.value == 0) {
        toast.showToast(t('common.error'), t('risks.add_rpn.toast_incomplete'), 'error')
        return
    }
    loading.value = true
    try {
        await props.confirm({
            rpn: calculatedRPN.value,
            scaleIds: Object.values(selectedValues.value)
                .map((scale) => scale.id)
                .filter((id) => id != null)
                .map((id) => String(id))
        })
    } finally {
        loading.value = false
    }
}
</script>
