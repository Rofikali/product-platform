<script setup lang="ts">
import { computed, useId } from 'vue';
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<{ label: string; id?: string; help?: string; error?: string; required?: boolean; disabled?: boolean; type?: 'text' | 'email' | 'search' | 'password' | 'url' | 'tel' }>(), { type: 'text' });
const model = defineModel<string>({ required: true });
const generated = useId();
const fieldId = computed(() => props.id || generated);
const description = computed(() => [props.help && fieldId.value + '-help', props.error && fieldId.value + '-error'].filter(Boolean).join(' ') || undefined);
</script>
<template>
  <div class="pp-field">
    <label class="pp-label" :for="fieldId">{{ label }}</label>
    <input v-bind="$attrs" :id="fieldId" v-model="model" class="pp-input" :type="type" :required="required" :disabled="disabled" :aria-invalid="error ? 'true' : undefined" :aria-describedby="description">
    <span v-if="help" :id="fieldId + '-help'" class="pp-muted">{{ help }}</span>
    <span v-if="error" :id="fieldId + '-error'" class="pp-error">{{ error }}</span>
  </div>
</template>
