<script setup lang="ts">
import { onMounted, ref } from 'vue'

const props = defineProps<{ inputId: string, disabled?: boolean }>()
const emit = defineEmits<{ select: [file: File], reject: [message: string] }>()
const input = ref<HTMLInputElement | null>(null)

function admit(files: FileList | null | undefined) {
  if (props.disabled || !files?.length) return
  if (files.length !== 1) {
    emit('reject', 'Choose or drop one image at a time.')
    return
  }
  const file = files.item(0)
  if (file) emit('select', file)
}

function readSelection(target: HTMLInputElement) {
  admit(target.files)
  target.value = ''
}

function choose(event: Event) {
  readSelection(event.target as HTMLInputElement)
}

onMounted(() => {
  if (input.value?.files?.length) readSelection(input.value)
})

function drop(event: DragEvent) {
  admit(event.dataTransfer?.files)
}

defineExpose({ focus: () => input.value?.focus() })
</script>

<template>
  <div class="local-picker" role="group" aria-label="Local image selection" @dragover.prevent @drop.prevent="drop">
    <label :for="inputId">Choose a JPEG or PNG</label>
    <p :id="inputId + '-picker-help'" class="help">Drop one image here, or use the file chooser. Your image stays on this device.</p>
    <input :id="inputId" ref="input" type="file" accept="image/jpeg,image/png" :disabled="disabled" :aria-describedby="inputId + '-picker-help'" @change="choose">
  </div>
</template>

<style scoped>
.local-picker { display: grid; gap: .6rem; min-width: 0; padding: 1rem; border: 1px dashed #6987b8; border-radius: .85rem; background: #0a1526; }
.local-picker:focus-within { border-color: var(--img-color-link-focus); }
.local-picker .help { margin: 0; }
input[type=file] { max-width: 100%; min-width: 0; }
input:focus-visible { outline: 3px solid var(--img-color-link-focus); outline-offset: 3px; }
</style>
