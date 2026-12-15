<template>
    <section
        class="rounded-lg border border-neutral-200 bg-white p-4"
        :aria-label="t('evidence.panel.title')"
        test-id="clause-links-panel"
    >
        <h3 class="text-sm font-semibold text-neutral-800 mb-3 flex flex-wrap items-center justify-between gap-2" test-id="clause-links-heading">
            {{ t('evidence.panel.title') }}
            <Can v-if="canEdit" subject="evidence_links" :actions="['create']">
                <AppButton
                    type="button"
                    button-style="secondary"
                    test-id="clause-links-add-button"
                    @click="openPicker"
                >
                    {{ t('evidence.panel.add') }}
                </AppButton>
            </Can>
        </h3>
        <p v-if="loading" class="text-sm text-neutral-500" test-id="clause-links-loading">
            {{ t('evidence.panel.loading') }}
        </p>
        <p v-else-if="loadError" class="text-sm text-red-600" test-id="clause-links-error">{{ loadError }}</p>
        <p v-else-if="!links.length" class="text-sm text-neutral-500" test-id="clause-links-empty">
            {{ t('evidence.panel.empty') }}
        </p>
        <template v-else>
        <div
            v-for="group in groupedLinks"
            :key="group.standardVersionLabel"
            class="mb-4 last:mb-0"
            :test-id="`clause-links-group-${group.standardVersionId}`"
        >
            <h4 class="text-xs font-medium uppercase tracking-wide text-neutral-500 mb-2">
                {{ group.standardVersionLabel }}
            </h4>
            <ul class="space-y-3">
                <li
                    v-for="link in group.links"
                    :key="link.id"
                    class="border border-neutral-100 rounded-md p-3 text-sm"
                    :test-id="`clause-link-${link.id}`"
                >
                    <div class="flex flex-wrap items-start justify-between gap-2">
                        <div>
                            <span class="font-medium text-neutral-900">{{ link.clauseNumber }}</span>
                            <span class="text-neutral-600"> — {{ link.clauseTitle }}</span>
                        </div>
                        <div class="flex flex-wrap gap-1">
                            <span
                                class="text-xs px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700"
                                :test-id="`clause-link-source-${link.id}`"
                            >
                                {{ sourceLabel(link.source) }}
                            </span>
                            <span
                                v-if="!link.clauseApplicable"
                                class="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-900"
                            >
                                {{ t('evidence.panel.not_applicable') }}
                            </span>
                            <span
                                v-if="link.resolvedVersion"
                                class="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-800"
                                :test-id="`clause-link-version-${link.id}`"
                            >
                                {{
                                    link.resolvedVersion.pinned
                                        ? t('evidence.panel.version_pinned', {
                                              label: link.resolvedVersion.label,
                                          })
                                        : t('evidence.panel.version_current', {
                                              label: link.resolvedVersion.label,
                                          })
                                }}
                            </span>
                        </div>
                    </div>
                    <p v-if="link.note" class="mt-2 text-neutral-600" :test-id="`clause-link-note-${link.id}`">
                        {{ link.note }}
                    </p>
                    <div
                        v-if="supportsPin && link.resolvedVersion && canEdit"
                        class="mt-2 flex flex-wrap items-center gap-2"
                    >
                        <Can subject="evidence_links" :actions="['update']">
                            <AppButton
                                type="button"
                                button-style="secondary"
                                class="text-xs!"
                                :loading="pinningId === link.id"
                                :test-id="`clause-link-pin-toggle-${link.id}`"
                                @click="togglePin(link)"
                            >
                                {{
                                    link.resolvedVersion.pinned
                                        ? t('evidence.panel.unpin_version')
                                        : t('evidence.panel.pin_version')
                                }}
                            </AppButton>
                        </Can>
                    </div>
                    <Can v-if="canEdit" subject="evidence_links" :actions="['delete']">
                        <AppButton
                            type="button"
                            button-style="danger"
                            class="mt-2"
                            :test-id="`clause-link-remove-${link.id}`"
                            :warn-before="t('evidence.panel.remove_confirm')"
                            :loading="removingId === link.id"
                            @click="removeLink(link.id)"
                        >
                            {{ t('evidence.panel.remove') }}
                        </AppButton>
                    </Can>
                </li>
            </ul>
        </div>
        </template>
        <AiSuggestionsPanel
            :record-type="recordType"
            :record-id="recordId"
            :can-edit="canEdit"
        />
    </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import AiSuggestionsPanel from '@/components/ai/AiSuggestionsPanel.vue'
import ClausePicker from './ClausePicker.vue'
import {
    createEvidenceLinks,
    deleteEvidenceLink,
    EVIDENCE_ERROR_I18N_PREFIX,
    listEvidenceLinksForRecord,
    pinEvidenceLink,
    type EvidenceLink,
    type EvidenceLinkSource,
} from './endpoints'
import { useAuthStore } from '@/stores/auth'
import { useDialog } from '@/stores/dialog'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'

const props = defineProps<{
    recordType: string
    recordId: string
    recordVersionId?: string
    canEdit?: boolean
}>()

const { t } = useI18n()
const auth = useAuthStore()
const dialog = useDialog()
const toast = useToast()

const loading = ref(false)
const loadError = ref<string | null>(null)
const links = ref<EvidenceLink[]>([])
const removingId = ref<string | null>(null)
const pinningId = ref<string | null>(null)
const pickerSubmitting = ref(false)

const supportsPin = computed(() => props.recordType === 'document')

const groupedLinks = computed(() => {
    const map = new Map<
        string,
        { standardVersionId: string; standardVersionLabel: string; links: EvidenceLink[] }
    >()
    for (const link of links.value) {
        const key = link.standardVersionId
        if (!map.has(key)) {
            map.set(key, {
                standardVersionId: link.standardVersionId,
                standardVersionLabel: link.standardVersionLabel,
                links: [],
            })
        }
        map.get(key)!.links.push(link)
    }
    return [...map.values()].sort((a, b) =>
        a.standardVersionLabel.localeCompare(b.standardVersionLabel),
    )
})

const excludeClauseIds = computed(() => links.value.map((l) => l.clauseId))

function sourceLabel(source: EvidenceLinkSource) {
    const key = `evidence.panel.source_${source}`
    const translated = t(key)
    return translated === key ? source : translated
}

async function load() {
    if (!props.recordType || !props.recordId) {
        links.value = []
        return
    }
    loading.value = true
    loadError.value = null
    try {
        const page = await listEvidenceLinksForRecord(props.recordType, props.recordId, auth)
        links.value = page.items
    } catch (error: unknown) {
        console.error(error)
        loadError.value =
            formatApiErrorMessage((error as { response?: { data?: unknown } })?.response?.data, t, EVIDENCE_ERROR_I18N_PREFIX) ||
            t('evidence.panel.load_error')
        links.value = []
    } finally {
        loading.value = false
    }
}

function openPicker() {
    dialog.openDialog(ClausePicker, {
        excludeClauseIds: excludeClauseIds.value,
        submitting: pickerSubmitting,
        onCancel: () => dialog.closeDialog(),
        onSubmit: async (payload: { clauseIds: string[]; note?: string }) => {
            pickerSubmitting.value = true
            try {
                await createEvidenceLinks(
                    {
                        recordType: props.recordType,
                        recordId: props.recordId,
                        recordVersionId: props.recordVersionId,
                        clauseIds: payload.clauseIds,
                        note: payload.note,
                    },
                    auth,
                )
                toast.showToast(t('common.success'), t('evidence.panel.added'), 'success')
                dialog.closeDialog()
                await load()
            } catch (error: unknown) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(
                        (error as { response?: { data?: unknown } })?.response?.data,
                        t,
                        EVIDENCE_ERROR_I18N_PREFIX,
                    ) || t('evidence.panel.add_failed'),
                    'error',
                )
            } finally {
                pickerSubmitting.value = false
            }
        },
    })
}

async function removeLink(id: string) {
    removingId.value = id
    try {
        await deleteEvidenceLink(id, auth)
        toast.showToast(t('common.success'), t('evidence.panel.removed'), 'success')
        await load()
    } catch (error: unknown) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage((error as { response?: { data?: unknown } })?.response?.data, t, EVIDENCE_ERROR_I18N_PREFIX) ||
                t('evidence.panel.remove_failed'),
            'error',
        )
    } finally {
        removingId.value = null
    }
}

async function togglePin(link: EvidenceLink) {
    if (!link.resolvedVersion) return
    pinningId.value = link.id
    try {
        const nextVersionId = link.resolvedVersion.pinned
            ? null
            : props.recordVersionId || link.resolvedVersion.id
        await pinEvidenceLink(link.id, nextVersionId, auth)
        await load()
    } catch (error: unknown) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage((error as { response?: { data?: unknown } })?.response?.data, t, EVIDENCE_ERROR_I18N_PREFIX) ||
                t('evidence.panel.pin_failed'),
            'error',
        )
    } finally {
        pinningId.value = null
    }
}

onMounted(load)
watch(() => [props.recordType, props.recordId], load)
</script>