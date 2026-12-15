<template>
    <div class="space-y-6">
        <Table
            :skip-padding="true"
            :cols="columns"
            :column-labels="columnLabels"
            :rows="tableRows"
            :entities="contacts"
            :page="1"
            :total="contacts.length"
            :per-page="contacts.length || 10"
            :total-pages="1"
            :loading="false"
            :search-loading="false"
            :search-placeholder="t('contractors.contacts.search_placeholder')"
            :on-search="() => {}"
            :on-next-page="noop"
            :on-previous-page="noop"
            :set-page="noop"
            :on-success="reload"
            :entity-name="t('contractors.contacts.entity_name')"
            subject="contractors"
            :hide-view="() => true"
            :on-edit="openEdit"
            :handle-delete="confirmDelete"
        >
            <template #extra-search>
                <Can subject="contractors" :actions="['update']">
                    <AppButton buttonStyle="primary" test-id="add-contact-button" @click="openCreate">
                        <i class="fa-solid fa-plus mr-2"></i>
                        {{ t('contractors.contacts.add_button') }}
                    </AppButton>
                </Can>
            </template>
        </Table>

        <div
            v-if="showDialog"
            class="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4"
            role="dialog"
            :aria-label="dialogTitle"
        >
            <form
                name="contractor-contact-form"
                class="bg-white rounded-lg shadow-lg max-w-md w-full p-6 space-y-4"
                @submit.prevent="saveContact"
            >
                <h3 class="text-lg font-medium">{{ dialogTitle }}</h3>
                <div class="space-y-2">
                    <label class="block text-sm font-medium" for="contact-name">
                        {{ t('contractors.contacts.name_label') }}
                        <span class="text-red-700">*</span>
                    </label>
                    <input
                        id="contact-name"
                        v-model="contactForm.name"
                        type="text"
                        required
                        class="block w-full rounded-md border-neutral-300 text-sm"
                        test-id="contact-name-input"
                    />
                </div>
                <div class="space-y-2">
                    <label class="block text-sm font-medium" for="contact-role">
                        {{ t('contractors.contacts.role_label') }}
                    </label>
                    <input
                        id="contact-role"
                        v-model="contactForm.role"
                        type="text"
                        class="block w-full rounded-md border-neutral-300 text-sm"
                        test-id="contact-role-input"
                    />
                </div>
                <div class="space-y-2">
                    <label class="block text-sm font-medium" for="contact-email">
                        {{ t('contractors.contacts.email_label') }}
                    </label>
                    <input
                        id="contact-email"
                        v-model="contactForm.email"
                        type="email"
                        class="block w-full rounded-md border-neutral-300 text-sm"
                        test-id="contact-email-input"
                    />
                </div>
                <div class="space-y-2">
                    <label class="block text-sm font-medium" for="contact-phone">
                        {{ t('contractors.contacts.phone_label') }}
                    </label>
                    <input
                        id="contact-phone"
                        v-model="contactForm.phone"
                        type="tel"
                        class="block w-full rounded-md border-neutral-300 text-sm"
                        test-id="contact-phone-input"
                    />
                </div>
                <div class="flex items-center gap-2">
                    <input
                        id="contact-primary"
                        v-model="contactForm.isPrimary"
                        type="checkbox"
                        test-id="contact-primary-checkbox"
                    />
                    <label for="contact-primary" class="text-sm">{{
                        t('contractors.contacts.primary_label')
                    }}</label>
                </div>
                <div class="flex justify-end gap-2 pt-2">
                    <AppButton buttonStyle="secondary" type="button" test-id="contact-cancel" @click="closeDialog">
                        {{ t('common.cancel') }}
                    </AppButton>
                    <AppButton buttonStyle="primary" type="submit" :loading="saving" test-id="contact-save">
                        {{ t('common.save') }}
                    </AppButton>
                </div>
            </form>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Table from '@/components/Table.vue'
import AppButton from '@/components/AppButton.vue'
import Can from '@/components/Can.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { useDialog } from '@/stores/dialog'
import { formatApiErrorMessage } from '@/util/util'
import {
    CONTRACTORS_ERROR_I18N_PREFIX,
    createContractorContact,
    deleteContractorContact,
    updateContractorContact,
    type ContractorContact,
} from './endpoints'

const props = defineProps<{
    contractorId: string
    contacts: ContractorContact[]
}>()

const emit = defineEmits<{ (e: 'reload'): void }>()

const { t, locale } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const dialogStore = useDialog()

const contacts = ref<ContractorContact[]>([])
const showDialog = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const contactForm = ref({
    name: '',
    role: '',
    email: '',
    phone: '',
    isPrimary: false,
})

const noop = () => undefined

const columns = ['Name', 'Role', 'Email', 'Phone', 'Primary']

const columnLabels = computed(() => {
    void locale.value
    return {
        Name: t('common.Name'),
        Role: t('contractors.contacts.role_label'),
        Email: t('contractors.contacts.email_label'),
        Phone: t('contractors.contacts.phone_label'),
        Primary: t('contractors.contacts.primary_label'),
    }
})

const tableRows = computed(() =>
    contacts.value.map((c) => ({
        id: c.id,
        Name: c.name,
        Role: c.role || '—',
        Email: c.email || '—',
        Phone: c.phone || '—',
        Primary: c.isPrimary ? t('common.yes') : t('common.no'),
    })),
)

const dialogTitle = computed(() =>
    editingId.value ? t('contractors.contacts.edit_title') : t('contractors.contacts.add_title'),
)

watch(
    () => props.contacts,
    (value) => {
        contacts.value = value ? [...value] : []
    },
    { immediate: true },
)

const reload = () => emit('reload')

const resetForm = () => {
    contactForm.value = { name: '', role: '', email: '', phone: '', isPrimary: false }
    editingId.value = null
}

const openCreate = () => {
    resetForm()
    showDialog.value = true
}

const openEdit = (contact: ContractorContact) => {
    editingId.value = contact.id
    contactForm.value = {
        name: contact.name,
        role: contact.role || '',
        email: contact.email || '',
        phone: contact.phone || '',
        isPrimary: contact.isPrimary,
    }
    showDialog.value = true
}

const closeDialog = () => {
    showDialog.value = false
    resetForm()
}

const saveContact = async () => {
    if (!contactForm.value.name.trim()) {
        toast.showToast(t('common.error'), t('contractors.contacts.name_required'), 'error')
        return
    }
    const payload = {
        name: contactForm.value.name.trim(),
        role: contactForm.value.role.trim() || null,
        email: contactForm.value.email.trim() || null,
        phone: contactForm.value.phone.trim() || null,
        isPrimary: contactForm.value.isPrimary,
    }
    saving.value = true
    try {
        if (editingId.value) {
            await updateContractorContact(authStore, props.contractorId, editingId.value, payload)
        } else {
            await createContractorContact(authStore, props.contractorId, payload)
        }
        toast.showToast(t('common.success'), t('contractors.contacts.toast_saved'), 'success')
        closeDialog()
        reload()
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, CONTRACTORS_ERROR_I18N_PREFIX) ||
                t('contractors.contacts.toast_save_failed'),
            'error',
        )
    } finally {
        saving.value = false
    }
}

const confirmDelete = (contact: ContractorContact) => {
    dialogStore.openDialog(ConfirmDialog, {
        message: t('contractors.contacts.delete_confirm'),
        onConfirm: async () => {
            try {
                await deleteContractorContact(authStore, props.contractorId, contact.id)
                toast.showToast(t('common.success'), t('contractors.contacts.toast_deleted'), 'success')
                reload()
            } catch (error: unknown) {
                const err = error as { response?: { data?: unknown } }
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(err.response?.data, t, CONTRACTORS_ERROR_I18N_PREFIX) ||
                        t('contractors.contacts.toast_delete_failed'),
                    'error',
                )
            } finally {
                dialogStore.closeDialog()
            }
        },
        onCancel: dialogStore.closeDialog,
    })
}
</script>