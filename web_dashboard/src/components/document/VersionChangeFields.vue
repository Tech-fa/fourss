<template>
    <div class="space-y-4" data-testid="version-change-fields">
        <div>
            <label class="block text-sm font-medium text-neutral-700 mb-1" for="version-reason-for-change">
                {{ t('document.version_change.reason_label') }}
                <span v-if="requireReason" class="text-red-600" aria-hidden="true">*</span>
            </label>
            <AppTextarea
                id="version-reason-for-change"
                name="reasonForChange"
                v-model="reasonModel"
                :rows="3"
                :placeholder="t('document.version_change.reason_placeholder')"
                :disabled="disabled"
            />
        </div>
        <div>
            <label class="block text-sm font-medium text-neutral-700 mb-1" for="version-change-summary">
                {{ t('document.version_change.summary_label') }}
                <span v-if="requireSummary" class="text-red-600" aria-hidden="true">*</span>
            </label>
            <AppTextarea
                id="version-change-summary"
                name="changes"
                v-model="summaryModel"
                :rows="3"
                :placeholder="t('document.version_change.summary_placeholder')"
                :disabled="disabled"
            />
        </div>
        <fieldset class="space-y-2">
            <legend class="block text-sm font-medium text-neutral-700">
                {{ t('document.version_change.revision_kind_label') }}
            </legend>
            <div class="flex flex-wrap gap-4">
                <label class="inline-flex items-center gap-2 text-sm text-neutral-800">
                    <input
                        type="radio"
                        name="revisionKind"
                        value="major"
                        v-model="kindModel"
                        :disabled="disabled"
                    />
                    {{ t('document.version_change.revision_major') }}
                </label>
                <label class="inline-flex items-center gap-2 text-sm text-neutral-800">
                    <input
                        type="radio"
                        name="revisionKind"
                        value="minor"
                        v-model="kindModel"
                        :disabled="disabled"
                    />
                    {{ t('document.version_change.revision_minor') }}
                </label>
            </div>
        </fieldset>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppTextarea from '../AppTextarea.vue'

const props = withDefaults(
    defineProps<{
        reasonForChange: string
        changes: string
        revisionKind: 'major' | 'minor'
        requireReason?: boolean
        requireSummary?: boolean
        disabled?: boolean
    }>(),
    {
        requireReason: false,
        requireSummary: false,
        disabled: false
    }
)

const emit = defineEmits<{
    (e: 'update:reasonForChange', value: string): void
    (e: 'update:changes', value: string): void
    (e: 'update:revisionKind', value: 'major' | 'minor'): void
}>()

const { t } = useI18n()

const reasonModel = computed({
    get: () => props.reasonForChange,
    set: (value: string) => emit('update:reasonForChange', value)
})
const summaryModel = computed({
    get: () => props.changes,
    set: (value: string) => emit('update:changes', value)
})
const kindModel = computed({
    get: () => props.revisionKind,
    set: (value: 'major' | 'minor') => emit('update:revisionKind', value)
})
</script>