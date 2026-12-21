<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import FreeToolLinks from './FreeToolLinks.vue'
import FreeEditorFeedback from './FreeEditorFeedback.vue'
import FreeLocalFilePicker from './FreeLocalFilePicker.vue'
import { useLocalSheet } from '../../composables/useLocalSheet'
import { useSheetPlacement } from '../../composables/useSheetPlacement'
import { defaultSheetFields, SHEET_PAPERS, PHOTO_SIZES, matchingPhotoSize } from '../../utils/local-sheet-settings'

const guide = 'Arrange copies of one image on a sheet using physical dimensions, then download a PNG created on your device.'
useSeoMeta({ title: 'Photo Sheet Maker locally — IMGENGINE', description: guide })
const { source, result, selecting, rendering, busy, error, select, render, invalidate, cancel, reset } = useLocalSheet()
const fields = reactive(defaultSheetFields())
const input = ref<InstanceType<typeof FreeLocalFilePicker> | null>(null)
const pickerError = ref('')
const paper = ref('A4')
const { automatic, plan, spec, box, selected, note, invalid, layout, past, future, columns, frame, margin, viewBox,
  coordinate, select: selectCopy, apply, clearDraft, history, edit, paperDown, key, cropDown, adjust, resetFrame
} = useSheetPlacement(fields, source, busy, invalidate)
const frameControls = [
  ['zoom', 'Zoom', 100, 400], ['horizontal', 'Horizontal', 0, 100], ['vertical', 'Vertical', 0, 100]
] as const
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
  if (spec.value && !invalid.value && !busy.value && source.value) { pickerError.value = ''; void render(spec.value) }
}
</script>

<template>
  <main class="page-shell">
    <section class="render-card local-editor-workspace-card" aria-labelledby="photo-sheet-title">
      <p class="eyebrow">IMGENGINE · LOCAL TOOL</p>
      <h1 id="photo-sheet-title">Photo Sheet Maker</h1>
      <p class="intro">{{ guide }}</p>
      <p class="help">No upload or account required. Still JPEG or PNG, up to 4 MiB and 4 megapixels. Drag photos on the paper or enter their position in millimetres. Adjust the crop once for all copies.</p>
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
              <p class="help layout-note">1–64 copies, up to 4096 pixels per side and 10 megapixels per sheet. Changing dimensions, spacing, resolution or copies resets the layout.</p>
            </fieldset>
            <p v-if="automatic.error" class="error" role="alert">{{ automatic.error }}</p>
            <div class="selection-actions">
              <button class="primary" type="submit" :disabled="!source || busy || !spec || !!invalid">Create sheet locally</button>
              <button v-if="busy" class="secondary" type="button" @click="cancel">Cancel</button>
              <button v-if="source || busy || error || pickerError" class="secondary" type="button" @click="remove">Remove image</button>
            </div>
          </form>
          <FreeEditorFeedback :message="message" :error="pickerError || error" />
        </section>
        <section class="editor-previews" aria-labelledby="sheet-preview-title">
          <h2 id="sheet-preview-title">Sheet previews</h2>
          <div v-if="plan && box" class="sheet-tools">
            <div class="sheet-buttons">
              <button class="secondary" type="button" :disabled="busy" @click="apply({ columns: layout.columns, startAtMargin: true })">Start at top left</button>
              <button class="secondary" type="button" :disabled="busy" @click="apply({ columns: layout.columns })">Center grid</button>
              <button class="secondary" type="button" :disabled="busy || !past.length" @click="history(false)">Undo</button>
              <button class="secondary" type="button" :disabled="busy || !future.length" @click="history(true)">Redo</button>
            </div>
            <fieldset class="layout-fields" :disabled="busy">
              <legend>Photo placement</legend>
              <label>Move
                <select :value="selected" @change="selectCopy(Number(($event.target as HTMLSelectElement).value))">
                  <option value="0">All photos</option>
                  <option v-for="p in plan.placements" :key="p.id" :value="p.id">Photo {{ p.id }}</option>
                </select>
              </label>
              <label>Columns
                <select :value="layout.columns || 0" @change="apply({ columns: Number(($event.target as HTMLSelectElement).value) || undefined, startAtMargin: layout.startAtMargin })">
                  <option value="0">Auto ({{ columns.at(-1) }})</option>
                  <option v-for="n in columns" :key="n" :value="n">{{ n }}</option>
                </select>
              </label>
              <label v-for="axis of (['x', 'y'] as const)" :key="axis">{{ axis === 'x' ? 'Left' : 'Top' }} (mm)
                <input :value="coordinate(axis)" inputmode="decimal" :aria-invalid="!!invalid"
                  @input="edit(axis, ($event.target as HTMLInputElement).value)" @keydown.esc="clearDraft" @blur="!invalid && clearDraft()">
              </label>
              <p v-if="invalid" class="layout-note error" role="alert">{{ invalid }} <button class="secondary" type="button" @click="clearDraft">Restore position</button></p>
            </fieldset>
            <p id="move-help" class="help">Drag the photos or tap blank paper to set the top-left corner. Choose a photo under Move to position it separately. Arrow keys move one pixel, Shift moves ten.</p>
            <div class="paper-mat">
              <div class="paper" :style="{ aspectRatio: plan.width + ' / ' + plan.height, maxWidth: 460 * plan.width / plan.height + 'px' }"
                role="group" tabindex="0" aria-label="Arrange photos on paper" aria-describedby="move-help sheet-coordinates"
                @pointerdown="paperDown" @keydown="key" @dragstart.prevent>
                <svg :viewBox="'0 0 ' + plan.width + ' ' + plan.height" role="img" aria-label="Planned photo positions on white paper">
                  <rect :width="plan.width" :height="plan.height" fill="#fff" />
                  <rect :x="margin" :y="margin" :width="plan.width - 2 * margin" :height="plan.height - 2 * margin" fill="none" stroke="#9291a6" stroke-dasharray="5 4" vector-effect="non-scaling-stroke" />
                  <g v-for="p in plan.placements" :key="p.id" :data-copy="p.id" class="copy">
                    <rect :x="p.x" :y="p.y" :width="p.width" :height="p.height" :fill="source ? '#fff' : '#e2ddfc'" />
                    <svg v-if="source" :x="p.x" :y="p.y" :width="p.width" :height="p.height" :viewBox="viewBox" overflow="hidden" preserveAspectRatio="none">
                      <image :href="source.url" :width="source.width" :height="source.height" />
                    </svg>
                    <rect :x="p.x" :y="p.y" :width="p.width" :height="p.height" fill="transparent" :stroke="selected === p.id ? '#632be7' : '#8883a1'" :stroke-width="selected === p.id ? 3 : 0.65" vector-effect="non-scaling-stroke" />
                    <text v-if="!source" :x="p.x + p.width / 2" :y="p.y + p.height / 2" text-anchor="middle" dominant-baseline="middle" :font-size="Math.min(p.width, p.height) * .36" fill="#493383">{{ p.id }}</text>
                  </g>
                  <rect v-if="!selected" :x="box.x" :y="box.y" :width="box.right - box.x" :height="box.bottom - box.y" fill="none" stroke="#6239d9" stroke-width="2" vector-effect="non-scaling-stroke" pointer-events="none" />
                </svg>
              </div>
            </div>
            <p id="sheet-coordinates" class="help" aria-live="polite">{{ selected ? 'Photo ' + selected : 'All photos' }} · Left {{ box.x }} px · Top {{ box.y }} px. {{ note }}</p>
            <p class="help">{{ plan.width }} × {{ plan.height }} pixels · {{ plan.placements.length }} copies. Dashed margins and outlines are guides only.</p>
            <p class="help">Each photo at {{ fields.dpi }} DPI is {{ plan.placements[0]!.width }} × {{ plan.placements[0]!.height }} pixels. Print at 100% and measure a test copy against {{ fields.photoWidth }} × {{ fields.photoHeight }} mm.</p>
          </div>
          <div v-if="source" class="sheet-frame">
            <h3>Frame all copies</h3>
            <p class="help">Drag inside the photo to reframe. Zoom in to move freely. Original {{ source.width }} × {{ source.height }} px.</p>
            <div class="framing" :style="plan ? { aspectRatio: plan.placements[0]!.width + ' / ' + plan.placements[0]!.height, maxWidth: 250 * plan.placements[0]!.width / plan.placements[0]!.height + 'px' } : {}" @pointerdown="cropDown" @dragstart.prevent>
              <img :src="source.url" alt="Local source image" draggable="false"
                :style="{ objectPosition: frame.horizontal + '% ' + frame.vertical + '%', transformOrigin: frame.horizontal + '% ' + frame.vertical + '%', transform: 'scale(' + frame.zoom / 100 + ')' }">
            </div>
            <fieldset class="layout-fields" :disabled="busy">
              <legend>Photo crop</legend>
              <div v-for="[k, title, min, max] in frameControls" :key="k" class="frame-line layout-note">
                <label>{{ title }} (%)
                  <input type="number" :min="min" :max="max" :value="frame[k]" @change="adjust(k, ($event.target as HTMLInputElement).valueAsNumber); ($event.target as HTMLInputElement).value = String(frame[k])">
                </label>
                <input type="range" :aria-label="title + ' slider'" :min="min" :max="max" :value="frame[k]" @input="adjust(k, ($event.target as HTMLInputElement).valueAsNumber)">
              </div>
              <button class="secondary layout-note" type="button" @click="resetFrame">Reset framing</button>
            </fieldset>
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
.sheet-tools, .sheet-frame { display: grid; min-width: 0; gap: .85rem; margin-top: 1rem; }
.sheet-tools fieldset, .sheet-frame fieldset { min-width: 0; }
.sheet-buttons { display: flex; flex-wrap: wrap; gap: .45rem; }
.sheet-buttons .secondary { flex: 1 1 auto; width: auto; padding: .5rem .7rem; font-size: .9rem; }
.sheet-buttons .secondary:disabled { cursor: default; opacity: .5; }
.paper-mat { display: grid; justify-items: center; padding: 1rem; background: #e7e6f0; border-radius: .8rem; }
.paper, .framing { width: 100%; touch-action: none; user-select: none; background: white; position: relative; }
.paper { box-shadow: 0 3px 14px #20144224; cursor: crosshair; }
.paper:focus-visible { outline: 3px solid #5c30db; outline-offset: 3px; }
.paper > svg, .framing img { display: block; width: 100%; height: 100%; position: absolute; inset: 0; }
.copy, .framing { cursor: grab; }
.paper[data-dragging] .copy, .framing[data-dragging] { cursor: grabbing; }
.framing { overflow: hidden; aspect-ratio: 1; max-width: 250px; justify-self: center; box-shadow: 0 0 0 1px #858199; }
.framing img { object-fit: cover; }
.frame-line { display: grid; grid-template-columns: minmax(5rem, 32%) minmax(0,1fr); align-items: center; gap: 1rem; }
.frame-line input[type=range] { width: 100%; padding: 0; margin: 0; min-height: 44px; accent-color: var(--ws-purple,#8bb8ff); }
.sheet-frame h3 { margin: .6rem 0 0; }
input:focus-visible, select:focus-visible { outline: 3px solid var(--img-color-link-focus); outline-offset: 3px; }
</style>
