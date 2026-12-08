<script setup lang="ts">
defineProps<{ message: string, error: string }>()
</script>

<template>
  <p class="status" role="status">{{ message }}</p>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
</template>
