<script setup lang="ts">
withDefaults(defineProps<{ kind?: 'status' | 'error' }>(), { kind: 'status' });
</script>
<template>
  <div class="pp-notice" :class="{ 'pp-error': kind === 'error' }" :role="kind === 'error' ? 'alert' : 'status'"><slot /></div>
</template>
