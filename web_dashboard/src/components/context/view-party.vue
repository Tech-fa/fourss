<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs" />
        <main class="pt-6 sm:px-2 2xl:px-8 space-y-6">
            <div v-if="loading" class="p-8 text-center text-neutral-500">{{ t('common.loading') }}</div>
            <template v-else-if="party">
                <div class="bg-white border rounded-lg p-6 space-y-4">
                    <div class="flex flex-col sm:flex-row sm:justify-between gap-3">
                        <div>
                            <h1 class="text-xl">{{ party.name }}</h1>
                            <p class="text-sm text-neutral-500 mt-1">
                                {{ t(`context.parties.party_types.${party.partyType}`) }}
                            </p>
                        </div>
                        <Can subject="interested_parties" :actions="['update']">
                            <IconTooltipButton
                                buttonStyle="secondary"
                                :href="`/context-of-organization/interested-parties/${party.id}/edit`"
                                test-id="party-edit-button"
                                :text="t('common.edit')"
                                iconClass="fa-solid fa-pen"
                            />
                        </Can>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                            <p class="text-neutral-500">{{ t('context.parties.col_category') }}</p>
                            <p>{{ t(`context.parties.categories.${party.category}`) }}</p>
                        </div>
                        <div>
                            <p class="text-neutral-500">{{ t('context.party_form.legal_requirement') }}</p>
                            <p>{{ t(`context.party_form.legal_requirements.${party.legalRequirement}`) }}</p>
                        </div>
                        <div class="md:col-span-2">
                            <p class="text-neutral-500">{{ t('context.party_form.needs_expectations') }}</p>
                            <p class="whitespace-pre-wrap">{{ party.needsExpectations }}</p>
                        </div>
                        <div v-if="party.howAddressed" class="md:col-span-2">
                            <p class="text-neutral-500">{{ t('context.party_form.how_addressed') }}</p>
                            <p class="whitespace-pre-wrap">{{ party.howAddressed }}</p>
                        </div>
                        <div>
                            <p class="text-neutral-500">{{ t('context.party_form.owner') }}</p>
                            <p>{{ ownerName }}</p>
                        </div>
                        <div>
                            <p class="text-neutral-500">{{ t('context.party_form.review_date') }}</p>
                            <p>{{ reviewDateLabel }}</p>
                        </div>
                        <div>
                            <p class="text-neutral-500">{{ t('context.party_form.status') }}</p>
                            <p>{{ t(`context.issues.statuses.${party.status}`) }}</p>
                        </div>
                    </div>
                </div>

                <ClauseLinksPanel
                    record-type="interested_party"
                    :record-id="party.id"
                    :can-edit="
                        authStore.hasPermissions({
                            subject: 'evidence_links',
                            actions: ['create', 'delete'],
                        }) &&
                        authStore.hasPermissions({
                            subject: 'interested_parties',
                            actions: ['update'],
                        })
                    "
                    test-id="party-clause-links"
                />
            </template>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import IconTooltipButton from '@/components/IconTooltipButton.vue'
import ClauseLinksPanel from '@/components/evidence/ClauseLinksPanel.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    getInterestedParty,
    INTERESTED_PARTIES_ERROR_I18N_PREFIX,
    type InterestedParty,
} from './endpoints'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const party = ref<InterestedParty | null>(null)
const loading = ref(true)

const partyId = computed(() => route.params.id as string)

const crumbs = computed(() => [
    {
        name: t('context.parties.breadcrumb'),
        path: '/context-of-organization/interested-parties',
        icon: 'fa-solid fa-people-group',
    },
    { name: party.value?.name || t('context.view_party.title'), path: '', icon: '' },
])

const ownerName = computed(() => {
    if (!party.value?.owner) return '—'
    return `${party.value.owner.fname || ''} ${party.value.owner.lname || ''}`.trim() || '—'
})

const reviewDateLabel = computed(() => {
    if (!party.value?.reviewDate) return '—'
    return new Date(party.value.reviewDate).toLocaleDateString()
})

onMounted(async () => {
    try {
        party.value = await getInterestedParty(partyId.value, authStore)
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, INTERESTED_PARTIES_ERROR_I18N_PREFIX) ||
                t('context.view_party.toast_load_failed'),
            'error'
        )
        router.push('/context-of-organization/interested-parties')
    } finally {
        loading.value = false
    }
})
</script>