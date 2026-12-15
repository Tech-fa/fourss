<template>
    <main id="main-content" class="p-6" test-id="finding-grades-tab">
        <div class="flex items-center justify-between mb-6">
            <div>
                <h2 class="text-lg mb-1">{{ t('audit.finding_grades.title') }}</h2>
                <p class="text-neutral-600 text-sm">{{ t('audit.finding_grades.subtitle') }}</p>
            </div>
            <Can subject="audit_finding_grades" :actions="['create']">
                <AppButton button-style="primary" class="flex items-center gap-2" @click="openCreate" test-id="add-finding-grade-button">
                    <i class="fa-solid fa-plus"></i>
                    {{ t('audit.finding_grades.add_button') }}
                </AppButton>
            </Can>
        </div>
        <Table
            :cols="tableCols"
            :column-labels="columnLabels"
            :rows="tableRows"
            :entities="grades"
            :loading="loading"
            :hide-view="() => true"
            :hide-search="true"
            :total="grades.length"
            :page="1"
            :total-pages="1"
            :per-page="grades.length || 1"
            :entity-name="t('audit.finding_grades.entity_name')"
            subject="audit_finding_grades"
            :hide-delete="(row) => !!row?.isDefault"
            :hide-edit="() => false"
            :on-edit="handleEdit"
            :handle-delete="handleDelete"
            :on-success="fetchGrades"
            :on-next-page="noopPage"
            :on-previous-page="noopPage"
            :set-page="noopPage"
        />
    </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Table from '../Table.vue'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import ConfirmDialog from '../ConfirmDialog.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { useDialog } from '@/stores/dialog'
import { formatApiErrorMessage } from '@/util/util'
import type { AuditFindingGrade } from '@/util/interfaces'
import { gradeDisplayName } from '@/util/audit-grades'
import {
    createFindingGrade,
    deleteFindingGrade,
    listFindingGrades,
    updateFindingGrade
} from './endpoints'
import FindingGradeFormDialog from './finding-grade-form-dialog.vue'

const { t, locale } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const dialog = useDialog()

const grades = ref<AuditFindingGrade[]>([])
const loading = ref(true)
const noopPage = () => {}

const categoryLabel = (category: string) => {
    void locale.value
    const key = `audit.finding_grades.category.${category}`
    const translated = t(key)
    return translated === key ? category : translated
}

const tableCols = ['name', 'category', 'colour']

const columnLabels = computed(() => ({
    name: t('audit.finding_grades.col_name'),
    category: t('audit.finding_grades.col_category'),
    colour: t('audit.finding_grades.col_colour')
}))

const tableRows = computed(() =>
    grades.value.map((grade) => ({
        id: grade.id,
        name: gradeDisplayName(grade, t),
        category: categoryLabel(grade.category),
        colour: grade.colour,
        isDefault: grade.isDefault,
        raw: grade
    }))
)

const fetchGrades = async () => {
    loading.value = true
    try {
        grades.value = await listFindingGrades(authStore)
    } catch (error) {
        console.error(error)
        grades.value = []
    } finally {
        loading.value = false
    }
}

const openCreate = () => {
    dialog.openDialog(FindingGradeFormDialog, {
        isEdit: false,
        onClose: dialog.closeDialog,
        onSubmit: async (data: { name: string; category: string; colour: string }) => {
            try {
                await createFindingGrade(data, authStore)
                toast.showToast(t('common.success'), t('audit.finding_grades.toast_created'), 'success')
                dialog.closeDialog()
                await fetchGrades()
            } catch (error: any) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, 'errors.audit') ||
                        t('audit.finding_grades.toast_create_failed'),
                    'error'
                )
            }
        }
    })
}

const handleEdit = (row: any) => {
    const grade = row.raw as AuditFindingGrade
    dialog.openDialog(FindingGradeFormDialog, {
        isEdit: true,
        initial: {
            name: grade.name,
            category: grade.category,
            colour: grade.colour
        },
        lockCategory: grade.isDefault,
        onClose: dialog.closeDialog,
        onSubmit: async (data: { name: string; colour: string }) => {
            try {
                await updateFindingGrade(grade.id, data, authStore)
                toast.showToast(t('common.success'), t('audit.finding_grades.toast_updated'), 'success')
                dialog.closeDialog()
                await fetchGrades()
            } catch (error: any) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, 'errors.audit') ||
                        t('audit.finding_grades.toast_update_failed'),
                    'error'
                )
            }
        }
    })
}

const handleDelete = async (row: any) => {
    dialog.openDialog(ConfirmDialog, {
        message: t('audit.finding_grades.delete_confirm'),
        onConfirm: async () => {
            try {
                await deleteFindingGrade(row.id, authStore)
                toast.showToast(t('common.success'), t('audit.finding_grades.toast_deleted'), 'success')
                await fetchGrades()
            } catch (error: any) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, 'errors.audit') ||
                        t('audit.finding_grades.toast_delete_failed'),
                    'error'
                )
            } finally {
                dialog.closeDialog()
            }
        },
        onCancel: () => dialog.closeDialog()
    })
}

onMounted(() => {
    void fetchGrades()
})
</script>