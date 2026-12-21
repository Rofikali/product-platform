<script setup lang="ts">
import FreeEditorFeedback from '~/components/free/FreeEditorFeedback.vue'
import FreeLocalFilePicker from '~/components/free/FreeLocalFilePicker.vue'
import { computed, reactive, ref, watch } from 'vue'
import { useLocalResize } from '~/composables/useLocalResize'
import FreeDragHandles from '~/components/free/FreeDragHandles.vue'
import { useSurfaceDrag } from '~/composables/useSurfaceDrag'
import { stretchCrop } from '~/utils/visual-edit'
import { initialCrop, moveCrop, parsePixelCrop, type PixelCrop } from '~/utils/local-crop'
const fields = reactive({ x: '0', y: '0', width: '1', height: '1' })
const square = ref(false), input = ref<InstanceType<typeof FreeLocalFilePicker> | null>(null)
const { source, result, busy, error, message, select, resize, cancel, reset, invalidate } = useLocalResize((): PixelCrop => parsePixelCrop(fields, source.value!))
const selection = computed(() => { try { return source.value ? parsePixelCrop(fields, source.value) : null } catch { return null } })
const invalid = computed(() => {
  if (!source.value) return ''
  try { parsePixelCrop(fields, source.value); return '' } catch (e) { return (e as Error).message }
})
function setSelection(crop: PixelCrop) { invalidate(); for (const key of ['x', 'y', 'width', 'height'] as const) fields[key] = String(crop[key]) }
const { down, cancel: stopDrag } = useSurfaceDrag((bounds, edge) => {
  const start = selection.value, image = source.value
  if (!start || !image || busy.value) return
  const sx = image.width / bounds.width, sy = image.height / bounds.height
  return (dx, dy) => {
    if (busy.value || image !== source.value) return
    const next = edge ? stretchCrop(start, image, edge, dx * sx, dy * sy, square.value)
      : moveCrop(start, image, dx * sx, dy * sy)
    if ((['x', 'y', 'width', 'height'] as const).some(k => next[k] !== selection.value?.[k])) setSelection(next)
  }
})
watch(busy, stopDrag)
function resetSelection() { stopDrag(); square.value = false; if (source.value) setSelection(initialCrop(source.value)) }
watch(source, resetSelection)
function edit(key: keyof PixelCrop, value: string) {
  stopDrag(); invalidate(); fields[key] = value
  if (square.value && (key === 'width' || key === 'height')) fields[key === 'width' ? 'height' : 'width'] = value
}
function aspect(event: Event) { stopDrag(); square.value = (event.target as HTMLSelectElement).value === 'square'; if (source.value) setSelection(initialCrop(source.value, square.value)) }
function key(event: KeyboardEvent) {
  if (!selection.value || !source.value || busy.value) return
  const steps: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  const step = steps[event.key]; if (!step) return
  event.preventDefault(); const distance = event.shiftKey ? 10 : 1
  setSelection(moveCrop(selection.value, source.value, step[0] * distance, step[1] * distance))
}
const pickerError = ref('')
function choose(file: File) { pickerError.value = ''; void select(file) }
function remove() { pickerError.value = ''; stopDrag(); reset(); input.value?.focus() }
const guide = 'Choose a JPEG or PNG, drag the edges to crop or enter exact pixel coordinates, then download the selected region as a PNG.'
useSeoMeta({ title: 'Crop an image locally — IMGENGINE', description: guide })
</script>
<template>
  <main class="page-shell"><section class="render-card local-crop local-editor-workspace-card" aria-labelledby="crop-title">
    <p class="eyebrow">IMGENGINE · LOCAL TOOL</p><h1 id="crop-title">Crop an image</h1>
    <p class="intro">{{ guide }}</p>
    <p class="help">No upload or account required.</p>
    <p class="help">JPEG/PNG up to 4 MiB, 4 megapixels and 8192 pixels per side. Stored pixels are shown without EXIF rotation; original metadata is not preserved. Colors may vary by browser.</p>
    <div class="editor-workspace">
      <section class="editor-controls" aria-labelledby="crop-settings-title">
        <h2 id="crop-settings-title">Image settings</h2>
        <form class="render-form" @submit.prevent="resize">
          <FreeLocalFilePicker :image="source" ref="input" input-id="crop-file" @select="choose" @reject="pickerError = $event" />
          <fieldset v-if="source" class="layout-fields" :disabled="busy"><legend>Crop selection in pixels</legend>
            <label v-for="axis in (['x', 'y', 'width', 'height'] as const)" :key="axis">{{ { x: 'Left', y: 'Top', width: 'Width', height: 'Height' }[axis] }}<input :value="fields[axis]" inputmode="numeric" aria-describedby="crop-help" @input="edit(axis, ($event.target as HTMLInputElement).value)"></label>
            <label>Aspect ratio<select :value="square ? 'square' : 'free'" @change="aspect"><option value="free">Free</option><option value="square">Square</option></select></label>
            <button class="secondary" type="button" @click="resetSelection">Reset selection</button>
            <p id="crop-help" class="help layout-note">Left/top start at zero. Output up to 4096 pixels per side and 4 megapixels. Reset centers the largest allowed selection.</p>
          </fieldset>
          <p v-if="invalid" class="error" role="alert">{{ invalid }}</p>
          <div class="selection-actions"><button v-if="source" type="submit" class="primary" :disabled="busy || !!invalid">Crop locally</button><button v-if="busy" type="button" class="secondary" @click="cancel">Cancel</button><button v-if="source || busy || error || pickerError" type="button" class="secondary" @click="remove">Remove image</button></div>
        </form>
        <FreeEditorFeedback :message="message" :error="pickerError || error" />
      </section>
      <section class="editor-previews" aria-labelledby="crop-previews-title">
        <h2 id="crop-previews-title">Image previews</h2>
        <p v-if="!source" class="help editor-empty">Choose a local image to see its preview here.</p>
        <div v-if="source" class="crop-preview-panel">
          <h3>Crop selection</h3>
          <div v-if="source" class="crop-stage" :style="{ width: `min(100%, ${24 * source.width / source.height}rem)`, aspectRatio: `${source.width} / ${source.height}` }" role="group" aria-label="Crop selection preview" tabindex="0" aria-describedby="crop-controls" @pointerdown="down" @keydown="key">
            <img :src="source.url" alt="Local source image" draggable="false">
            <img v-if="selection" class="selected" :src="source.url" alt="" draggable="false"
              :style="{ clipPath: `inset(${selection.y / source.height * 100}% ${(source.width-selection.x-selection.width) / source.width * 100}% ${(source.height-selection.y-selection.height) / source.height * 100}% ${selection.x / source.width * 100}%)` }">
            <div v-if="selection" class="selection-box" :style="{ left: `${selection.x / source.width * 100}%`, top: `${selection.y / source.height * 100}%`, width: `${selection.width / source.width * 100}%`, height: `${selection.height / source.height * 100}%` }"><FreeDragHandles v-if="!busy" :square="square" /></div>
          </div>
          <p v-if="source" id="crop-controls" class="help">Drag inside to move or pull a purple handle to resize. Use the fields for precision. Arrow keys move one pixel. Hold Shift for ten. Selected: {{ selection ? `${selection.width} × ${selection.height} at ${selection.x}, ${selection.y}` : 'invalid' }}.</p>
        </div>
        <section v-if="result" class="result" aria-label="Cropped image"><h3>Cropped output</h3><img :src="result" alt="Cropped PNG preview"><a class="primary" :href="result" download="imgengine-cropped.png">Download PNG</a></section>
      </section>
    </div>
    <FreeToolLinks current-path="/crop-image" />
  </section></main>
</template>
<style scoped>
.local-crop > .help { margin-top: 1rem; }
.crop-preview-panel { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; margin-top: 1rem; min-width: 0; }
.crop-stage { position: relative; touch-action: none; user-select: none; margin: auto; cursor: move; }
.crop-stage img { width: 100%; height: 100%; display: block; pointer-events: none; }
.selection-box { position: absolute; box-sizing: border-box; pointer-events: none; outline: 2px solid white; box-shadow: 0 0 0 3px #4128ad; }
.selection-box::before { position: absolute; inset: 0; content: ''; background: linear-gradient(90deg, transparent 33%, #fff8 33%, #fff8 33.45%, transparent 33.45% 66%, #fff8 66% 66.45%, transparent 66.45%),linear-gradient(transparent 33%, #fff8 33%, #fff8 33.45%, transparent 33.45% 66%, #fff8 66% 66.45%, transparent 66.45%); }
.crop-stage img { filter: brightness(.47); }
.crop-stage img.selected { position: absolute; inset: 0; filter: none; }
.crop-stage:focus-visible, input:focus-visible, select:focus-visible { outline: 3px solid #b7d0ff; outline-offset: 3px; }

</style>
