<template>
    <Breadcrumb :crumbs="breadcrumbCrumbs">
        <Can subject="standard_library" :actions="['create']">
            <AppButton buttonStyle="primary" type="button" @click="showImport = true">
                {{ t('standardsLibrary.library.import_button') }}
            </AppButton>
        </Can>
    </Breadcrumb>
    <main id="main-content" class="p-6">
        <div v-if="loading" class="flex justify-center py-16">
            <Spinner width="3" />
        </div>
        <div v-else class="space-y-4">
            <div
                v-for="standard in standards"
                :key="standard.id"
                class="rounded-lg border border-neutral-200 bg-white p-4"
            >
                <h2 class="text-lg font-semibold">{{ standard.name }}</h2>
                <p v-if="standard.family" class="text-sm text-neutral-500">{{ standard.family }}</p>
                <ul class="mt-3 divide-y divide-neutral-100">
                    <li
                        v-for="version in standard.versions"
                        :key="version.id"
                        class="flex items-center justify-between py-2"
                    >
                        <div>
                            <p class="font-medium">{{ version.label }}</p>
                            <p class="text-xs text-neutral-500">{{ version.status }}</p>
                        </div>
                        <AppButton
                            buttonStyle="secondary"
                            :href="`/plan/standards/library/${version.id}`"
                        >
                            {{ t('standardsLibrary.library.open_version') }}
                        </AppButton>
                    </li>
                </ul>
            </div>
        </div>
        <ImportStandardDialog
            :open="showImport"
            :loading="importing"
            @close="showImport = false"
            @import="runImport"
        />
    </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Breadcrumb from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import Spinner from '../Spinner.vue'
import ImportStandardDialog from './import-standard-dialog.vue'
import { fetchStandardsLibrary, importStandardFile, type LibraryStandard } from './endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToast()

const loading = ref(true)
const standards = ref<LibraryStandard[]>([])
const showImport = ref(false)
const importing = ref(false)

const breadcrumbCrumbs = computed(() => [
    { name: t('nav.standards'), path: '/plan/standards', icon: 'fa-solid fa-certificate' },
    { name: t('standardsLibrary.library.title'), path: '/plan/standards/library' }
])

const load = async () => {
    loading.value = true
    try {
        standards.value = await fetchStandardsLibrary(auth)
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.standard')
        toast.showToast(t('common.error'), raw, 'error')
    } finally {
        loading.value = false
    }
}

const runImport = async (body: Record<string, unknown>) => {
    importing.value = true
    try {
        await importStandardFile(body, auth)
        toast.showToast(t('common.success'), t('standardsLibrary.import.success'), 'success')
        showImport.value = false
        await load()
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.standard')
        toast.showToast(t('common.error'), raw, 'error')
    } finally {
        importing.value = false
    }
}

onMounted(load)
</script>