<template>
    <div class="org-matrix-container">
        <div class="space-y-2" v-if="showTeamSelect">
            <label class="block text-sm font-medium text-neutral-700">
                {{ t('admin_org_unit_tree.title_plural') }}
                <span class="text-red-700">*</span>
            </label>
            <div test-id="org-unit-tree">
                <SearcheableMultiSelect
                    v-model="selectedTeams"
                    :results="teams"
                    :display="(team?: OrganizationUnit) => team?.name || ''"
                    :placeholder="t('admin_org_unit_tree.search_placeholder')"
                    test-id="matrix-teams-multiselect"
                />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import type { OrganizationUnit } from '@/util/interfaces'
import { getOrgUnits } from '@/components/common/endpoints'
import { showTeamPicker, resolveSelectedTeams } from '@/util/teams-feature'
import SearcheableMultiSelect from '../SearcheableMultiSelect.vue'

const { t } = useI18n()

const props = defineProps<{
    updateMatrixUnits: (units: OrganizationUnit[]) => void
    initialUnits: OrganizationUnit[]
    isInitial: boolean
    updateIncludeChildren: (includeChildren: boolean) => void
}>()

const authStore = useAuthStore()
const teams = ref<OrganizationUnit[]>([])
const selectedTeams = ref<OrganizationUnit[]>([])

const showTeamSelect = computed(() => showTeamPicker(teams.value.length))

watch(
    selectedTeams,
    (units) => {
        props.updateMatrixUnits(units)
    },
    { deep: true }
)

onMounted(async () => {
    props.updateIncludeChildren(false)
    try {
        const response = await getOrgUnits('risks', authStore)
        teams.value = response || []

        const orgIds = props.initialUnits.map((unit) => unit.id)
        selectedTeams.value = resolveSelectedTeams(
            teams.value,
            teams.value.filter((team) => orgIds.includes(team.id))
        )
    } catch (error) {
        console.error('Error fetching organization units:', error)
    }
})
</script>
