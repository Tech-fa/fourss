<template>
    <section
        class="rounded-lg border border-neutral-200 bg-white p-4"
        :aria-label="t('legalRegister.panel.title')"
        test-id="legal-requirements-panel"
    >
        <h3
            class="text-sm font-semibold text-neutral-800 mb-3 flex flex-wrap items-center justify-between gap-2"
            test-id="legal-requirements-heading"
        >
            {{ t('legalRegister.panel.title') }}
            <Can v-if="canEdit" subject="legal_requirements" :actions="['update']">
                <AppButton
                    type="button"
                    buttonStyle="secondary"
                    test-id="legal-requirements-link-button"
                    @click="openLinkDialog"
                >
                    {{ t('legalRegister.panel.link') }}
                </AppButton>
            </Can>
        </h3>
        <p v-if="loading" class="text-sm text-neutral-500">{{ t('legalRegister.panel.loading') }}</p>
        <p v-else-if="error" class="text-sm text-red-600">{{ error }}</p>
        <p v-else-if="!items.length" class="text-sm text-neutral-500">
            {{ t('legalRegister.panel.empty') }}
        </p>
        <ul v-else class="space-y-2" test-id="legal-requirements-list">
            <li
                v-for="item in items"
                :key="item.id"
                class="border border-neutral-100 rounded-md p-3 text-sm flex flex-wrap justify-between gap-2"
            >
                <div>
                    <RouterLink
                        class="font-medium text-teal-700 hover:underline"
                        :to="`/plan/legal-register/requirements/${item.id}`"
                    >
                        {{ item.instrumentCitation }} — {{ item.section }}
                    </RouterLink>
                    <p class="text-neutral-600 mt-1">{{ item.summary }}</p>
                </div>
                <Can v-if="canEdit" subject="legal_requirements" :actions="['update']">
                    <AppButton
                        type="button"
                        buttonStyle="secondary"
                        test-id="legal-requirements-unlink"
                        @click="unlink(item)"
                    >
                        {{ t('legalRegister.panel.unlink') }}
                    </AppButton>
                </Can>
            </li>
        </ul>

        <RequirementLinkDialog
            v-if="linkDialogOpen"
            :record-type="recordType"
            :record-id="recordId"
            @close="linkDialogOpen = false"
            @linked="onLinked"
        />
    </section>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import Can from '@/components/Can.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import RequirementLinkDialog from './requirement-link-dialog.vue'
import {
    getRequirementLinks,
    LEGAL_ERROR_I18N_PREFIX,
    replaceRequirementLinks,
    requirementsByRecord,
    type LegalRequirementSummary,
} from './endpoints'

const props = defineProps<{
    recordType: string
    recordId: string
    canEdit?: boolean
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const items = ref<LegalRequirementSummary[]>([])
const loading = ref(false)
const error = ref('')
const linkDialogOpen = ref(false)

const load = async () => {
    if (!props.recordType || !props.recordId) return
    loading.value = true
    error.value = ''
    try {
        items.value = await requirementsByRecord(props.recordType, props.recordId, authStore)
    } catch (e: any) {
        error.value =
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
            t('legalRegister.panel.load_failed')
    } finally {
        loading.value = false
    }
}

const openLinkDialog = () => {
    linkDialogOpen.value = true
}

const onLinked = () => {
    linkDialogOpen.value = false
    void load()
}

const unlink = async (item: LegalRequirementSummary) => {
    try {
        const current = await getRequirementLinks(item.id, authStore)
        const links = current.links
            .filter(
                (l) =>
                    !(l.recordType === props.recordType && l.recordId === props.recordId),
            )
            .map((l) => ({ recordType: l.recordType, recordId: l.recordId }))
        await replaceRequirementLinks(item.id, links, authStore)
        toast.showToast(t('common.success'), t('legalRegister.panel.unlinked'), 'success')
        await load()
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                t('legalRegister.panel.unlink_failed'),
            'error',
        )
    }
}

onMounted(load)
watch(() => [props.recordType, props.recordId], load)
</script>