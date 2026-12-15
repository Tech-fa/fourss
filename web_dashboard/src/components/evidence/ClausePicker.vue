<template>
    <div class="space-y-4" test-id="clause-picker">
        <div>
            <label class="block text-sm text-neutral-600 mb-1" for="clause-picker-version">
                {{ t('evidence.picker.version_label') }}
            </label>
            <Select2
                id="clause-picker-version"
                v-model="selectedVersionId"
                :values="versionOptions"
                :display="versionLabel"
                :placeholder="t('evidence.picker.version_placeholder')"
                test-id="clause-picker-version-select"
            />
        </div>
        <div v-if="loadingClauses" class="text-sm text-neutral-500" test-id="clause-picker-loading">
            {{ t('evidence.picker.loading_clauses') }}
        </div>
        <ClauseTree v-else-if="clauses.length" :clauses="clauses" @select="toggleClause" />
        <p v-else-if="selectedVersionId" class="text-sm text-neutral-500" test-id="clause-picker-empty">
            {{ t('evidence.picker.no_clauses') }}
        </p>
        <div v-if="selectedClauseIds.length" class="text-sm text-neutral-700" test-id="clause-picker-selected">
            {{ t('evidence.picker.selected_count', { count: selectedClauseIds.length }) }}
        </div>
        <label class="block text-sm text-neutral-600" for="clause-picker-note">
            {{ t('evidence.picker.note_label') }}
        </label>
        <textarea
            id="clause-picker-note"
            v-model="note"
            name="evidenceLinkNote"
            rows="2"
            class="w-full rounded-lg border border-neutral-300 p-2 text-sm"
            :placeholder="t('evidence.picker.note_placeholder')"
            test-id="clause-picker-note"
        />
        <div class="flex justify-end gap-2">
            <AppButton type="button" button-style="secondary" test-id="clause-picker-cancel" @click="onCancelClick">
                {{ t('common.cancel') }}
            </AppButton>
            <AppButton
                type="button"
                button-style="primary"
                :disabled="!selectedClauseIds.length"
                :loading="submittingFlag"
                test-id="clause-picker-submit"
                @click="submit"
            >
                {{ t('evidence.picker.add_links') }}
            </AppButton>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, unref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import Select2 from '../Select2.vue'
import ClauseTree from '../standards/ClauseTree.vue'
import { fetchStandardsLibrary, fetchVersionClauses, type PublicClause } from '../standards/endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import { EVIDENCE_ERROR_I18N_PREFIX } from './endpoints'

const props = defineProps<{
    submitting?: boolean
    excludeClauseIds?: string[]
    onCancel?: () => void
    onSubmit?: (payload: { clauseIds: string[]; note?: string }) => void
}>()

const submittingFlag = computed(() => Boolean(unref(props.submitting as boolean | undefined)))

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToast()

type VersionOption = { id: string; label: string }

const versionOptions = ref<VersionOption[]>([])
const selectedVersionId = ref('')
const clauses = ref<PublicClause[]>([])
const loadingClauses = ref(false)
const selectedClauseIds = ref<string[]>([])
const note = ref('')

const versionLabel = (item: VersionOption | null) => item?.label ?? ''

const excludeSet = computed(() => new Set(props.excludeClauseIds ?? []))

function toggleClause(clauseId: string) {
    if (excludeSet.value.has(clauseId)) {
        return
    }
    const idx = selectedClauseIds.value.indexOf(clauseId)
    if (idx >= 0) {
        selectedClauseIds.value.splice(idx, 1)
    } else {
        selectedClauseIds.value.push(clauseId)
    }
}

async function loadVersions() {
    try {
        const library = await fetchStandardsLibrary(auth)
        const versions: VersionOption[] = []
        for (const standard of library) {
            for (const version of standard.versions) {
                versions.push({
                    id: version.id,
                    label: `${standard.shortName || standard.name} — ${version.label}`,
                })
            }
        }
        versionOptions.value = versions
        if (versions.length && !selectedVersionId.value) {
            selectedVersionId.value = versions[0].id
        }
    } catch (error: unknown) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage((error as { response?: { data?: unknown } })?.response?.data, t, EVIDENCE_ERROR_I18N_PREFIX) ||
                t('evidence.picker.load_versions_failed'),
            'error',
        )
    }
}

async function loadClauses(versionId: string) {
    if (!versionId) {
        clauses.value = []
        return
    }
    loadingClauses.value = true
    selectedClauseIds.value = []
    try {
        clauses.value = await fetchVersionClauses(versionId, auth)
    } catch (error: unknown) {
        clauses.value = []
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage((error as { response?: { data?: unknown } })?.response?.data, t, EVIDENCE_ERROR_I18N_PREFIX) ||
                t('evidence.picker.load_clauses_failed'),
            'error',
        )
    } finally {
        loadingClauses.value = false
    }
}

function onCancelClick() {
    props.onCancel?.()
}

function submit() {
    if (!selectedClauseIds.value.length) return
    const trimmed = note.value.trim()
    props.onSubmit?.({
        clauseIds: [...selectedClauseIds.value],
        note: trimmed || undefined,
    })
}

onMounted(loadVersions)
watch(selectedVersionId, (id) => loadClauses(id))
</script>