<template>
    <section class="space-y-4" test-id="legal-requirement-links-tab">
        <p v-if="hiddenCount" class="text-xs text-neutral-500">
            {{ t('legalRegister.requirement.links_hidden', { count: hiddenCount }) }}
        </p>
        <div v-if="canEdit" class="grid gap-3 md:grid-cols-2">
            <div>
                <label class="text-sm font-medium">{{ t('legalRegister.requirement.link_type') }}</label>
                <Select2
                    v-model="selectedType"
                    :values="typeOptions"
                    :display="(o: Option) => o.label"
                    :placeholder="t('legalRegister.filters.any')"
                    class="mt-1"
                />
            </div>
            <div>
                <label class="text-sm font-medium">{{ t('legalRegister.requirement.link_record') }}</label>
                <SearcheableApiSelect2
                    v-model="selectedRecord"
                    :results="recordResults"
                    :display="(r: SearchRow) => r.title"
                    :changeQuery="onRecordQuery"
                    :placeholder="t('legalRegister.requirement.link_search')"
                    class="mt-1"
                />
            </div>
        </div>
        <div v-if="canEdit" class="flex justify-end">
            <AppButton buttonStyle="primary" type="button" :disabled="!canAdd || saving" @click="addLink">
                {{ t('legalRegister.requirement.add_link') }}
            </AppButton>
        </div>
        <ul class="divide-y border rounded-md">
            <li
                v-for="link in links"
                :key="`${link.recordType}:${link.recordId}`"
                class="flex justify-between items-center px-3 py-2 text-sm"
            >
                <a :href="link.link" class="text-teal-700 hover:underline">{{ link.title }}</a>
                <span class="text-xs text-neutral-400">{{ link.recordType }}</span>
                <AppButton
                    v-if="canEdit"
                    buttonStyle="secondary"
                    type="button"
                    @click="removeLink(link)"
                >
                    {{ t('legalRegister.requirement.remove_link') }}
                </AppButton>
            </li>
        </ul>
        <p v-if="!links.length" class="text-sm text-neutral-500">{{ t('legalRegister.requirement.links_empty') }}</p>
    </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import Select2 from '@/components/Select2.vue'
import SearcheableApiSelect2 from '@/components/SearcheableApiSelect2.vue'
import { apiGet } from '@/util/api'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    getRequirementLinks,
    LEGAL_ERROR_I18N_PREFIX,
    listLinkTypes,
    replaceRequirementLinks,
    type ResolvedLegalLink,
} from './endpoints'

type Option = { id: string; label: string }
type SearchRow = { id: string; title: string; recordType: string }

const props = defineProps<{
    requirementId: string
    canEdit?: boolean
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const links = ref<ResolvedLegalLink[]>([])
const hiddenCount = ref(0)
const linkTypes = ref<string[]>([])
const selectedType = ref<Option | null>(null)
const selectedRecord = ref<SearchRow | null>(null)
const recordResults = ref<SearchRow[]>([])
const saving = ref(false)

const typeOptions = computed(() =>
    linkTypes.value.map((id) => ({
        id,
        label: t(`legalRegister.linkTypes.${id}`, id),
    })),
)

const canAdd = computed(
    () => Boolean(selectedType.value && selectedRecord.value && props.canEdit),
)

const load = async () => {
    const res = await getRequirementLinks(props.requirementId, authStore)
    links.value = res.links
    hiddenCount.value = res.hiddenCount
}

const onRecordQuery = async (query: string) => {
    const type = selectedType.value?.id
    if (!type || !query.trim()) {
        recordResults.value = []
        return
    }
    if (type === 'hazard') {
        const page = await apiGet<{ data: { id: string; name: string }[] }>(
            `/hazards?search=${encodeURIComponent(query.trim())}&perPage=15`,
            authStore,
        )
        recordResults.value = page.data.map((h) => ({
            id: h.id,
            title: h.name,
            recordType: type,
        }))
    } else if (type === 'document') {
        const page = await apiGet<{ data: { id: string; name: string }[] }>(
            `/documents?search=${encodeURIComponent(query.trim())}&perPage=15`,
            authStore,
        )
        recordResults.value = page.data.map((d) => ({
            id: String(d.id),
            title: d.name,
            recordType: type,
        }))
    } else if (type === 'risk_assessment') {
        const page = await apiGet<{ data: { id: string; name: string }[] }>(
            `/risks/assessments?search=${encodeURIComponent(query.trim())}&perPage=15`,
            authStore,
        )
        recordResults.value = page.data.map((r) => ({
            id: String(r.id),
            title: r.name,
            recordType: type,
        }))
    } else {
        recordResults.value = []
    }
}

const toPayload = () =>
    links.value.map((l) => ({ recordType: l.recordType, recordId: l.recordId }))

const persist = async (next: { recordType: string; recordId: string }[]) => {
    saving.value = true
    try {
        const res = await replaceRequirementLinks(props.requirementId, next, authStore)
        links.value = res.links
        hiddenCount.value = res.hiddenCount
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                t('legalRegister.requirement.links_save_failed'),
            'error',
        )
        throw e
    } finally {
        saving.value = false
    }
}

const addLink = async () => {
    if (!selectedType.value || !selectedRecord.value) return
    const next = [
        ...toPayload(),
        {
            recordType: selectedType.value.id,
            recordId: selectedRecord.value.id,
        },
    ]
    await persist(next)
    selectedRecord.value = null
    toast.showToast(t('common.success'), t('legalRegister.requirement.link_added'), 'success')
}

const removeLink = async (link: ResolvedLegalLink) => {
    const next = toPayload().filter(
        (l) => !(l.recordType === link.recordType && l.recordId === link.recordId),
    )
    await persist(next)
}

onMounted(async () => {
    linkTypes.value = await listLinkTypes(authStore)
    if (linkTypes.value.length) {
        selectedType.value = {
            id: linkTypes.value[0],
            label: t(`legalRegister.linkTypes.${linkTypes.value[0]}`, linkTypes.value[0]),
        }
    }
    await load()
})

watch(
    () => props.requirementId,
    () => void load(),
)
</script>