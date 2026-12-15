<template>
    <aside
        v-if="findings.length"
        class="rounded border border-neutral-200 bg-neutral-50 p-4"
        aria-label="AI findings panel"
    >
        <h3 class="text-sm font-semibold">{{ t('readiness_scan.panel.title') }}</h3>
        <ul class="mt-3 space-y-4">
            <li v-for="finding in findings" :key="finding.id" class="rounded bg-white p-3 shadow-sm">
                <p class="text-xs uppercase text-neutral-500">{{ finding.aspect }}</p>
                <p class="text-sm font-medium">
                    {{ t('readiness_scan.panel.proposed') }}: {{ finding.proposedResult }}
                </p>
                <p class="text-sm mt-1">{{ finding.findingText }}</p>
                <ul class="mt-2 space-y-1">
                    <li v-for="citation in finding.citations" :key="citation.id" class="text-xs">
                        <button
                            type="button"
                            class="text-left text-blue-700 underline"
                            :aria-label="
                                t('readiness_scan.panel.citation_aria', {
                                    title: citation.documentTitle || citation.recordId || '',
                                    page: citation.page ?? t('readiness_scan.panel.no_page'),
                                })
                            "
                            @click="openCitation(citation)"
                        >
                            {{ citation.documentTitle || citation.recordType }}
                            <span v-if="citation.page"> — {{ t('readiness_scan.panel.page', { page: citation.page }) }}</span>
                        </button>
                        <p class="text-neutral-600 italic">"{{ citation.passage }}"</p>
                    </li>
                </ul>
                <div v-if="finding.status === 'pending'" class="mt-3 flex gap-2">
                    <AppButton
                        type="button"
                        buttonStyle="primary"
                        :aria-label="t('readiness_scan.panel.accept_aria', { aspect: finding.aspect })"
                        test-id="readiness-finding-accept"
                        @click="emit('decide', finding.id, 'accepted')"
                    >
                        {{ t('readiness_scan.panel.accept') }}
                    </AppButton>
                    <AppButton
                        type="button"
                        buttonStyle="secondary"
                        :aria-label="t('readiness_scan.panel.reject_aria', { aspect: finding.aspect })"
                        test-id="readiness-finding-reject"
                        @click="emit('decide', finding.id, 'rejected')"
                    >
                        {{ t('readiness_scan.panel.reject') }}
                    </AppButton>
                </div>
            </li>
        </ul>
    </aside>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import type { ReadinessFinding } from './endpoints'

defineProps<{ findings: ReadinessFinding[] }>()
const emit = defineEmits<{
    decide: [findingId: string, decision: 'accepted' | 'rejected']
}>()

const { t } = useI18n()

function openCitation(
    citation: ReadinessFinding['citations'][0],
) {
    if (citation.documentId && citation.page) {
        window.open(`/plan/documents/${citation.documentId}?page=${citation.page}`, '_blank')
        return
    }
    window.alert(citation.passage)
}
</script>