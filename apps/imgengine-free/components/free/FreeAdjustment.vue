<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{ label: string, value: string, min: number, max: number }>()
defineEmits<{ adjust: [value: string] }>()
const valid = computed(() => /^\d+$/.test(props.value) && Number(props.value) >= props.min && Number(props.value) <= props.max)
</script>
<template>
  <label class="layout-note adjustment">
    <span>{{ label }} <strong>{{ valid ? value : 'Check the number' }}</strong></span>
    <input type="range" :min="min" :max="max" :value="valid ? value : min" :aria-label="label"
      @input="$emit('adjust', ($event.target as HTMLInputElement).value)">
  </label>
</template>
<style scoped>
.adjustment span { display: flex; gap: .6rem; justify-content: space-between; flex-wrap: wrap; }
.adjustment input[type=range] { accent-color: var(--ws-purple, #8bb8ff); cursor: pointer; width: 100%; height: 44px; box-sizing: border-box; padding: 0; margin: 0; }
</style>
