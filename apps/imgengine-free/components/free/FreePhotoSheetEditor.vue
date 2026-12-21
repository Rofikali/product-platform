<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import FreeToolLinks from './FreeToolLinks.vue'
import FreeEditorFeedback from './FreeEditorFeedback.vue'
import FreeLocalFilePicker from './FreeLocalFilePicker.vue'
import { useLocalSheet } from '../../composables/useLocalSheet'
import { planPhotoSheet } from '../../utils/local-sheet'
import { defaultSheetFields, parseSheetFields, SHEET_PAPERS, PHOTO_SIZES, matchingPhotoSize } from '../../utils/local-sheet-settings'

const guide = 'Arrange copies of one image on a sheet using physical dimensions, then download a PNG created on your device.'
useSeoMeta({ title: 'Photo Sheet Maker locally — IMGENGINE', description: guide })
const { source, result, selecting, rendering, busy, error, select, render, invalidate, cancel, reset } = useLocalSheet()
const fields = reactive(defaultSheetFields())
const input = ref<InstanceType<typeof FreeLocalFilePicker> | null>(null)
const pickerError = ref('')
const paper = ref('A4')
const validation = computed(() => {
  try {
    const spec = parseSheetFields(fields)
    return { spec, plan: planPhotoSheet(spec), error: '' }
  } catch (cause) {
    return { spec: undefined, plan: undefined, error: cause instanceof Error ? cause.message : 'Invalid settings.' }
  }
})
const message = computed(() => selecting.value ? 'Opening image locally…'
  : rendering.value ? 'Creating sheet on this device…'
    : result.value ? 'Sheet ready. Download your PNG.'
      : source.value ? 'Image ready. Set dimensions and create a sheet.'
        : 'Choose an image to begin.')
watch(fields, () => { invalidate(); pickerError.value = '' }, { flush: 'sync' })
function applyPaper(value: string) {
  paper.value = value
  if (Object.hasOwn(SHEET_PAPERS, value)) {
    const dimensions = SHEET_PAPERS[value as keyof typeof SHEET_PAPERS]
    fields.paperWidth = String(dimensions[0])
    fields.paperHeight = String(dimensions[1])
  }
}
function applyPhoto(value: string) {
  if (!Object.hasOwn(PHOTO_SIZES, value)) return
  const [width, height] = PHOTO_SIZES[value as keyof typeof PHOTO_SIZES]
  fields.photoWidth = width
  fields.photoHeight = height
}
function choose(file: File) { pickerError.value = ''; void select(file) }
function remove() { pickerError.value = ''; reset(); input.value?.focus() }
function submit() {
  const spec = validation.value.spec
  if (spec && !busy.value && source.value) { pickerError.value = ''; void render(spec) }
}
</script>

<template>
  <main class="page-shell">
    <section class="render-card local-editor-workspace-card" aria-labelledby="photo-sheet-title">
      <p class="eyebrow">IMGENGINE · LOCAL TOOL</p>
      <h1 id="photo-sheet-title">Photo Sheet Maker</h1>
      <p class="intro">{{ guide }}</p>
      <p class="help">No upload or account required. Still JPEG or PNG, up to 4 MiB and 4 megapixels. Images are center-cropped, without stretching.</p>
      <div class="editor-workspace">
        <section class="editor-controls" aria-labelledby="sheet-settings-title">
          <h2 id="sheet-settings-title">Sheet settings</h2>
          <form class="render-form" @submit.prevent="submit">
            <FreeLocalFilePicker :image="source" ref="input" input-id="sheet-file" :disabled="selecting" @select="choose" @reject="pickerError = $event" />
            <fieldset class="layout-fields" :disabled="busy">
              <legend>Paper and photo dimensions</legend>
              <label class="layout-note">Paper size
                <select :value="paper" @change="applyPaper(($event.target as HTMLSelectElement).value)">
                  <option value="A4">A4</option><option value="A5">A5</option><option value="A6">A6</option>
                  <option value="4x6">4 × 6 inches</option><option value="custom">Custom</option>
                </select>
              </label>
              <label>Paper width (mm)<input v-model="fields.paperWidth" inputmode="decimal" :readonly="paper !== 'custom'"></label>
              <label>Paper height (mm)<input v-model="fields.paperHeight" inputmode="decimal" :readonly="paper !== 'custom'"></label>
              <label class="layout-note">Photo size preset
                <select :value="matchingPhotoSize(fields)" @change="applyPhoto(($event.target as HTMLSelectElement).value)">
                  <option value="" disabled>Custom dimensions</option>
                  <option v-for="([w, h], id) in PHOTO_SIZES" :key="id" :value="id">{{ w }} × {{ h }} mm{{ id === '2x2in' ? ' (2 × 2 inches)' : '' }}</option>
                </select>
              </label>
              <p class="help layout-note">Edit either dimension below for a custom size. Check the size requested by the receiving office.</p>
              <label>Photo width (mm)<input v-model="fields.photoWidth" inputmode="decimal"></label>
              <label>Photo height (mm)<input v-model="fields.photoHeight" inputmode="decimal"></label>
              <label>Margin (mm)<input v-model="fields.margin" inputmode="decimal"></label>
              <label>Gap (mm)<input v-model="fields.gap" inputmode="decimal"></label>
              <label>Resolution<select v-model="fields.dpi"><option value="150">150 DPI</option><option value="300">300 DPI</option></select></label>
              <label>Copies<input v-model="fields.copies" inputmode="numeric"></label>
              <p class="help layout-note">1–64 copies, up to 4096 pixels per side and 10 megapixels per sheet. Requested copies must fit.</p>
            </fieldset>
            <p v-if="validation.error" class="error" role="alert">{{ validation.error }}</p>
            <div class="selection-actions">
              <button class="primary" type="submit" :disabled="!source || busy || !validation.spec">Create sheet locally</button>
              <button v-if="busy" class="secondary" type="button" @click="cancel">Cancel</button>
              <button v-if="source || busy || error || pickerError" class="secondary" type="button" @click="remove">Remove image</button>
            </div>
          </form>
          <FreeEditorFeedback :message="message" :error="pickerError || error" />
        </section>
        <section class="editor-previews" aria-labelledby="sheet-preview-title">
          <h2 id="sheet-preview-title">Sheet previews</h2>
          <div v-if="source" class="result">
            <h3>Source image</h3>
            <p class="help">{{ source.width }} × {{ source.height }} pixels.</p>
            <img :src="source.url" alt="Local source image">
          </div>
          <div v-if="validation.plan" class="result">
            <h3>Layout guide</h3>
            <p class="help">{{ validation.plan.width }} × {{ validation.plan.height }} pixels · {{ validation.plan.placements.length }} copies. Schematic only.</p>
            <p class="help">Each photo at {{ fields.dpi }} DPI is {{ validation.plan.placements[0]!.width }} × {{ validation.plan.placements[0]!.height }} pixels. Print at 100% and measure a test copy against {{ fields.photoWidth }} × {{ fields.photoHeight }} mm.</p>
            <svg class="sheet-layout" :viewBox="'0 0 ' + validation.plan.width + ' ' + validation.plan.height" role="img" aria-label="Planned photo positions on white paper">
              <rect :width="validation.plan.width" :height="validation.plan.height" fill="#ffffff" />
              <rect v-for="placement in validation.plan.placements" :key="placement.id" :x="placement.x" :y="placement.y" :width="placement.width" :height="placement.height" fill="#b6cbe5" />
            </svg>
          </div>
          <section v-if="result" class="result" aria-label="Generated photo sheet">
            <h3>Generated PNG</h3>
            <p class="help">{{ result.width }} × {{ result.height }} pixels · {{ result.bytes }} bytes.</p>
            <img :src="result.url" alt="Generated photo sheet">
            <a class="primary" :href="result.url" download="imgengine-photo-sheet.png">Download PNG</a>
            <p class="help">The PNG records the selected DPI as physical-density metadata. In your print application choose the matching paper, actual size (100%) and disable fit-to-page. Check a test print with a ruler; printers may ignore PNG density or impose margins. No official passport compliance is claimed.</p>
          </section>
        </section>
      </div>
      <FreeToolLinks current-path="/photo-sheet" />
    </section>
  </main>
</template>

<style scoped>
.sheet-layout { display: block; width: 100%; max-height: 28rem; height: auto; }
input:focus-visible, select:focus-visible { outline: 3px solid var(--img-color-link-focus); outline-offset: 3px; }
</style>
