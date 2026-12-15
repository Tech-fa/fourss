<template>
    <div class="min-h-screen p-4 max-w-md mx-auto" data-testid="ohs-meeting-sign-in">
        <h1 class="text-lg font-semibold mb-4">{{ t('ohsMeetings.sign_in.title') }}</h1>
        <p class="text-sm mb-4">{{ meeting?.title }}</p>
        <form name="ohs-meeting-sign-in" @submit.prevent="submit">
            <label class="block text-sm font-medium mb-1">{{ t('ohsMeetings.sign_in.name') }}</label>
            <input v-model="typedName" class="w-full border rounded px-3 py-2 mb-4" required />
            <button type="submit" class="btn btn-primary w-full">
                {{ t('ohsMeetings.sign_in.submit') }}
            </button>
        </form>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import axios from 'axios'
import { getMeeting } from './endpoints'

const { t } = useI18n()
const route = useRoute()
const meeting = ref<{ id: string; title: string } | null>(null)
const typedName = ref('')

onMounted(async () => {
    meeting.value = await getMeeting(String(route.params.id))
})

async function submit() {
    if (!meeting.value) return
    await axios.post(`/ohs-meetings/${meeting.value.id}/sign-in`, {
        method: 'typed',
        typedName: typedName.value,
        attendanceMode: 'in_person',
    })
}
</script>