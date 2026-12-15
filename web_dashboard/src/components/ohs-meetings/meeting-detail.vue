<template>
    <div class="min-h-screen p-6 space-y-6">
        <h1 class="text-xl font-semibold">{{ meeting?.title }}</h1>
        <nav class="flex gap-4 text-sm border-b pb-2">
            <span>{{ t('ohsMeetings.detail.tab_agenda') }}</span>
            <span>{{ t('ohsMeetings.detail.tab_attendance') }}</span>
            <span>{{ t('ohsMeetings.detail.tab_inputs') }}</span>
            <span>{{ t('ohsMeetings.detail.tab_minutes') }}</span>
            <span>{{ t('ohsMeetings.detail.tab_evidence') }}</span>
        </nav>
        <ClauseLinksPanel
            v-if="meeting?.id"
            recordType="ohs_meeting"
            :recordId="meeting.id"
        />
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import ClauseLinksPanel from '@/components/evidence/ClauseLinksPanel.vue'
import { getMeeting } from './endpoints'

const { t } = useI18n()
const route = useRoute()
const meeting = ref<{ id: string; title: string } | null>(null)

onMounted(async () => {
    meeting.value = await getMeeting(String(route.params.id))
})
</script>