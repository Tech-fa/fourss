<template>
    <div class="p-6 max-w-lg" test-id="range-select-modal">
        <div class="flex justify-between items-center gap-2 mb-4">
            <h2 class="text-xl font-semibold text-start" test-id="range-select-title">
                {{ t('risks.add_matrix.range_selector_title') }}
            </h2>
            <AddAndReload
                :href="rangesHref"
                :addText="t('risks.settings.add_range')"
                add-test-id="matrix-add-range-button"
                reload-test-id="matrix-reload-ranges-button"
                :reload-loading="reloadLoading"
                @reload="handleReload"
            />
        </div>
        <div v-if="error" class="text-red-500 mb-4 text-start">{{ error }}</div>
        <div class="max-h-96 overflow-y-auto space-y-2 mb-6">
            <div
                v-for="range in localRanges"
                :key="range.id"
                class="flex items-center p-2 hover:bg-neutral-50 rounded gap-3"
                :test-id="`range-option-id-${range.id}`"
            >
                <input
                    type="checkbox"
                    :id="`range-${range.id}`"
                    v-model="range.selected"
                    class="rounded border-neutral-300 shrink-0"
                    :test-id="`range-checkbox-id-${range.id}`"
                />
                <label :for="`range-${range.id}`" class="flex-1 cursor-pointer text-start">
                    <div class="font-medium">{{ range.title }}</div>
                </label>
            </div>

            <div v-if="localRanges.length === 0" class="text-center py-4 text-neutral-500">
                {{ t('risks.add_matrix.range_selector_empty') }}
            </div>
        </div>

        <div class="flex justify-end gap-3 rtl:justify-start border-t border-neutral-200 pt-4">
            <AppButton buttonStyle="secondary" @click="onCancel" test-id="range-cancel">
                {{ t('common.cancel') }}
            </AppButton>
            <AppButton buttonStyle="primary" @click="selectRanges" test-id="range-add-selected">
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
import type { RiskRange } from '../../util/interfaces'
import { PROCESS_ROOT, resolveProcessId } from '../processes/process-paths'
import { riskPaths } from './paths'

const { t } = useI18n()
const route = useRoute()
const processId = computed(() => resolveProcessId(route))
const rangesHref = computed(() =>
    processId.value ? riskPaths.settings(processId.value, 0) : PROCESS_ROOT
)

type SelectableRange = RiskRange & { selected: boolean }

const props = defineProps<{
    ranges: SelectableRange[]
    selectedRangeIds: number[]
    onReload: () => Promise<SelectableRange[]>
    onSelect: (selectedIds: number[]) => void
    onCancel: () => void
}>()
const error = ref('')
const reloadLoading = ref(false)
const localRanges = ref<SelectableRange[]>(
    props.ranges.map((range) => ({
        ...range,
        selected: props.selectedRangeIds.includes(range.id)
    }))
)

const handleReload = async () => {
    reloadLoading.value = true
    error.value = ''
    try {
        const currentlySelected = new Set(
            localRanges.value.filter((range) => range.selected).map((range) => range.id)
        )
        const fresh = await props.onReload()
        localRanges.value = fresh.map((range) => ({
            ...range,
            selected: currentlySelected.has(range.id) || props.selectedRangeIds.includes(range.id)
        }))
    } catch {
        error.value = t('risks.add_matrix.toast_fetch_ranges')
    } finally {
        reloadLoading.value = false
    }
}

const selectRanges = () => {
    const selectedIds = localRanges.value.filter((range) => range.selected).map((range) => range.id)
    if (selectedIds.length < 2) {
        error.value = t('risks.add_matrix.toast_ranges_min')
        return
    }
    props.onSelect(selectedIds)
}
</script>
