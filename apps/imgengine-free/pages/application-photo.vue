<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, shallowRef, watch } from 'vue'
import FreeAdjustment from '~/components/free/FreeAdjustment.vue'
import { useSurfaceDrag } from '~/composables/useSurfaceDrag'
import { shiftPercent } from '~/utils/visual-edit'
import FreeLocalFilePicker from '~/components/free/FreeLocalFilePicker.vue'
import FreeEditorFeedback from '~/components/free/FreeEditorFeedback.vue'
import { createSheetSourceOwner, type SheetSource } from '~/utils/local-sheet-source'
import { applicationCrop, parseApplicationPhoto } from '~/utils/local-application-photo'
import { createApplicationPhotoWorker } from '~/utils/local-application-photo-worker'

const guide = 'Prepare a photo with your required pixel dimensions and maximum JPEG file size, then download the JPEG created entirely on your device.'
useSeoMeta({ title: 'Application Photo Assistant locally — IMGENGINE', description: guide })
const fields = reactive({ width:'200', height:'300', target:'50', x:'50', y:'50', zoom:'100' })
const sourceOwner = createSheetSourceOwner(), worker = createApplicationPhotoWorker()
const source = shallowRef<SheetSource>(), result = shallowRef<{url:string,width:number,height:number,bytes:number,quality:number}>()
const selecting = ref(false), rendering = ref(false), error = ref('')
const picker = ref<InstanceType<typeof FreeLocalFilePicker> | null>(null)
const busy = computed(() => selecting.value || rendering.value)
let file: File | undefined, generation = 0, disposed = false
const settings = computed(() => {
  try { return { spec:parseApplicationPhoto(fields.width,fields.height,fields.target,fields.x,fields.y,fields.zoom), error:'' } }
  catch(cause) { return {spec:undefined,error:cause instanceof Error ? cause.message : 'Invalid settings.'} }
})
const crop = computed(() => source.value && settings.value.spec ? applicationCrop(source.value.width,source.value.height,settings.value.spec) : undefined)
const { down, cancel: stopDrag } = useSurfaceDrag(bounds => {
  const rect = crop.value, image = source.value, spec = settings.value.spec
  if (busy.value || !rect || !image || !spec) return
  return (dx, dy) => {
    if (busy.value || source.value !== image) return
    fields.x = String(shiftPercent(spec.x, dx * image.width / bounds.width, image.width - rect.width))
    fields.y = String(shiftPercent(spec.y, dy * image.height / bounds.height, image.height - rect.height))
  }
})
watch([busy, source], stopDrag)
const message = computed(() => selecting.value ? 'Opening image locally…' : rendering.value ? 'Preparing photo locally…' : result.value ? 'Photo ready. Check the result before submitting.' : 'Choose an image and enter your requirements.')
function invalidate() {
  generation++; worker.cancel(); rendering.value=false
  if(result.value) URL.revokeObjectURL(result.value.url)
  result.value=undefined; error.value=''
}
watch(fields,invalidate,{flush:'sync'})
function reset() { invalidate(); sourceOwner.reset(); file=undefined; source.value=undefined }
function remove() { reset(); picker.value?.focus() }
async function select(chosen:File) {
  if(selecting.value || disposed) return
  reset(); const current=generation; selecting.value=true
  try {
    if(await sourceOwner.select(chosen) && current===generation && !disposed && sourceOwner.source) { file=chosen; source.value=sourceOwner.source }
  } catch { if(current===generation) error.value='Choose a valid still JPEG or PNG up to 4 MiB and 4 megapixels.' }
  finally { selecting.value=false }
}
async function generate() {
  if(busy.value || !file || !source.value || !settings.value.spec || disposed) return
  invalidate(); const current=generation, spec=settings.value.spec; rendering.value=true
  try {
    const output=await worker.render(file,spec)
    if(current!==generation || disposed) return
    result.value={url:URL.createObjectURL(output.blob),width:output.width,height:output.height,bytes:output.blob.size,quality:output.quality}
  } catch(cause) { if(current===generation) error.value=cause instanceof Error ? cause.message : 'Photo processing failed.' }
  finally { if(current===generation) rendering.value=false }
}
function cancel() { if(selecting.value) reset(); else invalidate() }
onBeforeUnmount(() => { disposed=true; reset() })
</script>

<template>
  <main class="page-shell"><section class="render-card local-editor-workspace-card" aria-labelledby="application-title">
    <p class="eyebrow">IMGENGINE · LOCAL TOOL</p>
    <h1 id="application-title">Application Photo Assistant</h1><p class="intro">{{ guide }}</p>
    <p class="help">Enter requirements from your receiving authority. Defaults are examples only, not passport or examination specifications. No face detection, background replacement or acceptance guarantee. No upload or account.</p>
    <div class="editor-workspace">
      <section class="editor-controls" aria-labelledby="application-settings"><h2 id="application-settings">Photo requirements</h2>
        <form class="render-form" @submit.prevent="generate">
          <FreeLocalFilePicker :image="source" ref="picker" input-id="application-file" :disabled="selecting" @select="select" @reject="error=$event" />
          <fieldset class="layout-fields" :disabled="busy"><legend>Dimensions, size and framing</legend>
            <label>Width (pixels)<input v-model="fields.width" inputmode="numeric"></label>
            <label>Height (pixels)<input v-model="fields.height" inputmode="numeric"></label>
            <label>Maximum size (KB)<input v-model="fields.target" inputmode="numeric"></label>
            <label>Horizontal position (%)<input v-model="fields.x" inputmode="numeric"></label>
            <label>Vertical position (%)<input v-model="fields.y" inputmode="numeric"></label>
            <label>Zoom (%)<input v-model="fields.zoom" inputmode="numeric"></label>
            <FreeAdjustment label="Adjust magnification" :min="100" :max="400" :value="fields.zoom" @adjust="fields.zoom = $event" />
            <p class="help layout-note">Output up to 4096 pixels per side and 4 megapixels. 1–4096 KB (decimal), position 0–100, zoom 100–400%. Crops without stretching; white behind transparency.</p>
          </fieldset>
          <p v-if="settings.error" class="error" role="alert">{{ settings.error }}</p>
          <div class="selection-actions">
            <button class="primary" type="submit" :disabled="busy || !source || !settings.spec">Prepare photo locally</button>
            <button v-if="busy" class="secondary" type="button" @click="cancel">Cancel</button>
            <button v-if="source || busy || error" class="secondary" type="button" @click="remove">Remove image</button>
          </div>
        </form>
        <FreeEditorFeedback :message="message" :error="error" />
      </section>
      <section class="editor-previews" aria-labelledby="application-preview"><h2 id="application-preview">Photo previews</h2>
        <div v-if="source" class="result"><h3>Source image and crop guide</h3>
          <div class="application-frame" @pointerdown="down" :style="{ aspectRatio: source.width + ' / ' + source.height, width: `min(100%, ${24 * source.width / source.height}rem)` }">
            <img :src="source.url" alt="Local source image" draggable="false">
            <svg v-if="crop" :viewBox="'0 0 '+source.width+' '+source.height" aria-hidden="true" class="application-overlay">
              <rect :x="crop.x" :y="crop.y" :width="crop.width" :height="crop.height" fill="none" stroke="#ffffff" stroke-width="2" vector-effect="non-scaling-stroke"/>
              <rect :x="crop.x" :y="crop.y" :width="crop.width" :height="crop.height" fill="none" stroke="#000000" stroke-width="1" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
            </svg>
          </div>
          <p class="help">{{ source.width }} × {{ source.height }} pixels. Drag the frame or enter positions. Zoom in to make room to move on both axes.</p>
        </div>
        <section v-if="result" class="result" aria-label="Prepared photo"><h3>Prepared JPEG</h3>
          <p class="help">{{ result.width }} × {{ result.height }} pixels · {{ result.bytes }} bytes · JPEG quality {{ result.quality }}.</p>
          <img :src="result.url" alt="Prepared application photo">
          <a class="primary" :href="result.url" download="imgengine-application-photo.jpg">Download JPEG</a>
          <p class="help">Check framing, image quality and every official requirement before submission. The tool checks dimensions and maximum file size only.</p>
        </section>
      </section>
    </div><FreeToolLinks current-path="/application-photo" />
  </section></main>
</template>

<style scoped>
.application-frame { position: relative; touch-action: none; cursor: move; user-select: none; max-width: 100%; }
.application-frame img { display: block; max-width: 100%; height: 100%; max-height: none; pointer-events: none; }
.application-overlay { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
</style>
