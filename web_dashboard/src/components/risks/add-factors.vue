<template>
    <BreadCrums :crumbs="crumbs" />
    <div id="content" class="pt-10 px-6">
        <div id="factor-form" class="max-w-2xl mx-auto">
            <Form @submit="saveFactor" ref="formRef" v-if="!loadingEntity">
                <div class="bg-white rounded-lg border border-neutral-200 p-6">
                    <div class="space-y-6">
                        <AppInputForm
                            name="name"
                            :label="t('risks.add_factors.name_label')"
                            :placeholder="t('risks.add_factors.name_placeholder')"
                            :rules="nameRule"
                            :value="factor.title"
                            required
                            test-id="name-input"
                        />

                        <div>
                            <label class="block text-sm mb-2 text-start" test-id="values-labels">{{
                                t('risks.add_factors.values_labels')
                            }}</label>
                            <div id="labels-container" class="space-y-3">
                                <div
                                    v-for="(scale, index) in factor.scales"
                                    :key="`${scale.scale}-${index}`"
                                    class="flex items-center gap-3"
                                >
                                    <div class="space-y-2 flex flex-col w-full">
                                        <label class="block text-sm text-neutral-700 text-start">
                                            {{ t('risks.add_factors.label_field') }}
                                            <span class="text-red-500">*</span>
                                        </label>

                                        <AppInput
                                            :hide-icon="true"
                                            :placeholder="t('risks.add_factors.label_placeholder')"
                                            required
                                            class="flex-1"
                                            v-model="scale.scaleName"
                                            test-id="label-input"
                                        />
                                    </div>
                                    <div class="space-y-2">
                                        <label class="block text-sm text-neutral-700 text-start">
                                            {{ t('risks.add_factors.scale_field') }}
                                        </label>

                                        <AppInput
                                            :hide-icon="true"
                                            :placeholder="t('risks.add_factors.scale_placeholder')"
                                            v-model="scale.scale"
                                            :disabled="true"
                                            type="number"
                                            required
                                            class="w-24"
                                            test-id="scale-input"
                                        />
                                    </div>
                                    <button
                                        class="p-2 hover:bg-neutral-100 rounded mt-6"
                                        @click="removeValue(scale.scale)"
                                        type="button"
                                        test-id="delete-button"
                                    >
                                        <i class="fa-solid fa-trash text-neutral-600"></i>
                                    </button>
                                </div>
                            </div>
                            <button
                                @click="() => addValue(factor.scales.length + 1)"
                                type="button"
                                class="mt-6 text-neutral-600 hover:text-neutral-900 flex items-center gap-2"
                                test-id="add-another-button"
                            >
                                <i class="fa-solid fa-plus"></i>
                                <span>{{ t('risks.add_factors.add_scale') }}</span>
                            </button>
                        </div>

                        <div
                            class="flex justify-end gap-3 rtl:justify-start pt-6 border-t border-neutral-200"
                        >
                            <AppButton
                                buttonStyle="secondary"
                                :href="settingsHref"
                                test-id="cancel-button"
                            >
                                {{ t('common.cancel') }}
                            </AppButton>
                            <AppButton
                                buttonStyle="primary"
                                type="submit"
                                :loading="isSaving"
                                test-id="save-button"
                            >
                                {{ isEdit ? t('risks.add_factors.update') : t('risks.add_factors.save') }}
                            </AppButton>
                        </div>
                    </div>
                </div>
            </Form>
            <div v-else>
                <div class="flex justify-center items-center h-full">
                    <Spinner width="5" />
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BreadCrums from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import AppInputForm from '../AppInputForm.vue'
import { apiGet, apiPost, apiPut } from '../../util/api'
import type { RiskFactor } from '../../util/interfaces'
import { useAuthStore } from '../../stores/auth'
import { Form } from 'vee-validate'
import { useToast } from '@/stores/notification'
import Spinner from '../Spinner.vue'
import AppInput from '../AppInput.vue'
import { formatApiErrorMessage } from '@/util/util'
import { PROCESS_ROOT, resolveProcessId } from '../processes/process-paths'
import { riskCrumbs, riskPaths } from './paths'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const formRef = ref()

const id = route.params.id as string
const isEdit = !!id
const loadingEntity = ref(!!id)
const isSaving = ref(false)
const processId = computed(() => resolveProcessId(route))
const settingsHref = computed(() =>
    processId.value ? riskPaths.settings(processId.value) : PROCESS_ROOT
)

const crumbs = computed(() => {
    void locale.value
    return riskCrumbs(t, processId.value, [
        {
            name: t('risks.settings.breadcrumb_settings'),
            path: settingsHref.value,
            icon: 'fa-solid fa-gear'
        },
        {
            name: isEdit ? t('risks.add_factors.breadcrumb_edit') : t('risks.add_factors.breadcrumb_add'),
            path: processId.value
                ? isEdit
                    ? riskPaths.factorEdit(processId.value, id)
                    : riskPaths.factors(processId.value)
                : PROCESS_ROOT,
            icon: 'fa-solid fa-plus'
        }
    ])
})

const nameRule = (v: any) => (!v ? t('risks.add_factors.name_required') : true)

const factor = ref<RiskFactor>({
    id: 0,
    title: undefined,
    scales: []
})

const addValue = (scale: number = 0) => {
    factor.value.scales.push({
        scale: scale,
        scaleName: undefined
    })
}

const removeValue = (scale: number) => {
    const newScales = [...factor.value.scales.filter((s: any) => s.scale !== scale)]
    newScales.forEach((s: any, i: number) => {
        s.scale = i + 1
    })
    factor.value.scales = newScales
}

const fetchFactor = async () => {
    if (!isEdit) return

    try {
        const response = await apiGet<RiskFactor>(`/risks/factors/${id}`, authStore)
        factor.value = response
    } catch (error) {
        console.error('Error fetching factor:', error)
        toast.showToast(t('common.error'), t('risks.add_factors.toast_fetch_failed'), 'error')
    } finally {
        loadingEntity.value = false
    }
}

const saveFactor = async (values: any) => {
    if (isSaving.value) return

    isSaving.value = true
    if (factor.value.scales.length === 0) {
        toast.showToast(t('common.error'), t('risks.add_factors.toast_scales_required'), 'error')
        isSaving.value = false
        return
    }
    if (factor.value.scales.some((scale: any) => !scale.scaleName)) {
        toast.showToast(t('common.error'), t('risks.add_factors.toast_labels_required'), 'error')
        isSaving.value = false
        return
    }

    const normalizedNames = factor.value.scales.map((s: any) => (s.scaleName || '').trim().toLowerCase())
    const hasDuplicateNames = normalizedNames.some(
        (name: string, index: number) => normalizedNames.indexOf(name) !== index
    )
    if (hasDuplicateNames) {
        toast.showToast(t('common.error'), t('risks.add_factors.toast_labels_unique'), 'error')
        isSaving.value = false
        return
    }

    try {
        const payload = {
            title: values.name,
            scales: factor.value.scales.map((scale: any) => ({
                scale: scale.scale,
                scaleName: scale.scaleName
            }))
        }
        if (isEdit) {
            await apiPut(`/risks/factors/${id}`, payload, authStore)
            toast.showToast(t('common.success'), t('risks.add_factors.toast_updated'), 'success')
        } else {
            await apiPost('/risks/factors', payload, authStore)
            toast.showToast(t('common.success'), t('risks.add_factors.toast_created'), 'success')
        }
        router.push(settingsHref.value)
    } catch (error: any) {
        console.error('Error saving factor:', error)
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error.response?.data, t,'errors.risk') || t('risks.add_factors.toast_save_failed'),
            'error'
        )
    } finally {
        isSaving.value = false
    }
}

onMounted(() => {
    if (isEdit) {
        fetchFactor()
    } else {
        addValue(1)
    }
})
</script>
