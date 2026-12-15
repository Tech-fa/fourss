<template>
    <aside
        v-if="clause"
        class="w-full max-w-md border border-neutral-200 rounded-lg bg-white p-4"
        :aria-label="t('standardsLibrary.drawer.title')"
    >
        <h2 class="text-lg font-semibold">
            {{ clause.number }} — {{ clause.title }}
        </h2>
        <p v-if="clause.guidance" class="mt-3 text-sm text-neutral-700">
            {{ clause.guidance }}
        </p>
        <section v-if="clause.documentedInformation?.length" class="mt-4">
            <h3 class="text-sm font-medium text-neutral-900">
                {{ t('standardsLibrary.drawer.documented_information') }}
            </h3>
            <ul class="mt-2 space-y-2 text-sm">
                <li v-for="doc in clause.documentedInformation" :key="doc.id">
                    <span class="font-medium">{{ doc.title }}</span>
                    <span class="text-neutral-500"> ({{ doc.kind }})</span>
                </li>
            </ul>
        </section>
        <section v-if="clause.scoring" class="mt-4 text-sm">
            <h3 class="font-medium">{{ t('standardsLibrary.drawer.scoring') }}</h3>
            <p>{{ t('standardsLibrary.drawer.points', { count: clause.scoring.pointsPossible }) }}</p>
        </section>
        <Can subject="standard_library" :actions="['update']">
            <div class="mt-4 flex flex-wrap gap-2">
                <AppButton type="button" buttonStyle="secondary" @click="emit('edit-applicability')">
                    {{ t('standardsLibrary.drawer.applicability') }}
                </AppButton>
            </div>
            <div class="mt-4">
                <label class="block text-sm text-neutral-600 mb-1" for="licensed-text">
                    {{ t('standardsLibrary.drawer.licensed_label') }}
                </label>
                <p class="text-xs text-neutral-500 mb-1">
                    {{ t('standardsLibrary.drawer.licensed_private') }}
                </p>
                <textarea
                    id="licensed-text"
                    v-model="licensedText"
                    name="licensedText"
                    rows="5"
                    class="w-full rounded-lg border border-neutral-300 p-2 text-sm"
                />
                <AppButton
                    type="button"
                    class="mt-2"
                    buttonStyle="primary"
                    :loading="savingLicensed"
                    @click="saveLicensed"
                >
                    {{ t('standardsLibrary.drawer.save_licensed') }}
                </AppButton>
            </div>
        </Can>
    </aside>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import type { PublicClause } from './endpoints'

const props = defineProps<{
    clause: PublicClause | null
    savingLicensed?: boolean
}>()

const emit = defineEmits<{
    'edit-applicability': []
    'save-licensed': [string | null]
}>()

const { t } = useI18n()
const licensedText = ref('')

watch(
    () => props.clause,
    (value) => {
        licensedText.value = value?.licensedText ?? ''
    },
    { immediate: true }
)

const saveLicensed = () => emit('save-licensed', licensedText.value.trim() || null)
</script>