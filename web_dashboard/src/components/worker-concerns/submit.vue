<template>
    <div class="min-h-screen px-4 py-6 max-w-[375px] mx-auto" test-id="concern-submit-page">
        <h1 class="text-xl font-semibold mb-4">{{ t('workerConcerns.new.title') }}</h1>
        <form
            name="workerConcernSubmit"
            class="flex flex-col gap-3"
            test-id="concern-submit-form"
            @submit.prevent="submit"
        >
            <div>
                <label class="block text-sm mb-1" for="concern-kind">{{ t('workerConcerns.new.kind_label') }}</label>
                <Select2
                    id="concern-kind"
                    v-model="kind"
                    :values="kindOptions"
                    :placeholder="t('workerConcerns.new.kind_label')"
                    :display="(v: KindOption) => v?.label ?? ''"
                    test-id="concern-kind"
                />
            </div>
            <div>
                <label class="block text-sm mb-1" for="concern-title">{{ t('workerConcerns.new.title_label') }}</label>
                <AppInput id="concern-title" v-model="title" name="title" hide-icon test-id="concern-title" />
            </div>
            <div>
                <label class="block text-sm mb-1" for="concern-description">{{
                    t('workerConcerns.new.description_label')
                }}</label>
                <textarea
                    id="concern-description"
                    v-model="description"
                    name="description"
                    rows="4"
                    class="w-full border border-neutral-200 rounded-md p-2 text-sm"
                    test-id="concern-description"
                />
            </div>
            <SiteAreaSelect v-model:site-id="siteId" v-model:site-area-id="siteAreaId" />
            <div>
                <label class="flex items-center gap-2 text-sm" for="concern-anonymous">
                    <input id="concern-anonymous" v-model="anonymous" name="anonymous" type="checkbox" test-id="concern-anonymous" />
                    {{ t('workerConcerns.new.anonymous_label') }}
                </label>
                <p v-if="anonymous" class="text-amber-700 text-xs mt-1" test-id="concern-anonymous-warning">
                    {{ t('workerConcerns.new.anonymous_warning') }}
                </p>
            </div>
            <div>
                <label class="block text-sm mb-1" for="concern-photos">{{ t('workerConcerns.new.photos_label') }}</label>
                <input id="concern-photos" type="file" accept="image/*" capture="environment" multiple @change="onPhotos" test-id="concern-photos" />
            </div>
            <AppButton button-style="primary" type="submit" :loading="saving" test-id="concern-submit-button">
                {{ t('workerConcerns.new.submit') }}
            </AppButton>
        </form>
        <div v-if="trackingCode" class="mt-6 p-3 border rounded-md bg-amber-50" test-id="concern-tracking-code">
            <p class="text-sm font-medium">{{ t('workerConcerns.new.tracking_label') }}</p>
            <p class="font-mono text-lg my-2">{{ trackingCode }}</p>
            <button type="button" class="text-primary text-sm" test-id="concern-copy-code" @click="copyCode">
                {{ t('workerConcerns.new.copy_code') }}
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Select2 from '../Select2.vue'
import AppInput from '../AppInput.vue'
import AppButton from '../AppButton.vue'
import SiteAreaSelect from '@/components/sites/SiteAreaSelect.vue'
import { useAuthStore } from '@/stores/auth'
import { createConcern } from './endpoints'
import type { WorkerConcernKind } from './endpoints'

type KindOption = { value: WorkerConcernKind; label: string }

const { t } = useI18n()
const auth = useAuthStore()
const kind = ref<KindOption | undefined>(undefined)
const kindOptions = ref<KindOption[]>([
    { value: 'suggestion', label: t('workerConcerns.new.kind_suggestion') },
    { value: 'concern', label: t('workerConcerns.new.kind_concern') },
])
const title = ref('')
const description = ref('')
const siteId = ref<string | null>(null)
const siteAreaId = ref<string | null>(null)
const anonymous = ref(false)
const photos = ref<File[]>([])
const saving = ref(false)
const trackingCode = ref('')

const onPhotos = (e: Event) => {
    const input = e.target as HTMLInputElement
    photos.value = input.files ? Array.from(input.files) : []
}

const copyCode = async () => {
    if (trackingCode.value) await navigator.clipboard.writeText(trackingCode.value)
}

const submit = async () => {
    if (!kind.value?.value || !title.value.trim() || !description.value.trim()) return
    saving.value = true
    try {
        const fd = new FormData()
        fd.append('kind', kind.value.value)
        fd.append('title', title.value.trim())
        fd.append('description', description.value.trim())
        fd.append('anonymous', String(anonymous.value))
        if (siteId.value) fd.append('siteId', siteId.value)
        if (siteAreaId.value) fd.append('siteAreaId', siteAreaId.value)
        photos.value.forEach((p) => fd.append('photos', p))
        const res = await createConcern(auth, fd)
        trackingCode.value = res.trackingCode ?? ''
    } finally {
        saving.value = false
    }
}
</script>