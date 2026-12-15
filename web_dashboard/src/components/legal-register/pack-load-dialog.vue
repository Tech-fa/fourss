<template>
    <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        role="dialog"
        aria-labelledby="load-ontario-pack-title"
    >
        <form
            name="load-ontario-pack-form"
            class="bg-white rounded-lg shadow-lg max-w-md w-full p-6 space-y-4"
            @submit.prevent="confirm"
        >
            <h2 id="load-ontario-pack-title" class="text-lg font-semibold">
                {{ t('legalRegister.pack.load.title') }}
            </h2>
            <p class="text-sm text-neutral-600">{{ t('legalRegister.pack.load.description') }}</p>
            <fieldset class="space-y-2">
                <legend class="text-sm font-medium">{{ t('legalRegister.pack.load.sectors') }}</legend>
                <label class="flex items-center gap-2 text-sm">
                    <input v-model="sectors.industrial" type="checkbox" class="rounded border" />
                    {{ t('legalRegister.pack.load.sector_industrial') }}
                </label>
                <label class="flex items-center gap-2 text-sm">
                    <input v-model="sectors.construction" type="checkbox" class="rounded border" />
                    {{ t('legalRegister.pack.load.sector_construction') }}
                </label>
            </fieldset>
            <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
            <footer class="flex justify-end gap-2 pt-2">
                <AppButton type="button" buttonStyle="secondary" @click="$emit('close')">
                    {{ t('common.cancel') }}
                </AppButton>
                <AppButton type="submit" buttonStyle="primary" :disabled="loading">
                    {{ t('legalRegister.pack.load.confirm') }}
                </AppButton>
            </footer>
        </form>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import { useAuthStore } from '@/stores/auth'
import { formatApiErrorMessage } from '@/util/util'
import { LEGAL_ERROR_I18N_PREFIX, loadOntarioPack } from './endpoints'

const emit = defineEmits<{ close: []; loaded: [] }>()
const { t } = useI18n()
const authStore = useAuthStore()

const sectors = ref({ industrial: false, construction: false })
const loading = ref(false)
const error = ref('')

const confirm = async () => {
    const selected: Array<'industrial' | 'construction'> = []
    if (sectors.value.industrial) selected.push('industrial')
    if (sectors.value.construction) selected.push('construction')
    if (!selected.length) {
        error.value = t('legalRegister.pack.load.sector_required')
        return
    }
    loading.value = true
    error.value = ''
    try {
        await loadOntarioPack(selected, authStore)
        emit('loaded')
        emit('close')
    } catch (e) {
        error.value =
            formatApiErrorMessage((e as { response?: { data?: unknown } })?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
            t('legalRegister.pack.review.save_failed')
    } finally {
        loading.value = false
    }
}
</script>