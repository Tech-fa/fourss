<template>
    <div id="ohs-meetings-main" class="min-h-screen">
        <BreadCrums :crumbs="crumbs">
            <Can subject="ohs_meetings" :actions="['create']">
                <IconTooltipButton
                    buttonStyle="secondary"
                    :href="`${OHS_MEETINGS_PATH}/add`"
                    test-id="add-ohs-meeting-button"
                    :text="t('ohsMeetings.list.add_button')"
                    iconClass="fa-solid fa-plus"
                />
            </Can>
        </BreadCrums>
        <main class="pt-6 sm:px-2 2xl:px-8 space-y-4">
            <div
                v-if="annualWarning"
                class="rounded-md bg-amber-50 border border-amber-200 px-4 py-3 text-amber-900 text-sm"
                data-testid="ohs-meetings-annual-warning"
            >
                {{ t('ohsMeetings.list.annual_warning') }}
            </div>
            <Table
                :skip-padding="true"
                :cols="columns"
                :column-labels="columnLabels"
                :rows="tableRows"
                :entities="meetings"
                :page="currentPage"
                :total="totalItems"
                :perPage="perPage"
                :totalPages="totalPages"
                :loading="loading"
                subject="ohs_meetings"
                :entityName="t('ohsMeetings.list.entity_name')"
                :onSuccess="fetchList"
                :onNextPage="handleNextPage"
                :onPreviousPage="handlePreviousPage"
                :setPage="handleSetPage"
            />
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import IconTooltipButton from '@/components/IconTooltipButton.vue'
import Table from '@/components/Table.vue'
import { formatSiteTimestamp } from '@/util/site-time'
import { getAnnualStatus, listMeetings, type OhsMeetingListItem } from './endpoints'
import { OHS_MEETINGS_PATH } from './routes'

const { t } = useI18n()
const meetings = ref<OhsMeetingListItem[]>([])
const loading = ref(false)
const annualWarning = ref(false)
const currentPage = ref(1)
const perPage = ref(20)
const totalItems = ref(0)

const crumbs = computed(() => [
    { title: t('nav.plan'), href: '/plan' },
    { title: t('ohsMeetings.list.title') },
])

const columns = ['title', 'year', 'meetingDate', 'location', 'status']
const columnLabels = computed(() => ({
    title: t('ohsMeetings.list.col_title'),
    year: t('ohsMeetings.list.col_year'),
    meetingDate: t('ohsMeetings.list.col_date'),
    location: t('ohsMeetings.list.col_location'),
    status: t('ohsMeetings.list.col_status'),
}))

const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage.value)))

const tableRows = computed(() =>
    meetings.value.map((m) => ({
        id: m.id,
        href: `${OHS_MEETINGS_PATH}/${m.id}`,
        title: m.title,
        year: String(m.year),
        meetingDate: formatSiteTimestamp(m.meetingDate),
        location: m.location,
        status: t(`ohsMeetings.status.${m.status}`),
    })),
)

function handleNextPage() {
    if (currentPage.value < totalPages.value) {
        currentPage.value += 1
        void fetchList()
    }
}

function handlePreviousPage() {
    if (currentPage.value > 1) {
        currentPage.value -= 1
        void fetchList()
    }
}

function handleSetPage(page: number) {
    currentPage.value = page
    void fetchList()
}

async function fetchList() {
    loading.value = true
    try {
        const res = await listMeetings({ page: currentPage.value, perPage: perPage.value })
        meetings.value = res.data ?? []
        totalItems.value = res.totalCount ?? 0
        const status = await getAnnualStatus()
        annualWarning.value = !!status?.warning
    } finally {
        loading.value = false
    }
}

onMounted(fetchList)
</script>