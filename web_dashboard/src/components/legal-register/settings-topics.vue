<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
            <header>
                <h1 class="text-lg font-semibold">{{ t('legalRegister.settings.title') }}</h1>
                <p class="text-sm text-neutral-600">{{ t('legalRegister.settings.subtitle') }}</p>
            </header>

            <Can subject="legal_topics" :actions="['create']">
                <form
                    name="legal-topic-form"
                    class="bg-white border rounded-lg p-4 flex flex-wrap gap-3 items-end"
                    @submit.prevent="addTopic"
                >
                    <div class="flex-1 min-w-[200px]">
                        <label class="text-sm font-medium">{{ t('legalRegister.settings.topic_name') }}</label>
                        <input v-model="newName" required class="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
                    </div>
                    <AppButton buttonStyle="primary" type="submit" :disabled="saving">
                        {{ t('legalRegister.settings.add_topic') }}
                    </AppButton>
                </form>
            </Can>

            <ul class="bg-white border rounded-lg divide-y">
                <li
                    v-for="topic in topics"
                    :key="topic.id"
                    class="px-4 py-3 flex flex-wrap justify-between gap-2 items-center"
                >
                    <span>{{ topic.name }}</span>
                    <Can subject="legal_topics" :actions="['delete']">
                        <AppButton buttonStyle="secondary" type="button" @click="removeTopic(topic)">
                            {{ t('legalRegister.settings.delete_topic') }}
                        </AppButton>
                    </Can>
                </li>
            </ul>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    createTopic,
    deleteTopic,
    LEGAL_ERROR_I18N_PREFIX,
    listTopics,
    type LegalTopic,
} from './endpoints'

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const topics = ref<LegalTopic[]>([])
const newName = ref('')
const saving = ref(false)

const crumbs = computed(() => [
    { name: t('nav.legalRegister'), path: '/plan/legal-register', icon: 'fa-solid fa-gavel' },
    { name: t('legalRegister.settings.title'), path: '/plan/legal-register/settings', icon: 'fa-solid fa-gear' },
])

const load = async () => {
    topics.value = await listTopics(authStore)
}

const addTopic = async () => {
    saving.value = true
    try {
        await createTopic({ name: newName.value.trim() }, authStore)
        newName.value = ''
        await load()
        toast.showToast(t('common.success'), t('legalRegister.settings.topic_added'), 'success')
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                t('legalRegister.settings.save_failed'),
            'error',
        )
    } finally {
        saving.value = false
    }
}

const removeTopic = async (topic: LegalTopic) => {
    try {
        await deleteTopic(topic.id, authStore)
        await load()
        toast.showToast(t('common.success'), t('legalRegister.settings.topic_deleted'), 'success')
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                t('legalRegister.settings.delete_failed'),
            'error',
        )
    }
}

onMounted(load)
</script>