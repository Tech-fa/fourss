<template>
    <div class="p-6 max-w-lg">
        <h1 class="text-xl font-semibold mb-4">{{ t('workerConcerns.settings.title') }}</h1>
        <form name="concernSettings" @submit.prevent="save">
            <label class="block text-sm mb-1">{{ t('workerConcerns.settings.team_label') }}</label>
            <AppInput v-model="teamId" name="teamId" type="number" hide-icon test-id="handling-team-id" />
            <AppButton button-style="primary" type="submit" class="mt-3" :loading="saving">{{
                t('workerConcerns.settings.save')
            }}</AppButton>
        </form>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppInput from '../AppInput.vue'
import AppButton from '../AppButton.vue'
import { useAuthStore } from '@/stores/auth'
import { getConcernSettings, updateConcernSettings } from './endpoints'

const { t } = useI18n()
const auth = useAuthStore()
const teamId = ref('')
const saving = ref(false)

onMounted(async () => {
    const s = await getConcernSettings(auth)
    teamId.value = String(s.handlingTeamId)
})

const save = async () => {
    saving.value = true
    try {
        await updateConcernSettings(auth, Number(teamId.value))
    } finally {
        saving.value = false
    }
}
</script>