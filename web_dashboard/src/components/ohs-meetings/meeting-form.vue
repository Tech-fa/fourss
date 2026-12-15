<template>
    <div class="min-h-screen p-6 max-w-3xl">
        <h1 class="text-xl font-semibold mb-4">{{ t('ohsMeetings.form.title') }}</h1>
        <form name="ohs-meeting-form" class="space-y-4" @submit.prevent="submit">
            <label class="block text-sm font-medium">{{ t('ohsMeetings.form.title_field') }}</label>
            <input v-model="title" class="w-full border rounded px-3 py-2" required />
            <label class="block text-sm font-medium">{{ t('ohsMeetings.form.location') }}</label>
            <input v-model="location" class="w-full border rounded px-3 py-2" required />
            <button type="submit" class="btn btn-primary">{{ t('ohsMeetings.form.save') }}</button>
        </form>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { createMeeting } from './endpoints'
import { OHS_MEETINGS_PATH } from './routes'

const { t } = useI18n()
const router = useRouter()
const title = ref('')
const location = ref('')

async function submit() {
    const meeting = await createMeeting({
        title: title.value,
        location: location.value,
        meetingDate: Date.now(),
        teamId: 1,
        format: 'in_person',
        leaderId: 'placeholder',
    })
    await router.push(`${OHS_MEETINGS_PATH}/${meeting.id}`)
}
</script>