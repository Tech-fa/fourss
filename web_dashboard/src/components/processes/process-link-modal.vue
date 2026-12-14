<template><div /></template>
<script setup lang="ts">
export type ProcessLinkOption = { id: string; name: string }
defineProps<{ options?: ProcessLinkOption[] }>()
</script>