<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { listSignatures, type SignatureRecord } from './endpoints'
import { formatDate } from '@/util/util'
import { useAuthStore } from '@/stores/auth'

const props = defineProps<{
    recordType: string
    recordId: string
    title?: string
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const loading = ref(false)
const rows = ref<SignatureRecord[]>([])
const error = ref<string | null>(null)

async function load() {
    if (!props.recordType || !props.recordId) {
        rows.value = []
        return
    }
    loading.value = true
    error.value = null
    try {
        rows.value = await listSignatures(props.recordType, props.recordId, authStore)
    } catch (e) {
        console.error(e)
        error.value = t('signatures.list.loadError')
        rows.value = []
    } finally {
        loading.value = false
    }
}

function meaningLabel(meaning: string) {
    const key = `signatures.meanings.${meaning}`
    const translated = t(key)
    return translated === key ? meaning : translated
}

function methodLabel(method: string) {
    const key = `signatures.methods.${method}`
    const translated = t(key)
    return translated === key ? method : translated
}

onMounted(load)
watch(() => [props.recordType, props.recordId], load)
</script>

<template>
    <section
        class="border border-neutral-200 rounded-lg p-4 bg-white"
        :aria-label="title ?? t('signatures.list.heading')"
        test-id="signature-list"
    >
        <h3 class="text-sm font-semibold text-neutral-800 mb-3" test-id="signature-list-heading">
            {{ title ?? t('signatures.list.heading') }}
        </h3>
        <p v-if="loading" class="text-sm text-neutral-500" test-id="signature-list-loading">
            {{ t('signatures.list.loading') }}
        </p>
        <p v-else-if="error" class="text-sm text-red-600" test-id="signature-list-error">
            {{ error }}
        </p>
        <p v-else-if="!rows.length" class="text-sm text-neutral-500" test-id="signature-list-empty">
            {{ t('signatures.list.empty') }}
        </p>
        <ul v-else class="space-y-3" test-id="signature-list-items">
            <li
                v-for="row in rows"
                :key="row.id"
                class="text-sm border border-neutral-100 rounded p-2"
                :test-id="`signature-item-${row.id}`"
            >
                <div class="font-medium text-neutral-900">{{ row.signerName }}</div>
                <div class="text-neutral-600">
                    {{ meaningLabel(row.meaning) }} · {{ t('signatures.list.version', { version: row.recordVersion }) }}
                </div>
                <div class="text-neutral-500">
                    {{ formatDate(row.signedAt) }} · {{ methodLabel(row.method) }}
                </div>
                <img
                    v-if="row.method === 'drawn' && row.imageData"
                    :src="row.imageData"
                    :alt="t('signatures.list.drawnAlt', { name: row.signerName })"
                    class="mt-2 max-h-16 border border-neutral-200 rounded bg-white"
                    test-id="signature-drawn-thumbnail"
                />
                <p v-else-if="row.method === 'typed' && row.typedName" class="mt-2 italic text-neutral-800">
                    {{ row.typedName }}
                </p>
            </li>
        </ul>
    </section>
</template>