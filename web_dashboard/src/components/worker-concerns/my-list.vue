<template>
    <div class="p-6">
        <h1 class="text-xl font-semibold mb-4">{{ t('workerConcerns.my.title') }}</h1>
        <p v-if="!rows.length && !loading" class="text-neutral-500">{{ t('workerConcerns.my.empty') }}</p>
        <table v-if="rows.length" class="w-full text-sm">
            <thead>
                <tr class="text-left border-b">
                    <th>{{ t('workerConcerns.my.col_reference') }}</th>
                    <th>{{ t('workerConcerns.my.col_kind') }}</th>
                    <th>{{ t('workerConcerns.my.col_status') }}</th>
                    <th>{{ t('workerConcerns.my.col_response') }}</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="row in rows" :key="row.id" class="border-b">
                    <td>{{ row.reference }}</td>
                    <td>{{ row.kind }}</td>
                    <td>{{ t(`workerConcerns.status.${row.status}`) }}</td>
                    <td>{{ row.response || '—' }}</td>
                </tr>
            </tbody>
        </table>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { listMyConcerns, type WorkerConcernSummary } from './endpoints'

const { t } = useI18n()
const auth = useAuthStore()
const rows = ref<WorkerConcernSummary[]>([])
const loading = ref(true)

onMounted(async () => {
    try {
        const res = await listMyConcerns(auth)
        rows.value = res.data
    } finally {
        loading.value = false
    }
})
</script>