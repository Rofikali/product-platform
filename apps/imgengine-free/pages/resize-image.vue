<script setup lang="ts">
import FreeEditorFeedback from '~/components/free/FreeEditorFeedback.vue'
import FreeLocalFilePicker from '~/components/free/FreeLocalFilePicker.vue'
import FreeResizeSurface from '~/components/free/FreeResizeSurface.vue'
import type { RasterSize } from '~/utils/local-crop'
import { linkedSize } from '~/utils/visual-edit'
import { computed, ref } from 'vue'
import { useLocalResize } from '~/composables/useLocalResize'
const { source, result, width, height, locked, busy, error, message, dimensionsError, select, change, toggleLock, resize, cancel, reset, invalidate } = useLocalResize()
const input = ref<InstanceType<typeof FreeLocalFilePicker> | null>(null)
const pickerError = ref('')
function choose(file: File) { pickerError.value = ''; void select(file) }
function remove() { pickerError.value = ''; reset(); input.value?.focus() }
const pixels = computed(() => ({ width: Number(width.value), height: Number(height.value) }))
function setSize(size: RasterSize) {
  if (!busy.value && source.value && (width.value !== String(size.width) || height.value !== String(size.height))) {
    // A drag is an atomic pair. Never round the second dimension twice.
    invalidate()
    width.value = String(size.width)
    height.value = String(size.height)
  }
}
function preset(percent: number) {
  if (!source.value) return
  const axis = source.value.width >= source.value.height ? 'width' : 'height'
  setSize(linkedSize(source.value, axis, source.value[axis] * percent / 100))
}
const guide = 'Resize a JPEG or PNG by dragging the handles or entering exact dimensions, then download the PNG on your device.'
useSeoMeta({ title: 'Resize an image locally — IMGENGINE', description: guide })
</script>

<template>
  <main class="page-shell">
    <section class="render-card local-resize local-editor-workspace-card" aria-labelledby="resize-title">
      <p class="eyebrow">IMGENGINE · LOCAL TOOL</p>
      <h1 id="resize-title">Resize an image</h1>
      <p class="intro">{{ guide }}</p>
      <p class="help">No upload or account required.</p>
      <p class="help">Up to 4 MiB, 4 megapixels and 8192 pixels per side. Stored pixels are shown without EXIF rotation; metadata is not preserved. Colors may vary by browser.</p>
      <div class="editor-workspace">
        <section class="editor-controls" aria-labelledby="resize-settings-title">
          <h2 id="resize-settings-title">Image settings</h2>
          <form class="render-form" @submit.prevent="resize">
            <FreeLocalFilePicker :image="source" ref="input" input-id="local-file" @select="choose" @reject="pickerError = $event" />
            <fieldset v-if="source" class="layout-fields" :disabled="busy">
              <legend>Output size in pixels</legend>
              <label>Width <input :value="width" inputmode="numeric" aria-describedby="size-help" @input="change('width', ($event.target as HTMLInputElement).value)"></label>
              <label>Height <input :value="height" inputmode="numeric" aria-describedby="size-help" @input="change('height', ($event.target as HTMLInputElement).value)"></label>
              <label class="layout-note"><span><input type="checkbox" :checked="locked" @change="toggleLock(($event.target as HTMLInputElement).checked)"> Maintain aspect ratio</span></label>
              <div class="layout-note percentages" role="group" aria-label="Scale from the original">
                <button v-for="value in [25, 50, 75, 100]" :key="value" type="button" class="secondary" @click="preset(value)">{{ value }}%</button>
              </div>
              <p id="size-help" class="help layout-note">1–4096 pixels per side, up to 4 megapixels. Aspect lock rounds to the nearest pixel. Presets use the original proportions and stop at the output limit.</p>
            </fieldset>
            <p v-if="dimensionsError" class="error" role="alert">{{ dimensionsError }}</p>
            <div class="selection-actions">
              <button v-if="source" class="primary" type="submit" :disabled="busy || !!dimensionsError">Resize locally</button>
              <button v-if="busy" class="secondary" type="button" @click="cancel">Cancel</button>
              <button v-if="source || busy || error || pickerError" class="secondary" type="button" @click="remove">Remove image</button>
            </div>
          </form>
          <FreeEditorFeedback :message="message" :error="pickerError || error" />
        </section>
        <section class="editor-previews" aria-labelledby="resize-previews-title">
          <h2 id="resize-previews-title">Image previews</h2>
          <p v-if="!source" class="help editor-empty">Choose a local image to see its preview here.</p>
          <FreeResizeSurface v-if="source" :source="source" :size="dimensionsError ? source : pixels" :disabled="busy || !!dimensionsError" :locked="locked" @change="setSize" />
          <p v-if="source" class="help">Source: {{ source.width }} × {{ source.height }} pixels.</p>
          <section v-if="result" class="result" aria-label="Resized image">
            <h3>Resized output</h3>
            <img :src="result" alt="Resized PNG preview">
            <a class="primary" :href="result" download="imgengine-resized.png">Download PNG</a>
          </section>
        </section>
      </div>
      <FreeToolLinks current-path="/resize-image" />
    </section>
  </main>
</template>

<style scoped>
.local-resize > .help { margin-top: 1rem; }
input:focus-visible { outline: 3px solid #b7d0ff; outline-offset: 3px; }
.percentages { display: grid; grid-template-columns: repeat(auto-fit, minmax(64px, 1fr)); gap: .4rem; }
.percentages .secondary { padding: .5rem .25rem; min-width: 0; }
</style>
