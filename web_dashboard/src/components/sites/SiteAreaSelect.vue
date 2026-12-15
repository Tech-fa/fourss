<template>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div class="space-y-2">
            <label class="block text-sm font-medium text-neutral-700" :for="siteInputId">
                {{ t('sites.select.site_label') }}
            </label>
            <Select2
                :id="siteInputId"
                test-id="site-area-select-site"
                v-model="siteModel"
                :values="sites"
                :display="displaySite"
                :placeholder="t('sites.select.site_placeholder')"
                :optional="optionalSite"
            />
        </div>
        <div class="space-y-2">
            <label class="block text-sm font-medium text-neutral-700" :for="areaInputId">
                {{ t('sites.select.area_label') }}
            </label>
            <Select2
                :id="areaInputId"
                test-id="site-area-select-area"
                v-model="areaModel"
                :values="areaOptions"
                :display="displayArea"
                :placeholder="t('sites.select.area_placeholder')"
                :optional="optionalArea"
                :disabled="!siteModel"
            />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Select2 from '@/components/Select2.vue'
import { useAuthStore } from '@/stores/auth'
import { getSiteOptions, type SiteSummary } from './endpoints'

type AreaOption = { id: string; name: string }

const props = withDefaults(
    defineProps<{
        siteId?: string | null
        siteAreaId?: string | null
        optionalSite?: boolean
        optionalArea?: boolean
    }>(),
    {
        siteId: null,
        siteAreaId: null,
        optionalSite: true,
        optionalArea: true,
    }
)

const emit = defineEmits<{
    'update:siteId': [value: string | null]
    'update:siteAreaId': [value: string | null]
}>()

const { t } = useI18n()
const authStore = useAuthStore()

const sites = ref<SiteSummary[]>([])
const siteInputId = 'site-area-select-site-input'
const areaInputId = 'site-area-select-area-input'
const suppressAreaClear = ref(false)

const siteModel = computed({
    get(): SiteSummary | null {
        if (!props.siteId) return null
        return sites.value.find((s) => s.id === props.siteId) || null
    },
    set(value: SiteSummary | null) {
        emit('update:siteId', value?.id ?? null)
    },
})

const areaOptions = computed((): AreaOption[] => {
    const site = siteModel.value
    if (!site?.areas?.length) return []
    return site.areas.map((a) => ({ id: a.id, name: a.name }))
})

const areaModel = computed({
    get(): AreaOption | null {
        if (!props.siteAreaId) return null
        return areaOptions.value.find((a) => a.id === props.siteAreaId) || null
    },
    set(value: AreaOption | null) {
        emit('update:siteAreaId', value?.id ?? null)
    },
})

watch(
    () => props.siteId,
    (siteId, prev) => {
        if (suppressAreaClear.value || siteId === prev) return
        emit('update:siteAreaId', null)
    }
)

const displaySite = (site?: SiteSummary | null) => {
    if (!site) return ''
    return site.code ? `${site.name} (${site.code})` : site.name
}

const displayArea = (area?: AreaOption | null) => area?.name || ''

onMounted(async () => {
    try {
        sites.value = (await getSiteOptions(authStore)) || []
        suppressAreaClear.value = true
        if (props.siteId && !siteModel.value) {
            const match = sites.value.find((s) => s.id === props.siteId)
            if (match) emit('update:siteId', match.id)
        }
        suppressAreaClear.value = false
    } catch {
        sites.value = []
    }
})
</script>