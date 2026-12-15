<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
            <form
                id="legal-instrument-form"
                name="legal-instrument-form"
                class="bg-white rounded-lg border border-neutral-200 p-6 space-y-6"
                @submit.prevent="submit"
            >
                <h1 class="text-lg font-semibold">
                    {{
                        isEdit
                            ? t('legalRegister.instrument.form.title_edit')
                            : t('legalRegister.instrument.form.title_add')
                    }}
                </h1>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label class="text-sm font-medium">{{ t('legalRegister.filters.jurisdiction') }} *</label>
                        <Select2
                            v-model="jurisdiction"
                            :values="jurisdictionOptions"
                            :display="(o: Option) => o.label"
                            :placeholder="t('legalRegister.filters.any')"
                            class="mt-1"
                        />
                    </div>
                    <div>
                        <label class="text-sm font-medium">{{ t('legalRegister.instrument.form.type') }} *</label>
                        <Select2
                            v-model="instrumentType"
                            :values="typeOptions"
                            :display="(o: Option) => o.label"
                            :placeholder="t('legalRegister.filters.any')"
                            class="mt-1"
                        />
                    </div>
                </div>

                <div>
                    <label class="text-sm font-medium">{{ t('common.Name') }} *</label>
                    <input v-model="title" required class="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
                </div>
                <div>
                    <label class="text-sm font-medium">{{ t('legalRegister.instruments.col_citation') }} *</label>
                    <input v-model="citation" required class="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
                </div>
                <div>
                    <label class="text-sm font-medium">{{ t('legalRegister.instrument.form.source_url') }}</label>
                    <input v-model="sourceUrl" type="url" class="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label class="text-sm font-medium">{{ t('legalRegister.instrument.form.issuer') }}</label>
                        <input v-model="issuer" class="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
                    </div>
                    <div>
                        <label class="text-sm font-medium">{{ t('legalRegister.instrument.form.version') }}</label>
                        <input v-model="versionLabel" class="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
                    </div>
                </div>
                <div>
                    <label class="text-sm font-medium">{{ t('legalRegister.instrument.form.notes') }}</label>
                    <textarea v-model="notes" rows="3" class="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
                </div>

                <footer class="flex justify-end gap-2">
                    <AppButton buttonStyle="secondary" type="button" href="/plan/legal-register/instruments">
                        {{ t('common.cancel') }}
                    </AppButton>
                    <AppButton buttonStyle="primary" type="submit" :disabled="saving">
                        {{ t('common.save') }}
                    </AppButton>
                </footer>
            </form>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import AppButton from '@/components/AppButton.vue'
import BreadCrums from '@/components/breadCrums.vue'
import Select2 from '@/components/Select2.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    createInstrument,
    getInstrument,
    LEGAL_ERROR_I18N_PREFIX,
    updateInstrument,
    type LegalInstrumentType,
    type LegalJurisdiction,
} from './endpoints'

type Option = { id: string; label: string }

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const isEdit = computed(() => Boolean(route.params.id && route.path.endsWith('/edit')))
const instrumentId = computed(() => route.params.id as string | undefined)

const jurisdiction = ref<Option | null>(null)
const instrumentType = ref<Option | null>(null)
const title = ref('')
const citation = ref('')
const sourceUrl = ref('')
const issuer = ref('')
const versionLabel = ref('')
const notes = ref('')
const saving = ref(false)

const jurisdictionOptions = computed<Option[]>(() =>
    (['federal', 'ontario', 'municipal'] as LegalJurisdiction[]).map((id) => ({
        id,
        label: t(`legalRegister.jurisdiction.${id}`),
    })),
)

const typeOptions = computed<Option[]>(() =>
    (
        [
            'act',
            'regulation',
            'code',
            'standard',
            'permit',
            'order',
            'contract',
            'collective_agreement',
            'corporate_standard',
        ] as LegalInstrumentType[]
    ).map((id) => ({ id, label: t(`legalRegister.instrumentType.${id}`) })),
)

const crumbs = computed(() => [
    { name: t('nav.legalRegister'), path: '/plan/legal-register', icon: 'fa-solid fa-gavel' },
    { name: t('legalRegister.instruments.title'), path: '/plan/legal-register/instruments', icon: 'fa-solid fa-book' },
    {
        name: isEdit.value
            ? t('legalRegister.instrument.form.title_edit')
            : t('legalRegister.instrument.form.title_add'),
        path: route.path,
        icon: 'fa-solid fa-pen',
    },
])

const load = async () => {
    if (!isEdit.value || !instrumentId.value) return
    const row = await getInstrument(instrumentId.value, authStore)
    title.value = row.title
    citation.value = row.citation
    sourceUrl.value = row.sourceUrl || ''
    issuer.value = row.issuer || ''
    versionLabel.value = row.versionLabel || ''
    notes.value = row.notes || ''
    jurisdiction.value = {
        id: row.jurisdiction,
        label: t(`legalRegister.jurisdiction.${row.jurisdiction}`),
    }
    instrumentType.value = {
        id: row.instrumentType,
        label: t(`legalRegister.instrumentType.${row.instrumentType}`),
    }
}

const submit = async () => {
    if (!jurisdiction.value || !instrumentType.value) return
    saving.value = true
    try {
        const body = {
            jurisdiction: jurisdiction.value.id as LegalJurisdiction,
            instrumentType: instrumentType.value.id as LegalInstrumentType,
            title: title.value.trim(),
            citation: citation.value.trim(),
            sourceUrl: sourceUrl.value || undefined,
            issuer: issuer.value || undefined,
            versionLabel: versionLabel.value || undefined,
            notes: notes.value || undefined,
        }
        if (isEdit.value && instrumentId.value) {
            await updateInstrument(instrumentId.value, body, authStore)
            toast.showToast(t('common.success'), t('legalRegister.instrument.form.updated'), 'success')
            router.push(`/plan/legal-register/instruments/${instrumentId.value}`)
        } else {
            const created = await createInstrument(body, authStore)
            const id = (created as { id?: string })?.id ?? (created as any)?.data?.id
            toast.showToast(t('common.success'), t('legalRegister.instrument.form.created'), 'success')
            router.push(id ? `/plan/legal-register/instruments/${id}` : '/plan/legal-register/instruments')
        }
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                t('legalRegister.instrument.form.save_failed'),
            'error',
        )
    } finally {
        saving.value = false
    }
}

onMounted(async () => {
    try {
        await load()
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                t('legalRegister.instrument.form.load_failed'),
            'error',
        )
    }
})
</script>