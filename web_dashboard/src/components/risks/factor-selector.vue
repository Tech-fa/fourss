<template>
    <div class="p-6 w-80" test-id="factor-select-modal">
        <div class="flex justify-between items-center gap-2 mb-4">
            <h2 class="text-xl font-semibold text-start" test-id="factor-select-title">
                {{ t('risks.add_matrix.factor_selector_title') }}
            </h2>
            <AddAndReload
                :href="addFactorHref"
                :addText="t('risks.settings.add_factor')"
                add-test-id="matrix-add-factor-button"
                reload-test-id="matrix-reload-factors-button"
                :reload-loading="reloadLoading"
                @reload="handleReload"
            />
        </div>
        <div v-if="error" class="text-red-500 mb-4 text-start">
            {{ error }}
        </div>
        <div class="max-h-96 overflow-y-auto space-y-2 mb-6">
            <div
                v-for="factor in localFactors"
                :key="factor.id"
                class="flex items-center p-2 hover:bg-neutral-50 rounded gap-3"
                :test-id="`factor-option-id-${factor.id}`"
            >
                <input
                    type="checkbox"
                    :id="`factor-${factor.id}`"
                    v-model="factor.selected"
                    class="rounded border-neutral-300 shrink-0"
                    :test-id="`factor-checkbox-id-${factor.id}`"
                />
                <label :for="`factor-${factor.id}`" class="flex-1 cursor-pointer text-start">
                    <div class="font-medium">{{ factor.title }}</div>
                    <div
                        class="text-sm text-neutral-500"
                        :test-id="`factor-scale-count-id-${factor.id}`"
                    >
                        {{ t('risks.add_matrix.factor_scales_count', { count: factor.scales.length }) }}
                    </div>
                </label>
            </div>

            <div v-if="localFactors.length === 0" class="text-center py-4 text-neutral-500">
                {{ t('risks.add_matrix.factor_selector_empty') }}
            </div>
        </div>

        <div class="flex justify-end gap-3 rtl:justify-start border-t border-neutral-200 pt-4">
            <AppButton buttonStyle="secondary" @click="onCancel" test-id="factor-cancel">
                {{ t('common.cancel') }}
            </AppButton>
            <AppButton buttonStyle="primary" @click="selectFactors" test-id="factor-add-selected">
                {{ t('risks.add_matrix.add_selected') }}
            </AppButton>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import AppButton from '../AppButton.vue'
import AddAndReload from '../AddAndReload.vue'
import type { RiskFactor } from '../../util/interfaces'
import { PROCESS_ROOT, resolveProcessId } from '../processes/process-paths'
import { riskPaths } from './paths'

const { t } = useI18n()
const route = useRoute()
const processId = computed(() => resolveProcessId(route))
const addFactorHref = computed(() =>
    processId.value ? riskPaths.factors(processId.value) : PROCESS_ROOT
)

type SelectableFactor = RiskFactor & { selected: boolean }

const props = defineProps<{
    factors: SelectableFactor[]
    selectedFactorIds: number[]
    onReload: () => Promise<SelectableFactor[]>
    onSelect: (selectedIds: number[]) => void
    onCancel: () => void
}>()
const error = ref('')
const reloadLoading = ref(false)
const localFactors = ref<SelectableFactor[]>(
    props.factors.map((factor) => ({
        ...factor,
        selected: props.selectedFactorIds.includes(factor.id)
    }))
)

const handleReload = async () => {
    reloadLoading.value = true
    error.value = ''
    try {
        const currentlySelected = new Set(
            localFactors.value.filter((factor) => factor.selected).map((factor) => factor.id)
        )
        const fresh = await props.onReload()
        localFactors.value = fresh.map((factor) => ({
            ...factor,
            selected: currentlySelected.has(factor.id) || props.selectedFactorIds.includes(factor.id)
        }))
    } catch {
        error.value = t('risks.add_matrix.toast_fetch_factors')
    } finally {
        reloadLoading.value = false
    }
}

const selectFactors = () => {
    const selectedIds = localFactors.value.filter((factor) => factor.selected).map((factor) => factor.id)
    if (selectedIds.length < 2) {
        error.value = t('risks.add_matrix.toast_factors_min')
        return
    }
    props.onSelect(selectedIds)
}
</script>
