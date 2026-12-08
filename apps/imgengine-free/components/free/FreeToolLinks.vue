<script setup lang="ts">
import { computed } from 'vue'
import { tools } from '../../free-static/config/tools'

const props = defineProps<{ currentPath: (typeof tools)[number]['path'] }>()
const alternatives = computed(() => tools.filter(tool => tool.path !== props.currentPath))
</script>

<template>
  <nav aria-label="Other Free tools" class="free-tool-links">
    <NuxtLink v-for="tool in alternatives" :key="tool.path" :to="tool.path">{{ tool.name }} locally</NuxtLink>
    <NuxtLink to="/">All Free tools</NuxtLink>
  </nav>
</template>

<style scoped>
.free-tool-links { display: flex; flex-wrap: wrap; gap: .25rem 1rem; margin-top: 1.25rem; }
.free-tool-links a { color: var(--img-color-link-focus); }
</style>
