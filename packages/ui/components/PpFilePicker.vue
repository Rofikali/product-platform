<script setup lang="ts">
import { computed, useId } from 'vue';
defineOptions({ inheritAttrs: false });
const props = defineProps<{ label: string; id?: string; accept?: string; multiple?: boolean; disabled?: boolean; help?: string }>();
const emit = defineEmits<{ select: [files: File[]] }>();
const generated = useId();
const fieldId = computed(() => props.id || generated);
function selected(event: Event) {
  const input = event.currentTarget as HTMLInputElement;
  emit('select', Array.from(input.files ?? []));
}
</script>
<template>
  <div class="pp-field">
    <label class="pp-label" :for="fieldId">{{ label }}</label>
    <input v-bind="$attrs" :id="fieldId" class="pp-input pp-file" type="file" :accept="accept" :multiple="multiple" :disabled="disabled" :aria-describedby="help ? fieldId + '-help' : undefined" @change="selected">
    <span v-if="help" :id="fieldId + '-help'" class="pp-muted">{{ help }}</span>
  </div>
</template>
