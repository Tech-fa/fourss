<template>
    <main id="main-content" class="p-6">
        <div class="bg-white rounded-lg border p-6" test-id="hazard-types-tree">
            <div class="flex items-center justify-between mb-6">
                <div>
                    <h2 class="text-lg mb-1">{{ t('hazards.hazard_types.title') }}</h2>
                    <p class="text-neutral-600 text-sm">
                        {{ t('hazards.hazard_types.subtitle') }}
                    </p>
                </div>
                <Can subject="hazard_types" :actions="['create']">
                    <IconTooltipButton
                        buttonStyle="primary"
                        class="flex items-center gap-2"
                        test-id="add-hazard-type-button"
                        :text="t('hazards.hazard_types.add_button')"
                        iconClass="fa-solid fa-plus"
                        @click="openModal()"
                    />
                </Can>
            </div>

            <div v-if="isLoading" class="text-sm text-neutral-500">
                {{ t('common.loading') }}
            </div>
            <div v-else-if="!tree.length" class="text-sm text-neutral-500">
                {{ t('hazards.hazard_types.empty') }}
            </div>
            <div v-else class="space-y-1">
                <HazardTypeTreeRow
                    v-for="node in tree"
                    :key="node.id"
                    :node="node"
                    :depth="0"
                    @edit="(row) => openModal(row)"
                    @delete="handleDelete"
                />
            </div>
        </div>
    </main>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { useDialog } from '@/stores/dialog'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import HazardTypeModal from './hazard-type-modal.vue'
import HazardTypeTreeRow from './hazard-type-tree-row.vue'
import {
    createHazardType,
    deleteHazardType,
    getHazardTypeTree,
    HAZARDS_ERROR_I18N_PREFIX,
    updateHazardType,
    type HazardType
} from './endpoints'
import { formatApiErrorMessage } from '@/util/util'
import IconTooltipButton from '../IconTooltipButton.vue'
import Can from '../Can.vue'

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const dialogStore = useDialog()

const isLoading = ref(false)
const formLoading = ref(false)
const tree = ref<HazardType[]>([])

const fetchTree = async () => {
    isLoading.value = true
    try {
        const response = await getHazardTypeTree(authStore)
        tree.value = response?.data || []
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, HAZARDS_ERROR_I18N_PREFIX) ||
                t('hazards.hazard_types.toast_fetch_failed'),
            'error'
        )
        tree.value = []
    } finally {
        isLoading.value = false
    }
}

const parentCategories = () =>
    tree.value.filter((n) => n.isSystem && !n.parentId)

const openModal = (row?: HazardType) => {
    dialogStore.openDialog(HazardTypeModal, {
        isEditMode: !!row,
        loading: formLoading,
        initialData: row,
        parentOptions: parentCategories(),
        onClose: dialogStore.closeDialog,
        onSubmit: async (data: { id?: string; name: string; parentId?: string }) => {
            try {
                formLoading.value = true
                if (row?.id) {
                    await updateHazardType(
                        row.id,
                        {
                            id: row.id,
                            name: data.name
                        },
                        authStore
                    )
                } else {
                    await createHazardType(
                        {
                            name: data.name,
                            parentId: data.parentId
                        },
                        authStore
                    )
                }
                toast.showToast(
                    t('common.success'),
                    t('hazards.hazard_types.toast_saved'),
                    'success'
                )
                dialogStore.closeDialog()
                await fetchTree()
            } catch (error: any) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, HAZARDS_ERROR_I18N_PREFIX) ||
                        t('hazards.hazard_types.toast_save_failed'),
                    'error'
                )
            } finally {
                formLoading.value = false
            }
        }
    })
}

const handleDelete = async (item: HazardType) => {
    dialogStore.openDialog(ConfirmDialog, {
        message: t('hazards.hazard_types.delete_confirm'),
        onConfirm: async () => {
            try {
                await deleteHazardType(item.id, authStore)
                toast.showToast(
                    t('common.success'),
                    t('hazards.hazard_types.toast_deleted'),
                    'success'
                )
                await fetchTree()
            } catch (error: any) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, HAZARDS_ERROR_I18N_PREFIX) ||
                        t('hazards.hazard_types.toast_delete_failed'),
                    'error'
                )
            } finally {
                dialogStore.closeDialog()
            }
        },
        onCancel: dialogStore.closeDialog
    })
}

onMounted(() => {
    void fetchTree()
})
</script>