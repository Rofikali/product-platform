<script setup lang="ts">
import { computed } from 'vue'
import { fieldGuides } from '../../free-static/config/field-guides'
import { tools } from '../../free-static/config/tools'

const props = defineProps<{ currentPath: (typeof tools)[number]['path'] }>()
const guide = computed(() => fieldGuides[props.currentPath])
const alternatives = computed(() => tools.filter(tool => tool.path !== props.currentPath))
</script>

<template>
  <section class="field-guide" aria-labelledby="field-guide-title">
    <h2 id="field-guide-title">{{ guide.title }}</h2>
    <p>{{ guide.example }}</p>
    <p>{{ guide.check }}</p>
  </section>
  <nav aria-label="Other Free tools" class="free-tool-links">
    <NuxtLink v-for="tool in alternatives" :key="tool.path" :to="tool.path">{{ tool.name }} locally</NuxtLink>
    <NuxtLink to="/">All Free tools</NuxtLink>
  </nav>
</template>

<style scoped>
.field-guide { margin: 2rem 0 0; line-height: 1.6; border-top: 1px solid var(--ws-line, #405473); padding: 1.5rem 0 .25rem; }
.field-guide h2 { font-size: 1.25rem; margin: 0; letter-spacing: -.025em; }
.field-guide p { max-width: 76ch; margin: .6rem 0; color: var(--img-color-muted); }
.free-tool-links { display: flex; flex-wrap: wrap; gap: .25rem 1rem; margin-top: 1.25rem; }
.free-tool-links a { color: var(--img-color-link-focus); }
</style>
