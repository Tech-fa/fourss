<template>
    <BreadCrums
        :crumbs="breadcrumbs"
    />
    <div id="content" class="pt-10 px-6">
        <div id="risk-form" class="max-w-2xl mx-auto">
            <div v-if="loading" class="flex justify-center items-center h-screen">
                <Spinner width="5" />
            </div>
            <Form @submit="saveRisk" ref="formRef" v-else>
                <div class="bg-white rounded-lg border border-neutral-200 p-6">
                    <div class="space-y-6">
                        <AppInputForm
                            name="name"
                            :label="t('risks.add_risk_form.label_name')"
                            :placeholder="t('risks.add_risk_form.placeholder_name')"
                            :rules="(v: any) => (!v ? t('risks.add_risk_form.rule_name_required') : true)"
                            required
                            :value="isEdit ? name : undefined"
                            test-id="risk-name-input"
                        />

                        <div class="grid grid-cols-2 gap-6">
                            <div>
                                <label class="block mb-4 font-bold text-lg">{{
                                    t('risks.add_risk_form.section_causes')
                                }}</label>
                                <div class="space-y-3" test-id="causes-section">
                                    <div
                                        v-for="(cause, index) in causes"
                                        :key="cause.id"
                                        class="flex gap-2"
                                    >
                                        <AppInputForm
                                            :name="`cause-${cause.id}`"
                                            :label="t('risks.add_risk_form.cause_label', { n: index + 1 })"
                                            :placeholder="t('risks.add_risk_form.placeholder_cause')"
                                            :rules="(v: any) => (!v ? t('risks.add_risk_form.rule_cause_required') : true)"
                                            required
                                            class="flex-1"
                                            :value="cause.value || undefined"
                                            :test-id="`cause-input-${cause.id}`"
                                        />
                                        <button
                                            type="button"
                                            class="p-2 hover:bg-neutral-100 rounded mt-6"
                                            @click="removeCause(cause.id)"
                                            :test-id="`cause-delete-${cause.id}`" 
                                        >
                                            <i class="fa-solid fa-trash text-neutral-600"></i>
                                        </button>
                                    </div>
                                    <button
                                        @click="addCause"
                                        type="button"
                                        class="text-neutral-600 hover:text-neutral-900 flex items-center space-x-2"
                                        test-id="add-cause-button"
                                    >
                                        <i class="fa-solid fa-plus"></i>
                                        <span>{{ t('risks.add_risk_form.add_cause') }}</span>
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label class="block mb-4 font-bold text-lg">{{
                                    t('risks.add_risk_form.section_effects')
                                }}</label>
                                <div class="space-y-3" test-id="effects-section">
                                    <div
                                        v-for="(effect, index) in effects"
                                        :key="effect.id"
                                        class="flex gap-2"
                                    >
                                        <AppInputForm
                                            :name="`effect-${effect.id}`"
                                            :label="t('risks.add_risk_form.effect_label', { n: index + 1 })"
                                            :placeholder="t('risks.add_risk_form.placeholder_effect')"
                                            :rules="(v: any) => (!v ? t('risks.add_risk_form.rule_effect_required') : true)"
                                            required
                                            class="flex-1"
                                            :value="effect.value || undefined"
                                            :test-id="`effect-input-${effect.id}`"
                                        />
                                        <button
                                            type="button"
                                            class="p-2 hover:bg-neutral-100 rounded mt-6"
                                            @click="removeEffect(effect.id)"
                                            :test-id="`effect-delete-${effect.id}`"   
                                        >
                                            <i class="fa-solid fa-trash text-neutral-600"></i>
                                        </button>
                                    </div>
                                    <button
                                        @click="addEffect"
                                        type="button"
                                        class="text-neutral-600 hover:text-neutral-900 flex items-center space-x-2"
                                        test-id="add-effect-button"
                                    >
                                        <i class="fa-solid fa-plus"></i>
                                        <span>{{ t('risks.add_risk_form.add_effect') }}</span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div class="flex justify-end space-x-3 pt-6 border-t border-neutral-200">
                            <AppButton 
                                buttonStyle="secondary" 
                                type="button" 
                                :href="cancelHref"
                                @click="!fromDetail && router.back()" 
                                test-id="cancel-risk-button"
                            >
                                {{ t('common.cancel') }}
                            </AppButton>
                            <AppButton buttonStyle="primary" type="submit" :loading="isSaving" test-id="save-risk-button">
                                {{ t('risks.add_risk_form.save_risk') }}
                            </AppButton>
                        </div>
                    </div>
                </div>
            </Form>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import BreadCrums from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import AppInputForm from '../AppInputForm.vue'
import { Form } from 'vee-validate'
import { useToast } from '@/stores/notification'
import { useAuthStore } from '../../stores/auth'
import { apiGet, apiPost, apiPut } from '../../util/api'
import { useRoute } from 'vue-router'
import {
    type Risk,
    type RiskAssessment,
    type RiskFactor,
    type RiskFactorScale,
    type RiskRange,
    type Rpn
} from '@/util/interfaces'
import { useDialog } from '@/stores/dialog'
import AddRpn from './add-rpn.vue'
import { XMarkIcon } from '@heroicons/vue/24/outline'
import Spinner from '../Spinner.vue'
import { formatApiErrorMessage } from '@/util/util'
import { PROCESS_ROOT, resolveProcessId } from '../processes/process-paths'
import { riskCrumbs, riskPaths } from './paths'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()
const { t, locale } = useI18n()
const formRef = ref()

const isSaving = ref(false)
const initialRpn = ref<Rpn>()
const residualRpn = ref<Rpn>()
const assessment = ref<RiskAssessment>()
const dialog = useDialog()
const causes = ref([{ id: 1, value: '' }])
const effects = ref([{ id: 1, value: '' }])
let causeIdCounter = 2
let effectIdCounter = 2
const id = route.params.id
const riskId = route.params.riskId
const name = ref('')
const processId = computed(() => resolveProcessId(route))

const isEdit = ref(!!riskId)
const loading = ref(true)
const fromDetail = route.query.from === 'detail'
const cancelHref = computed(() =>
    fromDetail && isEdit.value && processId.value
        ? riskPaths.riskView(processId.value, id, String(riskId))
        : undefined
)

const breadcrumbs = computed(() => {
    void locale.value
    if (isEdit.value && fromDetail) {
        return riskCrumbs(t, processId.value, [
            {
                name: t('risks.assessment_form.breadcrumb_risk_assessment'),
                path: processId.value ? riskPaths.assessmentView(processId.value, id) : PROCESS_ROOT,
                icon: 'fa-solid fa-clipboard-list'
            },
            {
                name: t('risks.add_risk_form.breadcrumb_view_risk'),
                path: processId.value
                    ? riskPaths.riskView(processId.value, id, String(riskId))
                    : PROCESS_ROOT,
                icon: 'fa-solid fa-eye'
            },
            {
                name: t('risks.add_risk_form.breadcrumb_edit_risk'),
                icon: 'fa-solid fa-pen-to-square'
            }
        ])
    }
    return riskCrumbs(t, processId.value, [
        {
            name: t('risks.assessment_form.breadcrumb_risk_assessment'),
            path: processId.value ? riskPaths.assessmentView(processId.value, id) : PROCESS_ROOT,
            icon: 'fa-solid fa-clipboard-list'
        },
        {
            name: isEdit.value
                ? t('risks.add_risk_form.breadcrumb_edit_risk')
                : t('risks.add_risk_form.breadcrumb_add_risk'),
            icon: isEdit.value ? 'fa-solid fa-pen-to-square' : 'fa-solid fa-plus'
        }
    ])
})
const factors = computed(() => {
    if (!assessment.value) return []
    const factorScales = assessment.value?.riskSetting?.riskFactorScales || []
    const groupedScales = factorScales.reduce(
        (acc, scale) => {
            const factor = scale.riskFactorScale.factor as RiskFactor
            if (!acc[factor.title || '']) {
                acc[factor.title || ''] = []
            }
            acc[factor.title || ''].push(scale.riskFactorScale)
            return acc
        },
        {} as Record<string, RiskFactorScale[]>
    )

    return groupedScales
})


const addCause = () => {
    causes.value.push({ id: causeIdCounter++, value: '' })
}

const removeCause = (id: number) => {
    if (causes.value.length > 1) {
        const index = causes.value.findIndex(cause => cause.id === id)
        if (index > -1) {
            causes.value.splice(index, 1)
        }
    }
}

const addEffect = () => {
    effects.value.push({ id: effectIdCounter++, value: '' })
}

const removeEffect = (id: number) => {
    if (effects.value.length > 1) {
        const index = effects.value.findIndex(effect => effect.id === id)
        if (index > -1) {
            effects.value.splice(index, 1)
        }
    }
}

const openRpnModal = () => {
    dialog.openDialog(AddRpn, {
        factors: factors.value,
        confirm: (values: any) => {
            const rpn = {
                score: values.rpn,
                factorIds: values.factors
            }
            initialRpn.value = rpn
            console.log(initialRpn.value)
            dialog.closeDialog()
        },
        cancel: () => {
            dialog.closeDialog()
        }
    })
}

const saveRisk = async (values: any) => {
    if (isSaving.value) return
    if (causes.value.length === 0 || causes.value.every(cause => !cause.value || cause.value.trim() === '')) {
        toast.showToast(t('common.error'), t('risks.add_risk_form.toast_causes_required'), 'error')
        return
    }
    if (effects.value.length === 0 || effects.value.every(effect => !effect.value || effect.value.trim() === '')) {
        toast.showToast(t('common.error'), t('risks.add_risk_form.toast_effects_required'), 'error')
        return
    }

    isSaving.value = true
    try {
        const causesList = causes.value
            .map(cause => cause.value)
            .filter(value => value && value.trim() !== '')
            .map(value => value.trim())
        
        const effectsList = effects.value
            .map(effect => effect.value)
            .filter(value => value && value.trim() !== '')
            .map(value => value.trim())
        
        // Remove duplicates
        const uniqueCauses = [...new Set(causesList)]
        const uniqueEffects = [...new Set(effectsList)]

        const payload = {
            name: values.name,
            causes: uniqueCauses,
            effects: uniqueEffects,
            initialRpn: initialRpn.value,
            residualRpn: residualRpn.value
        }
        let routeId = riskId
        if (isEdit.value) {
            await apiPut(`/risks/assessments/${id}/risks/${riskId}`, payload, authStore)
            toast.showToast(t('common.success'), t('risks.add_risk_form.toast_updated'), 'success')
            // Always redirect to risk detail page after edit
            router.push(
                processId.value
                    ? riskPaths.riskView(processId.value, id, String(riskId))
                    : PROCESS_ROOT
            )
        } else {
           const res =  await apiPost<Risk>(`/risks/assessments/${id}/risks`, payload, authStore)
           routeId = res.id.toString()
           toast.showToast(t('common.success'), t('risks.add_risk_form.toast_created'), 'success')
           router.push(
               processId.value ? riskPaths.riskView(processId.value, id, routeId) : PROCESS_ROOT
           )
        }

    } catch (error: any) {
        console.error('Error saving risk:', error)
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, 'errors.risk') || t('risks.add_risk_form.toast_save_failed'),
            'error'
        )
    } finally {
        isSaving.value = false
    }
}

const fetchRisk = async () => {
    if (!isEdit.value) {
        loading.value = false
        return
    }

    try {
        const risk = await apiGet<Risk>(`/risks/assessments/${id}/risks/${riskId}`, authStore)

        // Set form values
        causes.value = (risk.causes || ['']).map((cause, index) => ({ id: index + 1, value: cause }))
        effects.value = (risk.effects || ['']).map((effect, index) => ({ id: index + 1, value: effect }))
        causeIdCounter = causes.value.length + 1
        effectIdCounter = effects.value.length + 1
        initialRpn.value = risk.initialRpn
        residualRpn.value = risk.residualRpn
        name.value = risk.name
    } catch (error: any) {
        console.error('Error fetching risk:', error)
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
                t('risks.add_risk_form.toast_fetch_failed'),
            'error'
        )
    } finally {
        loading.value = false
    }
}

// Watch for form value changes and update reactive arrays
watch(() => formRef.value?.values, (newValues) => {
    if (newValues) {
        causes.value.forEach(cause => {
            const formValue = newValues[`cause-${cause.id}`]
            if (formValue !== undefined) {
                cause.value = formValue
            }
        })
        
        effects.value.forEach(effect => {
            const formValue = newValues[`effect-${effect.id}`]
            if (formValue !== undefined) {
                effect.value = formValue
            }
        })
    }
}, { deep: true })

onMounted(() => {
    // Check if we're in edit mode based on the route

    fetchRisk()

    apiGet<RiskAssessment>(`/risks/assessments/${id}`, authStore).then((res) => {
        assessment.value = res
    })
})
</script>
