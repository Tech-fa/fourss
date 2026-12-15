<template>
    <aside
        v-if="detail"
        class="rounded-lg border border-neutral-200 bg-white p-4 lg:sticky lg:top-4"
        :aria-label="t('evidenceBinder.drawer.title', { number: detail.number })"
    >
        <header class="mb-4 border-b border-neutral-100 pb-3">
            <h2 class="text-lg font-semibold">
                {{ detail.number }} — {{ detail.title }}
            </h2>
            <p v-if="detail.stale" class="mt-2 text-sm text-amber-800 bg-amber-50 rounded px-2 py-1">
                {{ t('evidenceBinder.stale_badge') }}
            </p>
        </header>

        <section class="mb-4">
            <h3 class="text-sm font-medium mb-2">{{ t('evidenceBinder.drawer.owner') }}</h3>
            <form name="evidence-binder-owner" class="flex flex-col gap-2" @submit.prevent="saveOwner">
                <SearcheableSelect
                    v-model="ownerId"
                    :values="userOptions"
                    :display="userLabel"
                    :placeholder="t('evidenceBinder.drawer.owner_placeholder')"
                />
                <Can subject="evidence_binder" :actions="['update']">
                    <AppButton buttonStyle="primary" type="submit" :disabled="savingOwner">
                        {{ t('evidenceBinder.drawer.save_owner') }}
                    </AppButton>
                </Can>
            </form>
        </section>

        <section class="mb-4">
            <h3 class="text-sm font-medium mb-2">{{ t('evidenceBinder.drawer.controlling_documents') }}</h3>
            <ul class="text-sm space-y-2">
                <li v-for="doc in detail.controllingDocuments" :key="doc.linkId">
                    <a :href="doc.href" class="text-blue-700 hover:underline">{{ doc.documentCode }} — {{ doc.title }}</a>
                    <span class="text-neutral-500"> · {{ doc.versionLabel }}</span>
                </li>
                <li v-if="!detail.controllingDocuments.length" class="text-neutral-500">
                    {{ t('evidenceBinder.drawer.none') }}
                </li>
            </ul>
        </section>

        <section class="mb-4">
            <h3 class="text-sm font-medium mb-2">{{ t('evidenceBinder.drawer.records') }}</h3>
            <ul class="text-sm space-y-2">
                <li v-for="rec in detail.records" :key="rec.linkId">
                    <a :href="rec.href" class="text-blue-700 hover:underline">{{ rec.title }}</a>
                    <span class="text-neutral-500"> · {{ rec.recordType }}</span>
                    <span v-if="rec.date"> · {{ formatDateToDay(rec.date) }}</span>
                </li>
            </ul>
        </section>

        <section class="mb-4">
            <h3 class="text-sm font-medium mb-2">{{ t('evidenceBinder.drawer.audit_result') }}</h3>
            <p class="text-sm">
                {{ detail.latestInternalAuditResult.gradeCode }}
                <span v-if="detail.latestInternalAuditResult.endDate">
                    · {{ formatDateToDay(detail.latestInternalAuditResult.endDate) }}
                </span>
            </p>
        </section>

        <section v-if="detail.openNonconformities !== null" class="mb-4">
            <h3 class="text-sm font-medium mb-2">{{ t('evidenceBinder.drawer.open_ncs') }}</h3>
            <ul class="text-sm space-y-1">
                <li v-for="nc in detail.openNonconformities" :key="nc.id">{{ nc.title }} ({{ nc.status }})</li>
                <li v-if="!detail.openNonconformities?.length" class="text-neutral-500">
                    {{ t('evidenceBinder.drawer.none') }}
                </li>
            </ul>
        </section>

        <section>
            <h3 class="text-sm font-medium mb-2">{{ t('evidenceBinder.drawer.candidates') }}</h3>
            <ul class="text-sm space-y-3">
                <li v-for="c in detail.candidates" :key="c.linkId" class="border border-neutral-100 rounded p-2">
                    <div>{{ c.title }} ({{ c.sourceClauseNumber }}, {{ c.crosswalkRelation }})</div>
                    <Can subject="evidence_binder" :actions="['update']">
                        <div class="mt-2 flex gap-2">
                            <AppButton buttonStyle="primary" type="button" @click="$emit('accept', c.linkId)">
                                {{ t('evidenceBinder.drawer.accept_candidate') }}
                            </AppButton>
                            <AppButton buttonStyle="secondary" type="button" @click="$emit('dismiss', c.linkId)">
                                {{ t('evidenceBinder.drawer.dismiss_candidate') }}
                            </AppButton>
                        </div>
                    </Can>
                </li>
                <li v-if="!detail.candidates.length" class="text-neutral-500">
                    {{ t('evidenceBinder.drawer.none') }}
                </li>
            </ul>
        </section>
    </aside>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import SearcheableSelect from '../SearcheableSelect.vue'
import type { BinderClauseDetail } from './binder-endpoints'
import { formatDateToDay } from '@/util/util'

const props = defineProps<{
    detail: BinderClauseDetail | null
    userOptions: { id: string; label: string }[]
    savingOwner: boolean
}>()

const emit = defineEmits<{
    saveOwner: [userId: string]
    accept: [linkId: string]
    dismiss: [linkId: string]
}>()

const { t } = useI18n()
const ownerId = ref<string | null>(null)

function userLabel(opt: { id: string; label: string }) {
    return opt.label
}

watch(
    () => props.detail?.owner?.userId,
    (id) => {
        ownerId.value = id ?? null
    },
    { immediate: true }
)

function saveOwner() {
    if (ownerId.value) {
        emit('saveOwner', ownerId.value)
    }
}
</script>