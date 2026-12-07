<script setup lang="ts">
withDefaults(defineProps<{ type?: 'button' | 'submit' | 'reset'; disabled?: boolean; busy?: boolean }>(), { type: 'button', disabled: false, busy: false });
</script>
<template>
  <button class="pp-button" :type="type" :disabled="disabled || busy" :aria-busy="busy || undefined"><slot /></button>
</template>
