<template>
    <div class="rounded-lg border border-neutral-200 p-4 space-y-4" :test-id="`gap-item-${item.id}`">
        <div class="flex justify-between gap-2">
            <p class="font-medium text-sm">{{ t('gap.item.clause') }} {{ item.clauseId }}</p>
            <span
                v-if="item.scorePercent !== null"
                class="text-sm"
                :style="{ color: item.isGap ? '#dc2626' : '#16a34a' }"
            >
                {{ item.scorePercent }}%
            </span>
        </div>

        <div v-if="item.twoPart" class="grid md:grid-cols-2 gap-4">
            <div>
                <label class="text-xs font-medium">{{ t('gap.item.documented') }}</label>
                <Select2
                    v-model="documented"
                    :values="levels"
                    :disabled="readOnly"
                    :display="levelLabel"
                    :placeholder="t('gap.item.level_placeholder')"
                    test-id="gap-documented-level"
                />
            </div>
            <div>
                <label class="text-xs font-medium">{{ t('gap.item.implemented') }}</label>
                <Select2
                    v-model="implemented"
                    :values="levels"
                    :disabled="readOnly || documented?.isNotApplicable"
                    :display="levelLabel"
                    :placeholder="t('gap.item.level_placeholder')"
                    test-id="gap-implemented-level"
                />
            </div>
        </div>
        <div v-else>
            <label class="text-xs font-medium">{{ t('gap.item.result') }}</label>
            <Select2
                v-model="documented"
                :values="levels"
                :disabled="readOnly"
                :display="levelLabel"
                :placeholder="t('gap.item.level_placeholder')"
                test-id="gap-result-level"
            />
        </div>

        <div v-if="documented?.isNotApplicable">
            <label class="text-xs font-medium">{{ t('gap.item.na_justification') }}</label>
            <textarea
                v-model="naJustification"
                :disabled="readOnly"
                class="mt-1 w-full rounded border border-neutral-300 px-2 py-1 text-sm"
                rows="2"
                test-id="gap-na-justification"
            />
        </div>

        <div v-if="item.isGap" class="space-y-2 border-t pt-3">
            <textarea v-model="gapDescription" :disabled="readOnly" class="w-full rounded border px-2 py-1 text-sm" :placeholder="t('gap.item.gap_description')" />
            <textarea v-model="recommendedAction" :disabled="readOnly" class="w-full rounded border px-2 py-1 text-sm" :placeholder="t('gap.item.recommended_action')" />
            <Select2 v-model="owner" :values="users" :disabled="readOnly" :display="userLabel" :placeholder="t('gap.item.owner')" />
            <Select2
                v-model="priority"
                :values="priorityOptions"
                :disabled="readOnly"
                :display="(p?: PriorityOpt) => p?.label || ''"
                :placeholder="t('gap.item.priority_placeholder')"
            />
        </div>

        <AppButton v-if="!readOnly" type="button" buttonStyle="secondary" :loading="saving" test-id="gap-item-save" @click="save">
            {{ t('gap.item.save') }}
        </AppButton>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Select2 from '../Select2.vue'
import AppButton from '../AppButton.vue'
import type { GapItem, GapItemPriority, GapScaleLevel } from './endpoints'
import { GAP_ERROR_I18N_PREFIX, gapApiErrorBody, updateGapItem } from './endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'

type PriorityOpt = { id: GapItemPriority; label: string }

const props = defineProps<{
    item: GapItem
    levels: GapScaleLevel[]
    users: { id: string; fname?: string; lname?: string }[]
    readOnly: boolean
}>()

const emit = defineEmits<{ saved: [GapItem] }>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const saving = ref(false)
const documented = ref<GapScaleLevel | null>(null)
const implemented = ref<GapScaleLevel | null>(null)
const naJustification = ref(props.item.notApplicableJustification || '')
const gapDescription = ref(props.item.gapDescription || '')
const recommendedAction = ref(props.item.recommendedAction || '')
const owner = ref<{ id: string; fname?: string; lname?: string } | null>(null)
const priority = ref<PriorityOpt | null>(null)

const priorityOptions = computed<PriorityOpt[]>(() => [
    { id: 'high', label: t('gap.priority.high') },
    { id: 'medium', label: t('gap.priority.medium') },
    { id: 'low', label: t('gap.priority.low') },
])

function levelLabel(level?: GapScaleLevel | null) {
    return level?.label || ''
}

function userLabel(u?: { fname?: string; lname?: string }) {
    return `${u?.fname || ''} ${u?.lname || ''}`.trim()
}

function syncFromItem() {
    documented.value = props.levels.find((l) => l.id === props.item.documentedLevelId) || null
    implemented.value = props.levels.find((l) => l.id === props.item.implementedLevelId) || null
    owner.value = props.users.find((u) => u.id === props.item.ownerId) || null
    priority.value =
        priorityOptions.value.find((p) => p.id === props.item.priority) || null
}

watch(() => props.item, syncFromItem, { immediate: true })

async function save() {
    saving.value = true
    try {
        const updated = await updateGapItem(authStore, props.item.id, {
            documentedLevelId: documented.value?.id ?? null,
            implementedLevelId: implemented.value?.id ?? null,
            notApplicableJustification: naJustification.value,
            gapDescription: gapDescription.value,
            recommendedAction: recommendedAction.value,
            ownerId: owner.value?.id ?? null,
            priority: priority.value?.id ?? null,
        })
        emit('saved', updated)
        toast.showToast(t("common.success"), t('gap.item.toast_saved'), "success")
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(gapApiErrorBody(e), t, GAP_ERROR_I18N_PREFIX) || t('gap.item.toast_save_failed'),
            'error',
        )
    } finally {
        saving.value = false
    }
}
</script>