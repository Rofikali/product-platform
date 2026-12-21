<script setup lang="ts">
import { onMounted, ref } from 'vue'

const props = defineProps<{ inputId: string, disabled?: boolean, image?: { width: number, height: number } | null }>()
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
    <div :id="inputId + '-picker-help'" class="picker-note" aria-live="polite">
      <strong v-if="image">Image loaded · {{ image.width }} × {{ image.height }} px</strong>
      <p class="help">{{ image ? 'Choose or drop a new image to replace it.' : 'Drop one image here or choose a file.' }} Your image stays on this device.</p>
    </div>
    <label :for="inputId" class="picker-action" :class="image ? 'secondary' : 'primary'">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="8.5" cy="9" r="1.5" /><path d="m4 18 5-5 3 3 4-5 5 6" />
      </svg>
      Choose a JPEG or PNG
      <input :id="inputId" ref="input" type="file" accept="image/jpeg,image/png" :disabled="disabled" :aria-describedby="inputId + '-picker-help'" @change="choose">
    </label>
    <details class="phone-help">
      <summary>Phone photo too large or sideways?</summary>
      <p class="help">Keep the original. Save a smaller copy in your phone’s photo editor, for example 1600 × 1200 pixels and under 4 MiB. Use JPEG or PNG. Check the preview because some phones store rotation separately. If needed, use Rotate and check the saved image before printing.</p>
    </details>
  </div>
</template>

<style scoped>
.local-picker { display: grid; gap: .6rem; min-width: 0; padding: 1rem; border: 1px dashed #6987b8; border-radius: .85rem; background: #0a1526; }
.local-picker:focus-within { border-color: var(--img-color-link-focus); }
.phone-help summary { color: var(--img-color-link-focus); font-size: .9rem; cursor: pointer; padding: .4rem 0; }
.phone-help summary:focus-visible { outline: 3px solid var(--img-color-link-focus); outline-offset: 2px; }
.local-picker .help { margin: 0; }
.picker-note { display: grid; gap: .35rem; overflow-wrap: anywhere; }
.picker-action { position: relative; box-sizing: border-box; justify-self: start; gap: .5rem; border-radius: .7rem; cursor: pointer; font-weight: 650; }
.picker-action svg { flex: none; }
.picker-action:focus-within { outline: 3px solid var(--img-color-link-focus); outline-offset: 3px; }
.picker-action:has(:disabled) { opacity: .6; cursor: not-allowed; }
.picker-action input[type=file] { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; cursor: inherit; margin: 0; }
.picker-action input::file-selector-button { cursor: inherit; }
</style>
