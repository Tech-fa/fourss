<template>
    <div class="space-y-4" test-id="inspection-equipment-types">
        <header class="flex flex-wrap justify-between gap-2 items-center">
            <h2 class="text-lg font-semibold">{{ t('inspections.equipment_types.title') }}</h2>
            <Can subject="equipment_types" :actions="['create']">
                <AppButton type="button" buttonStyle="primary" test-id="equipment-type-add" @click="openCreate">
                    {{ t('inspections.equipment_types.add') }}
                </AppButton>
            </Can>
        </header>
        <ul class="divide-y rounded border bg-white">
            <li
                v-for="row in rows"
                :key="row.id"
                class="flex justify-between items-center px-4 py-3 gap-2"
                :test-id="`equipment-type-${row.id}`"
            >
                <div>
                    <p class="font-medium">{{ row.name }}</p>
                    <p v-if="row.description" class="text-sm text-neutral-600">{{ row.description }}</p>
                </div>
                <Can subject="equipment_types" :actions="['update']">
                    <AppButton type="button" buttonStyle="secondary" @click="openEdit(row)">
                        {{ t('common.edit') }}
                    </AppButton>
                </Can>
            </li>
        </ul>
        <dialog v-if="dialogOpen" open class="rounded-lg border p-4 bg-white max-w-md w-full">
            <form name="equipment-type-form" class="space-y-3" @submit.prevent="save">
                <h3 class="font-medium">
                    {{ editing ? t('inspections.equipment_types.edit') : t('inspections.equipment_types.add') }}
                </h3>
                <label class="block text-sm">
                    {{ t('inspections.equipment_types.name') }}
                    <input v-model="formName" required class="mt-1 w-full rounded border px-2 py-1" test-id="equipment-type-name" />
                </label>
                <label class="block text-sm">
                    {{ t('inspections.equipment_types.description') }}
                    <textarea v-model="formDescription" class="mt-1 w-full rounded border px-2 py-1" rows="2" />
                </label>
                <div class="flex gap-2 justify-end">
                    <AppButton type="button" buttonStyle="secondary" @click="dialogOpen = false">
                        {{ t('common.cancel') }}
                    </AppButton>
                    <AppButton type="submit" buttonStyle="primary" :loading="saving" test-id="equipment-type-save">
                        {{ t('common.save') }}
                    </AppButton>
                </div>
            </form>
        </dialog>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    createEquipmentType,
    INSPECTION_ERROR_I18N_PREFIX,
    inspectionApiErrorBody,
    listEquipmentTypes,
    updateEquipmentType,
    type EquipmentType,
} from './endpoints'

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const rows = ref<EquipmentType[]>([])
const dialogOpen = ref(false)
const editing = ref<EquipmentType | null>(null)
const formName = ref('')
const formDescription = ref('')
const saving = ref(false)

async function load() {
    try {
        rows.value = await listEquipmentTypes(authStore)
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(inspectionApiErrorBody(e), t, INSPECTION_ERROR_I18N_PREFIX) ||
                t('inspections.equipment_types.toast_load_failed'),
            'error',
        )
    }
}

function openCreate() {
    editing.value = null
    formName.value = ''
    formDescription.value = ''
    dialogOpen.value = true
}

function openEdit(row: EquipmentType) {
    editing.value = row
    formName.value = row.name
    formDescription.value = row.description || ''
    dialogOpen.value = true
}

async function save() {
    saving.value = true
    try {
        if (editing.value) {
            await updateEquipmentType(authStore, editing.value.id, {
                name: formName.value.trim(),
                description: formDescription.value.trim() || null,
            })
        } else {
            await createEquipmentType(authStore, {
                name: formName.value.trim(),
                description: formDescription.value.trim() || null,
            })
        }
        dialogOpen.value = false
        await load()
        toast.showToast(t('common.success'), t('inspections.equipment_types.toast_saved'), 'success')
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(inspectionApiErrorBody(e), t, INSPECTION_ERROR_I18N_PREFIX) ||
                t('inspections.equipment_types.toast_save_failed'),
            'error',
        )
    } finally {
        saving.value = false
    }
}

onMounted(load)
</script>