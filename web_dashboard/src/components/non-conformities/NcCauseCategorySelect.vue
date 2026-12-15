<template>
    <Select2
        v-model="selected"
        :values="categories"
        :display="displayCategory"
        :placeholder="placeholder ?? t('nc.causeCategories.selectPlaceholder')"
        :optional="optional"
        :test-id="testId ?? 'nc-cause-category-select'"
    />
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Select2 from '@/components/Select2.vue'
import { useAuthStore } from '@/stores/auth'
import { listNcCauseCategories, type NcCauseCategory } from './endpoints'

const props = withDefaults(
    defineProps<{
        modelValue?: string | null
        optional?: boolean
        placeholder?: string
        testId?: string
    }>(),
    {
        modelValue: null,
        optional: true,
    }
)

const emit = defineEmits<{
    'update:modelValue': [value: string | null]
}>()

const { t, te } = useI18n()
const authStore = useAuthStore()
const categories = ref<NcCauseCategory[]>([])

const displayCategory = (cat: NcCauseCategory | null) => {
    if (!cat) return ''
    if (cat.key) {
        const key = `nc.causeCategories.${cat.key}`
        const label = t(key)
        if (label !== key) return label
    }
    return cat.name
}

const selected = computed({
    get(): NcCauseCategory | null {
        if (!props.modelValue) return null
        return categories.value.find((c) => c.id === props.modelValue) || null
    },
    set(value: NcCauseCategory | null) {
        emit('update:modelValue', value?.id ?? null)
    },
})

const loadCategories = async () => {
    try {
        categories.value = (await listNcCauseCategories(authStore, true)) || []
    } catch {
        categories.value = []
    }
}

watch(
    () => props.modelValue,
    async (id) => {
        if (id && !categories.value.some((c) => c.id === id)) {
            await loadCategories()
        }
    }
)

onMounted(() => {
    loadCategories()
})
</script>