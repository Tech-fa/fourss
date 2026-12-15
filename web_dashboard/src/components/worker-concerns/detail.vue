<template>
    <div v-if="concern" class="p-6 space-y-6">
        <h1 class="text-xl font-semibold">{{ concern.reference }} — {{ concern.title }}</h1>
        <p class="text-sm text-neutral-600 whitespace-pre-wrap">{{ concern.description }}</p>
        <form name="concernResponse" class="space-y-2" @submit.prevent="saveResponse">
            <label class="block text-sm" for="concern-response">{{ t('workerConcerns.detail.response_label') }}</label>
            <textarea
                id="concern-response"
                v-model="response"
                rows="4"
                class="w-full border rounded-md p-2 text-sm"
                test-id="concern-response"
            />
            <AppButton button-style="primary" type="submit" test-id="save-response">{{
                t('workerConcerns.detail.save_response')
            }}</AppButton>
        </form>
        <ImmediateActions
            parent-type="worker_concern"
            :parent-id="concern.id"
            :organization-unit-id="concern.teamId"
            parent-permission-subject="worker_concerns"
            :can-edit="true"
        />
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import ImmediateActions from '../common/immediate-actions.vue'
import { useAuthStore } from '@/stores/auth'
import { getConcern, setConcernResponse, type WorkerConcernDetail } from './endpoints'

const { t } = useI18n()
const auth = useAuthStore()
const route = useRoute()
const concern = ref<WorkerConcernDetail | null>(null)
const response = ref('')

onMounted(async () => {
    concern.value = await getConcern(auth, String(route.params.id))
    response.value = concern.value.response ?? ''
})

const saveResponse = async () => {
    if (!concern.value) return
    await setConcernResponse(auth, concern.value.id, response.value)
    concern.value = await getConcern(auth, concern.value.id)
}
</script>