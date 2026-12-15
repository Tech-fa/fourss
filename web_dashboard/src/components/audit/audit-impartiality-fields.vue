<template>
    <div
        v-if="conflicts.length"
        class="mb-4 rounded-md border border-amber-300 bg-amber-50 p-4 space-y-2"
        data-testid="impartiality-warning"
    >
        <template v-if="showHeading">
            <p class="text-sm font-medium text-amber-900">
                {{ t('audit.impartiality.warning_title') }}
            </p>
            <p class="text-xs text-amber-800">{{ t('audit.impartiality.help') }}</p>
        </template>
        <ul class="text-sm text-amber-900 list-disc pl-5">
            <li v-for="(c, idx) in conflicts" :key="idx">
                {{ conflictLabel(c) }}
            </li>
        </ul>
        <label class="block text-sm font-medium text-neutral-800">
            {{ t('audit.impartiality.reason_label') }}
            <span class="text-red-700">*</span>
        </label>
        <textarea
            :value="reason"
            class="mt-1 w-full rounded-md border border-neutral-300 p-2 text-sm"
            rows="3"
            :placeholder="t('audit.impartiality.reason_placeholder')"
            data-testid="impartiality-reason-input"
            @input="onReasonInput"
        />
    </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { ImpartialityConflict } from '@/util/audit-impartiality'
import type { OrganizationUnit } from '@/util/interfaces'

const props = withDefaults(
    defineProps<{
        conflicts: ImpartialityConflict[]
        reason: string
        orgTeams?: OrganizationUnit[]
        showHeading?: boolean
    }>(),
    { showHeading: true },
)

const emit = defineEmits<{
    'update:reason': [value: string]
}>()

const { t } = useI18n()

const conflictLabel = (c: ImpartialityConflict) => {
    if (c.kind === 'own_work') {
        return t('audit.impartiality.own_work')
    }
    const teamName =
        props.orgTeams?.find((team) => team.id === c.teamId)?.name ||
        String(c.teamId)
    return t('audit.impartiality.own_team') + ` (${teamName})`
}

const onReasonInput = (event: Event) => {
    const target = event.target as HTMLTextAreaElement
    emit('update:reason', target.value)
}
</script>