<script setup lang="ts">
import FreeAdjustment from '~/components/free/FreeAdjustment.vue'
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import FreeEditorFeedback from '~/components/free/FreeEditorFeedback.vue'
import FreeLocalFilePicker from '~/components/free/FreeLocalFilePicker.vue'
import { loadCropPreview, type CropPreview } from '~/utils/crop-preview'
import { MAX_LOCAL_BYTES, MAX_LOCAL_PIXELS } from '~/utils/local-resize'
import { validCompressedJpeg } from '~/utils/local-compress'
import { findTargetJpeg, targetJpegBytes } from '~/utils/local-target-jpeg'
import { cleanSignaturePixels, rasterizeSignature, signatureSize, SIGNATURE_PAD_WIDTH, SIGNATURE_PAD_HEIGHT, SIGNATURE_MAX_POINTS, SIGNATURE_MAX_STROKES } from '~/utils/local-signature'

const guide = 'Draw or import your own handwritten signature, clean its background and download an image created on your device.'
useSeoMeta({ title: 'Signature Maker locally — IMGENGINE', description: guide })
type Point = { x: number, y: number }
type Stroke = Point[]
const mode = ref<'draw' | 'import'>('draw')
const pad = ref<HTMLCanvasElement>()
const strokes: Stroke[] = []
let points = 0, pointer: number | undefined
const strokeCount = ref(0)
const preview = shallowRef<CropPreview>()
const width = ref('400'), height = ref('150'), cutoff = ref('240')
const format = ref<'png' | 'jpeg'>('png'), background = ref<'transparent' | 'white'>('transparent')
const target = ref(''), busy = ref(false), error = ref(''), result = ref(''), bytes = ref(0)
let generation = 0, controller: AbortController | undefined
let disposed = false
const message = computed(() => busy.value ? 'Processing locally…' : result.value ? 'Signature ready to download.' : 'Draw or import a signature.')
function invalidate() {
  generation++
  controller?.abort()
  if (result.value) URL.revokeObjectURL(result.value)
  result.value = ''; bytes.value = 0; error.value = ''
}
watch([width, height, cutoff, format, background, target], invalidate, { flush: 'sync' })
function paint() {
  const c = pad.value, ctx = c?.getContext('2d')
  if (!c || !ctx) return
  ctx.clearRect(0, 0, c.width, c.height)
  ctx.fillStyle = ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.lineJoin = ctx.lineCap = 'round'
  for (const stroke of strokes) {
    const first = stroke[0]
    if (!first) continue
    ctx.beginPath(); ctx.arc(first.x, first.y, 2, 0, 2 * Math.PI); ctx.fill()
    if (stroke.length > 1) {
      ctx.beginPath(); ctx.moveTo(first.x, first.y)
      for (const point of stroke.slice(1)) ctx.lineTo(point.x, point.y)
      ctx.stroke()
    }
  }
}
function point(event: PointerEvent): Point {
  const rect = pad.value!.getBoundingClientRect()
  return { x: Math.max(0, Math.min(SIGNATURE_PAD_WIDTH - 1, (event.clientX - rect.left) * SIGNATURE_PAD_WIDTH / rect.width)),
    y: Math.max(0, Math.min(SIGNATURE_PAD_HEIGHT - 1, (event.clientY - rect.top) * SIGNATURE_PAD_HEIGHT / rect.height)) }
}
function start(event: PointerEvent) {
  if (busy.value || pointer !== undefined || event.button !== 0 || strokes.length >= SIGNATURE_MAX_STROKES || points >= SIGNATURE_MAX_POINTS) return
  invalidate(); pointer = event.pointerId
  pad.value?.setPointerCapture(pointer)
  strokes.push([point(event)]); points++; strokeCount.value = strokes.length; paint()
}
function move(event: PointerEvent) {
  if (pointer !== event.pointerId || points >= SIGNATURE_MAX_POINTS) return
  const stroke = strokes.at(-1)
  if (!stroke) return
  stroke.push(point(event)); points++; paint()
}
function end(event: PointerEvent) { if (pointer === event.pointerId) pointer = undefined }
function undo() {
  if (busy.value || pointer !== undefined) return
  invalidate(); points -= strokes.pop()?.length ?? 0; strokeCount.value = strokes.length; paint()
}
function clear() {
  invalidate(); pointer = undefined; strokes.length = 0; points = 0; strokeCount.value = 0; paint()
  preview.value?.dispose(); preview.value = undefined
}
function changeMode(value: 'draw' | 'import') { if (!busy.value) { clear(); mode.value = value } }
async function select(file: File) {
  if (busy.value || disposed) return
  clear()
  const current = generation, abort = new AbortController()
  controller = abort; busy.value = true
  try {
    const opened = await loadCropPreview(file, abort.signal, { maxBytes: MAX_LOCAL_BYTES, maxPixels: MAX_LOCAL_PIXELS })
    if (current !== generation || disposed) opened.dispose()
    else preview.value = opened
  } catch { if (current === generation) error.value = 'Choose a valid still JPEG or PNG up to 4 MiB and 4 megapixels.' }
  finally { busy.value = false }
}
function checkedImage(url: string, signal: AbortSignal) {
  const image = new Image()
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const finish = (ok: boolean) => {
      clearTimeout(timer); signal.removeEventListener('abort', abort)
      image.onload = image.onerror = null
      if (ok) resolve(image)
      else { image.removeAttribute('src'); reject(Error('Signature image unavailable.')) }
    }
    const abort = () => finish(false)
    const timer = setTimeout(abort, 10_000)
    if (signal.aborted) { abort(); return }
    signal.addEventListener('abort', abort, { once: true })
    image.onload = () => finish(true); image.onerror = abort; image.src = url
  })
}
async function generate() {
  if (busy.value || disposed || pointer !== undefined || (mode.value === 'draw' ? !strokeCount.value : !preview.value)) return
  invalidate()
  const current = generation, abort = new AbortController()
  controller = abort
  let input: HTMLCanvasElement | undefined, output: HTMLCanvasElement | undefined, image: HTMLImageElement | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  busy.value = true
  try {
    const size = signatureSize(width.value, height.value)
    const threshold = Number(cutoff.value)
    if (!/^\d{3}$/.test(cutoff.value) || threshold < 128 || threshold > 255) throw Error('Choose a background cutoff from 128 to 255.')
    const mime = format.value === 'jpeg' ? 'image/jpeg' : 'image/png'
    const limit = mime === 'image/jpeg' && target.value !== '' ? targetJpegBytes(target.value) : undefined
    const white = mime === 'image/jpeg' || background.value === 'white'
    const cancelled = () => current !== generation || abort.signal.aborted || disposed
    input = document.createElement('canvas')
    if (mode.value === 'draw') {
      if (!pad.value) throw Error('Drawing unavailable.')
      input.width = SIGNATURE_PAD_WIDTH; input.height = SIGNATURE_PAD_HEIGHT
      input.getContext('2d')!.drawImage(pad.value, 0, 0)
    } else {
      const source = preview.value!
      image = await checkedImage(source.url, abort.signal)
      if (cancelled() || image.naturalWidth !== source.width || image.naturalHeight !== source.height) throw Error('Source changed.')
      input.width = source.width; input.height = source.height
      input.getContext('2d')!.drawImage(image, 0, 0)
    }
    const ctx = input.getContext('2d')!
    const raster = ctx.getImageData(0, 0, input.width, input.height)
    const bounds = cleanSignaturePixels(raster.data, input.width, input.height, threshold)
    // Materialize destination pixels before releasing source surfaces. WebKit
    // can defer Canvas draws; do not depend on the lifetime of a cleared input.
    image?.removeAttribute('src'); image = undefined
    input.width = input.height = 0; input = undefined
    output = document.createElement('canvas'); output.width = size.width; output.height = size.height
    const dest = output.getContext('2d')!
    const rendered = dest.createImageData(size.width, size.height)
    rasterizeSignature(raster.data, raster.width, raster.height, bounds, rendered.data, size.width, size.height, white)
    dest.putImageData(rendered, 0, 0)
    const canvas = output
    const encode = (quality: number) => new Promise<Blob | null>((resolve, reject) => {
      if (cancelled()) { reject(Error('Cancelled.')); return }
      try { canvas.toBlob(resolve, mime, quality / 100) } catch (cause) { reject(cause) }
    })
    // Keep the single operation slot until the outstanding native callback settles,
    // even on timeout/cancel; no unbounded parallel encoding on a slow browser.
    timer = setTimeout(() => { abort.abort(); if (current === generation) error.value = 'Encoding timed out. Remove or reload if the browser does not return.' }, 20_000)
    const blob = limit === undefined ? await encode(85) : (await findTargetJpeg(limit, encode, cancelled)).blob
    if (cancelled()) return
    if (!(blob instanceof Blob) || blob.type !== mime || !blob.size || blob.size > 20 * 1024 * 1024
      || (mime === 'image/jpeg' && !validCompressedJpeg(blob)) || (limit !== undefined && blob.size > limit)) throw Error('Invalid encoded signature.')
    result.value = URL.createObjectURL(blob); bytes.value = blob.size
  } catch (cause) { if (current === generation && !abort.signal.aborted) error.value = cause instanceof Error ? cause.message : 'Cannot create signature.' }
  finally {
    if (timer) clearTimeout(timer)
    image?.removeAttribute('src')
    if (input) input.width = input.height = 0
    if (output) output.width = output.height = 0
    busy.value = false
  }
}
onBeforeUnmount(() => { disposed = true; clear(); if (pad.value) pad.value.width = pad.value.height = 0 })
</script>

<template>
  <main class="page-shell">
    <section class="render-card local-editor-workspace-card" aria-labelledby="signature-title">
      <p class="eyebrow">IMGENGINE · LOCAL TOOL</p>
      <h1 id="signature-title">Signature Maker</h1>
      <p class="intro">{{ guide }}</p>
      <p class="help">Use only a signature you are authorized to use. This creates a visual image, not a certified electronic signature. No upload or account.</p>
      <div class="editor-workspace">
        <section class="editor-controls" aria-labelledby="signature-settings">
          <h2 id="signature-settings">Signature settings</h2>
          <form class="render-form" @submit.prevent="generate">
            <fieldset class="layout-fields" :disabled="busy">
              <legend>Source and output</legend>
              <label class="layout-note"><span id="signature-source-label">Source mode</span><select aria-labelledby="signature-source-label" :value="mode" @change="changeMode(($event.target as HTMLSelectElement).value === 'import' ? 'import' : 'draw')"><option value="draw">Draw</option><option value="import">Import image</option></select></label>
              <label>Width (pixels)<input v-model="width" inputmode="numeric"></label>
              <label>Height (pixels)<input v-model="height" inputmode="numeric"></label>
              <FreeAdjustment label="Adjust background removal" :value="cutoff" :min="128" :max="255" @adjust="cutoff = $event" />
              <label>Background cutoff<input v-model="cutoff" inputmode="numeric"></label>
              <label><span id="signature-format-label">Format</span><select aria-labelledby="signature-format-label" v-model="format"><option value="png">PNG</option><option value="jpeg">JPEG</option></select></label>
              <label v-if="format === 'png'"><span id="signature-background-label">Background</span><select aria-labelledby="signature-background-label" v-model="background"><option value="transparent">Transparent</option><option value="white">White</option></select></label>
              <label v-if="format === 'jpeg'">Maximum size (KB, optional)<input v-model="target" inputmode="numeric"></label>
              <p class="help layout-note">Up to 2048 pixels per side and 1 megapixel. Near-white pixels are removed; ink becomes black. Cutoff 128–255. JPEG uses white, optional 1–4096 decimal KB.</p>
            </fieldset>
            <FreeLocalFilePicker :image="preview" v-if="mode === 'import'" input-id="signature-file" :disabled="busy" @select="select" @reject="error = $event" />
            <div class="selection-actions">
              <button class="primary" type="submit" :disabled="busy || (mode === 'draw' ? !strokeCount : !preview)">Create signature locally</button>
              <button v-if="busy" class="secondary" type="button" @click="invalidate">Cancel</button>
              <button class="secondary" type="button" @click="clear">Clear signature</button>
              <button v-if="mode === 'draw'" class="secondary" type="button" :disabled="busy || !strokeCount" @click="undo">Undo stroke</button>
            </div>
          </form>
          <FreeEditorFeedback :message="message" :error="error" />
        </section>
        <section class="editor-previews" aria-labelledby="signature-preview">
          <h2 id="signature-preview">Signature previews</h2>
          <div v-show="mode === 'draw'" class="result">
            <h3>Drawing pad</h3>
            <p class="help">Draw with a mouse, pen or touch. For keyboard-only use, select Import image. Up to 128 strokes and 8192 points.</p>
            <canvas ref="pad" :width="SIGNATURE_PAD_WIDTH" :height="SIGNATURE_PAD_HEIGHT" class="signature-pad" role="img" aria-label="Signature drawing pad" @pointerdown.prevent="start" @pointermove.prevent="move" @pointerup="end" @pointercancel="end" @lostpointercapture="end">Use Import image if drawing is unavailable.</canvas>
          </div>
          <div v-if="preview" class="result"><h3>Source image</h3><img :src="preview.url" alt="Local source image"></div>
          <section v-if="result" class="result" aria-label="Generated signature">
            <h3>Generated signature</h3><p class="help">{{ bytes }} bytes.</p>
            <img :src="result" alt="Generated signature image" class="signature-output">
            <a class="primary" :href="result" :download="format === 'png' ? 'imgengine-signature.png' : 'imgengine-signature.jpg'">Download signature</a>
          </section>
        </section>
      </div>
      <FreeToolLinks current-path="/signature-maker" />
    </section>
  </main>
</template>

<style scoped>
.signature-pad { display: block; width: 100%; height: auto; background: #fff; touch-action: none; cursor: crosshair; }
.signature-output { background: #fff; }
</style>
