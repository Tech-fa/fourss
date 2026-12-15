<template>
    <div class="p-6">
        <div class="flex justify-between items-center mb-4">
            <h1 class="text-xl font-semibold">{{ t('workerConcerns.list.title') }}</h1>
            <a href="/do/concerns/settings" class="text-primary text-sm">{{ t('workerConcerns.list.settings') }}</a>
        </div>
        <table class="w-full text-sm">
            <thead>
                <tr class="text-left border-b">
                    <th>{{ t('workerConcerns.list.col_reference') }}</th>
                    <th>{{ t('workerConcerns.list.col_kind') }}</th>
                    <th>{{ t('workerConcerns.list.col_title') }}</th>
                    <th>{{ t('workerConcerns.list.col_status') }}</th>
                </tr>
            </thead>
            <tbody>
                <tr
                    v-for="row in rows"
                    :key="row.id"
                    class="border-b hover:bg-neutral-50 cursor-pointer"
                    @click="router.push(`/do/concerns/${row.id}`)"
                >
                    <td>{{ row.reference }}</td>
                    <td>{{ row.kind }}</td>
                    <td>{{ row.title }}</td>
                    <td>{{ t(`workerConcerns.status.${row.status}`) }}</td>
                </tr>
            </tbody>
        </table>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { listConcerns, type WorkerConcernSummary } from './endpoints'

const { t } = useI18n()
const auth = useAuthStore()
const router = useRouter()
const rows = ref<WorkerConcernSummary[]>([])

onMounted(async () => {
    const res = await listConcerns(auth, { page: 1, perPage: 50 })
    rows.value = res.data
})
</script>