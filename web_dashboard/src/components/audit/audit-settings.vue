<template>
  <div id="main-container" class="min-h-screen bg-neutral-50">
    <!-- Header -->
    <BreadCrums :crumbs="crums" />
    <main class="mx-auto lg:p-12 p-6">
      <section
        class="mb-8 bg-white border rounded-lg p-6"
        aria-label="Audit programme settings"
        test-id="audit-programme-settings"
      >
        <h2 class="text-lg mb-1">{{ t('audit.programme_settings.heading') }}</h2>
        <p class="text-sm text-neutral-600 mb-4">{{ t('audit.programme_settings.lead_requires_competence_help') }}</p>
        <label class="flex items-center gap-2 text-sm" for="lead-requires-competence">
          <input
            id="lead-requires-competence"
            name="leadRequiresCompetence"
            type="checkbox"
            v-model="leadRequiresCompetence"
            @change="saveSettings"
            test-id="lead-requires-competence-toggle"
          />
          {{ t('audit.programme_settings.lead_requires_competence') }}
        </label>
      </section>
      <Tabs :tabs="tabs" v-model="currentTab" :testIds="tabTestIds"/>
      <Can subject="audit_activity_types" :actions="['read']" showIfNoPermission>
        <AuditActivityTypePage v-if="currentTab === 0" v-model:activityTypes="activityTypes" />
      </Can>
      
      <Can subject="audit_roles" :actions="['read']" showIfNoPermission>
        <AuditRole v-if="currentTab === 1" v-model:auditRoles="auditRoles" />
      </Can>
      
      <Can subject="audit_personnels" :actions="['read']" showIfNoPermission>
        <AuditPersonnel v-if="currentTab === 2"/>
      </Can>
      
      <Can subject="audit_checklist_definitions" :actions="['read']" showIfNoPermission>
        <AuditChecklistDefinitions v-if="currentTab === 3" />
      </Can>

      <Can subject="audit_programs" :actions="['read']" showIfNoPermission>
        <AuditPrograms v-if="currentTab === 4" />
      </Can>

      <Can subject="audit_finding_grades" :actions="['read']" showIfNoPermission>
        <FindingGrades v-if="currentTab === 5" />
      </Can>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { apiGet, apiPut } from '@/util/api'
import Tabs from '@/components/Tabs.vue'
import BreadCrums from '@/components/breadCrums.vue'
import AuditPersonnel from './view-audit-personnel.vue'
import AuditRole from './audit-role.vue'
import type { AuditActivityType, ListItem } from '@/util/interfaces'
import Can from '../Can.vue'
import AuditActivityTypePage from './audit-activity-type.vue'
import AuditChecklistDefinitions from './audit-checklist-definitions.vue'
import AuditPrograms from './audit-programs.vue'
import FindingGrades from './finding-grades.vue'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const leadRequiresCompetence = ref(true)

onMounted(async () => {
  try {
    const settings = await apiGet<{ leadRequiresCompetence: boolean }>(
      '/audits/settings',
      authStore,
    )
    leadRequiresCompetence.value = settings.leadRequiresCompetence
  } catch {
    /* keep default */
  }
})

const saveSettings = async () => {
  try {
    await apiPut(
      '/audits/settings',
      { leadRequiresCompetence: leadRequiresCompetence.value },
      authStore,
    )
    toast.showToast(t('common.success'), t('audit.programme_settings.saved'), 'success')
  } catch {
    toast.showToast(t('common.error'), t('common.error'), 'error')
  }
}

const crums = computed(() => {
    void locale.value
    return [
        {
            name: t('reports.modules.audits'),
            path: '/check/audits',
            icon: 'fa-solid fa-chart-line'
        },
        {
            name: t('common.settings'),
            path: '/check/audits/settings',
            icon: 'fa-solid fa-gear text-neutral-700 text-2xl'
        }
    ]
})

const tabs = computed(() => {
    void locale.value
    return [
        t('audit.settings.tab_audit_types'),
        t('audit.settings.tab_audit_roles'),
        t('audit.settings.tab_audit_personnel'),
        t('audit.settings.tab_checklist_definitions'),
        t('audit.settings.tab_audit_programs'),
        t('audit.settings.tab_finding_grades')
    ]
})

const tabTestIds = [
    'activity-types-tab-button',
    'audit-roles-tab-button',
    'audit-personnel-tab-button',
    'audit-checklist-definitions-tab-button',
    'audit-programs-tab-button',
    'finding-grades-tab-button'
]

const currentTab = ref(0)

// Handle URL query parameter for tab
const tabParam = route.query.tab
if (tabParam && !isNaN(Number(tabParam))) {
    const tabIndex = Number(tabParam)
    if (tabIndex >= 0 && tabIndex < 6) {
        currentTab.value = tabIndex
    }
}

const auditRoles = ref<ListItem[]>([])
const activityTypes = ref<AuditActivityType[]>([])
// Update URL when tab changes
watch(currentTab, (newTab) => {
    router.replace({
        query: {
            ...route.query,
            tab: newTab
        }
    })
})
</script>
