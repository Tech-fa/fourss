<template>
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" test-id="legal-link-dialog">
        <div class="bg-white rounded-lg shadow-lg max-w-lg w-full p-6 space-y-4">
            <h2 class="text-lg font-semibold">{{ t('legalRegister.panel.link_dialog_title') }}</h2>
            <p class="text-sm text-neutral-600">{{ t('legalRegister.panel.link_dialog_hint') }}</p>
            <label class="block text-sm font-medium text-neutral-700">
                {{ t('legalRegister.panel.pick_requirement') }}
            </label>
            <SearcheableApiSelect2
                v-model="selected"
                :results="searchResults"
                :display="formatRequirement"
                :changeQuery="onSearchQuery"
                :placeholder="t('legalRegister.panel.search_placeholder')"
                test-id="legal-link-requirement-select"
            />
            <div class="flex justify-end gap-2 pt-2">
                <AppButton buttonStyle="secondary" type="button" @click="emit('close')">
                    {{ t('common.cancel') }}
                </AppButton>
                <AppButton
                    buttonStyle="primary"
                    type="button"
                    :disabled="!selected || saving"
                    @click="save"
                >
                    {{ t('legalRegister.panel.link_confirm') }}
                </AppButton>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import SearcheableApiSelect2 from '@/components/SearcheableApiSelect2.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    getRequirement,
    getRequirementLinks,
    LEGAL_ERROR_I18N_PREFIX,
    listRequirements,
    replaceRequirementLinks,
    type LegalRequirement,
} from './endpoints'

const props = defineProps<{
    recordType: string
    recordId: string
}>()

const emit = defineEmits<{ close: []; linked: [] }>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const selected = ref<LegalRequirement | null>(null)
const searchResults = ref<LegalRequirement[]>([])
const saving = ref(false)

const formatRequirement = (row?: LegalRequirement | null) => {
    if (!row) return ''
    const citation = row.instrument?.citation || ''
    return `${citation} — ${row.section}`
}

const onSearchQuery = async (query: string) => {
    const trimmed = query.trim()
    if (!trimmed) {
        searchResults.value = []
        return
    }
    const page = await listRequirements(authStore, { search: trimmed, perPage: 20, page: 1 })
    searchResults.value = await Promise.all(
        page.data.map((r) => getRequirement(r.id, authStore)),
    )
}

const save = async () => {
    if (!selected.value) return
    saving.value = true
    try {
        const current = await getRequirementLinks(selected.value.id, authStore)
        const key = `${props.recordType}:${props.recordId}`
        const next = [
            ...current.links.map((l) => ({
                recordType: l.recordType,
                recordId: l.recordId,
            })),
            { recordType: props.recordType, recordId: props.recordId },
        ].filter((v, i, arr) => {
            const k = `${v.recordType}:${v.recordId}`
            return arr.findIndex((x) => `${x.recordType}:${x.recordId}` === k) === i
        })
        if (
            next.some((l) => `${l.recordType}:${l.recordId}` === key) &&
            current.links.some((l) => `${l.recordType}:${l.recordId}` === key)
        ) {
            emit('linked')
            return
        }
        await replaceRequirementLinks(selected.value.id, next, authStore)
        toast.showToast(t('common.success'), t('legalRegister.panel.linked'), 'success')
        emit('linked')
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                t('legalRegister.panel.link_failed'),
            'error',
        )
    } finally {
        saving.value = false
    }
}
</script>