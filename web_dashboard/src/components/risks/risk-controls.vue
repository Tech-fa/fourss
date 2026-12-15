<template>
    <div id="existing-controls" test-id="risk-existing-controls">
        <div class="flex items-center justify-end mb-3">
            <Can v-if="canEdit" :subjects="['risks']" :actions="['update']">
                <AppButton
                    buttonStyle="secondary"
                    type="button"
                    test-id="add-risk-control-button"
                    @click="openModal()"
                >
                    {{ t('risks.risk_controls.add_button') }}
                </AppButton>
            </Can>
        </div>

        <p
            v-if="!loading && !controls.length"
            class="text-sm text-neutral-500"
            test-id="risk-controls-empty"
        >
            {{ t('risks.risk_controls.empty') }}
        </p>

        <div v-else class="space-y-3">
            <div
                v-for="control in controls"
                :key="control.id"
                class="bg-neutral-50 p-4 rounded-md"
                :test-id="`risk-control-card-${control.id}`"
            >
                <div class="flex items-start justify-between gap-3">
                    <div class="min-w-0 space-y-1">
                        <span
                            class="inline-block px-2 py-0.5 text-xs rounded bg-white border border-neutral-200"
                            :test-id="`risk-control-hierarchy-${control.id}`"
                        >
                            {{ hierarchyLabel(control.hierarchyLevel) }}
                        </span>
                        <p class="text-sm text-neutral-900 whitespace-pre-wrap">
                            {{ control.description }}
                        </p>
                        <p
                            v-if="control.legalRequirementIds?.length"
                            class="text-xs text-neutral-600"
                            :test-id="`risk-control-legal-count-${control.id}`"
                        >
                            {{
                                t('risks.risk_controls.legal_count', {
                                    count: control.legalRequirementIds.length
                                })
                            }}
                        </p>
                    </div>
                    <Can v-if="canEdit" :subjects="['risks']" :actions="['update']">
                        <div class="flex gap-1 shrink-0">
                            <AppButton
                                buttonStyle="secondary"
                                class="!p-1"
                                type="button"
                                :test-id="`edit-risk-control-${control.id}`"
                                @click="openModal(control)"
                            >
                                <i class="fa-solid fa-pen-to-square"></i>
                            </AppButton>
                            <AppButton
                                buttonStyle="secondary"
                                class="!p-1"
                                type="button"
                                :warn-before="t('risks.risk_controls.delete_confirm')"
                                :test-id="`delete-risk-control-${control.id}`"
                                @click="removeControl(control.id)"
                            >
                                <i class="fa-solid fa-trash"></i>
                            </AppButton>
                        </div>
                    </Can>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import type { RiskControl } from '@/util/interfaces'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { useDialog } from '@/stores/dialog'
import { formatApiErrorMessage } from '@/util/util'
import {
    createRiskControl,
    deleteRiskControl,
    listRiskControls,
    RISKS_ERROR_I18N_PREFIX,
    updateRiskControl
} from './endpoints'
import RiskControlModal from './risk-control-modal.vue'
import { sortControlsByHierarchy } from './risk-controls-utils'

const props = defineProps<{
    assessmentId: string
    riskId: string
    canEdit?: boolean
    initialControls?: RiskControl[]
}>()

const emit = defineEmits<{ updated: [controls: RiskControl[]] }>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const dialog = useDialog()

const loading = ref(false)
const saving = ref(false)
const controls = ref<RiskControl[]>(props.initialControls ?? [])

const canLinkLegal = true

const hierarchyLabel = (level: string) => {
    const key = `immediateActions.hierarchy.${level}`
    return t(key)
}

const load = async () => {
    loading.value = true
    try {
        const rows = await listRiskControls(props.assessmentId, props.riskId, authStore)
        controls.value = sortControlsByHierarchy(rows)
        emit('updated', controls.value)
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, RISKS_ERROR_I18N_PREFIX) ||
                t('risks.risk_controls.load_failed'),
            'error'
        )
    } finally {
        loading.value = false
    }
}

const openModal = (row?: RiskControl) => {
    dialog.openDialog(RiskControlModal, {
        isEdit: !!row,
        loading: saving,
        initialData: row,
        canLinkLegal,
        onClose: () => dialog.closeDialog(),
        onSubmit: async (values: {
            description: string
            hierarchyLevel: string
            legalRequirementIds: string[]
        }) => {
            saving.value = true
            try {
                if (row?.id) {
                    await updateRiskControl(
                        props.assessmentId,
                        props.riskId,
                        row.id,
                        values,
                        authStore
                    )
                } else {
                    await createRiskControl(
                        props.assessmentId,
                        props.riskId,
                        values,
                        authStore
                    )
                }
                toast.showToast(t('common.success'), t('risks.risk_controls.saved'), 'success')
                dialog.closeDialog()
                await load()
            } catch (error: any) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, RISKS_ERROR_I18N_PREFIX) ||
                        t('risks.risk_controls.save_failed'),
                    'error'
                )
                throw error
            } finally {
                saving.value = false
            }
        }
    })
}

const removeControl = async (controlId: string) => {
    try {
        await deleteRiskControl(props.assessmentId, props.riskId, controlId, authStore)
        toast.showToast(t('common.success'), t('risks.risk_controls.deleted'), 'success')
        await load()
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, RISKS_ERROR_I18N_PREFIX) ||
                t('risks.risk_controls.delete_failed'),
            'error'
        )
    }
}

watch(
    () => props.initialControls,
    (rows) => {
        if (rows) controls.value = rows
    }
)

onMounted(() => {
    if (!props.initialControls?.length) {
        void load()
    }
})
</script>