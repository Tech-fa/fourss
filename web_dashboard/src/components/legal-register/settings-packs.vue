<template>
    <section class="space-y-4">
        <p class="text-sm text-neutral-600">{{ t('legalRegister.pack.settings.intro') }}</p>
        <div v-if="loading" class="text-sm text-neutral-500">{{ t('common.loading') }}</div>
        <div v-else-if="pack" class="border rounded-lg p-4 space-y-3 bg-white">
            <header class="flex flex-wrap justify-between gap-2 items-start">
                <div>
                    <h2 class="font-semibold">{{ t('legalRegister.pack.settings.ontario_title') }}</h2>
                    <p class="text-xs text-neutral-500">
                        {{ t('legalRegister.pack.settings.version', { version: pack.packVersion }) }}
                    </p>
                </div>
                <Can subject="legal_packs" :actions="['create']">
                    <AppButton buttonStyle="primary" type="button" @click="dialogOpen = true">
                        {{ t('legalRegister.pack.settings.load_button') }}
                    </AppButton>
                </Can>
            </header>
            <dl class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div>
                    <dt class="text-neutral-500">{{ t('legalRegister.pack.settings.loaded') }}</dt>
                    <dd class="font-medium">{{ pack.loaded }}</dd>
                </div>
                <div>
                    <dt class="text-neutral-500">{{ t('legalRegister.pack.settings.pending') }}</dt>
                    <dd class="font-medium">{{ pack.pending }}</dd>
                </div>
                <div>
                    <dt class="text-neutral-500">{{ t('legalRegister.pack.settings.accepted') }}</dt>
                    <dd class="font-medium">{{ pack.accepted }}</dd>
                </div>
                <div>
                    <dt class="text-neutral-500">{{ t('legalRegister.pack.settings.rejected') }}</dt>
                    <dd class="font-medium">{{ pack.rejected }}</dd>
                </div>
            </dl>
            <Can subject="legal_requirements" :actions="['accept']">
                <a
                    v-if="pack.pending > 0"
                    href="/plan/legal-register/pack-review"
                    class="inline-block text-sm text-teal-700 font-medium"
                >
                    {{ t('legalRegister.pack.settings.review_link') }}
                </a>
            </Can>
        </div>
        <PackLoadDialog v-if="dialogOpen" @close="dialogOpen = false" @loaded="refresh" />
    </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import Can from '@/components/Can.vue'
import { useAuthStore } from '@/stores/auth'
import PackLoadDialog from './pack-load-dialog.vue'
import { listLegalPacks, type LegalPackStatus } from './endpoints'

const { t } = useI18n()
const authStore = useAuthStore()
const loading = ref(true)
const pack = ref<LegalPackStatus | null>(null)
const dialogOpen = ref(false)

const refresh = async () => {
    loading.value = true
    try {
        const packs = await listLegalPacks(authStore)
        pack.value = packs.find((p) => p.packId === 'ontario') ?? packs[0] ?? null
    } finally {
        loading.value = false
    }
}

onMounted(refresh)
</script>