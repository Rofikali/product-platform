<script setup lang="ts">
import FreeEditorFeedback from '~/components/free/FreeEditorFeedback.vue'
import FreeLocalFilePicker from '~/components/free/FreeLocalFilePicker.vue'
import { computed, ref } from 'vue'
import { useLocalResize } from '~/composables/useLocalResize'
import { RIGHT_ANGLE_ROTATIONS, rotatedSize, type RightAngleRotation } from '~/utils/local-rotate'

const rotation = ref<RightAngleRotation>(90), input = ref<InstanceType<typeof FreeLocalFilePicker> | null>(null)
const { source, result, busy, error, message, select, resize, cancel, reset, invalidate } = useLocalResize(undefined, () => rotation.value, 'rotate')
const output = computed(() => source.value ? rotatedSize(source.value, rotation.value) : null)
const pickerError = ref('')
function choose(file: File) { pickerError.value = ''; void select(file) }
function chooseRotation(value: RightAngleRotation) { rotation.value = value; invalidate() }
function remove() { pickerError.value = ''; reset(); input.value?.focus() }
const guide = 'Choose a JPEG or PNG, select a clockwise rotation, then download the rotated image as a PNG.'
useSeoMeta({ title: 'Rotate an image locally — IMGENGINE', description: guide })
</script>

<template>
  <main class="page-shell"><section class="render-card local-rotate local-editor-workspace-card" aria-labelledby="rotate-title">
    <p class="eyebrow">IMGENGINE · LOCAL TOOL</p><h1 id="rotate-title">Rotate an image</h1>
    <p class="intro">{{ guide }}</p>
    <p class="help">No upload or account required.</p>
    <p class="help">Up to 4 MiB, 4 megapixels and 8192 pixels per side. Stored pixels are used without EXIF auto-rotation; original metadata is not preserved. Export is re-encoded as PNG and colors may vary by browser.</p>
    <div class="editor-workspace">
      <section class="editor-controls" aria-labelledby="rotate-settings-title">
        <h2 id="rotate-settings-title">Image settings</h2>
        <form class="render-form" @submit.prevent="resize">
          <FreeLocalFilePicker :image="source" ref="input" input-id="rotate-file" @select="choose" @reject="pickerError = $event" />
          <fieldset v-if="source" class="layout-fields" :disabled="busy"><legend>Right-angle rotation</legend>
            <div class="rotation-options" role="group" aria-label="Rotation angle">
              <button v-for="angle in RIGHT_ANGLE_ROTATIONS" :key="angle" type="button" class="secondary" :aria-pressed="rotation === angle" @click="chooseRotation(angle)">{{ angle === 0 ? 'Keep orientation' : `Rotate ${angle}° clockwise` }}</button>
            </div>
            <p class="help layout-note">Source: {{ source.width }} × {{ source.height }} pixels. Output: {{ output!.width }} × {{ output!.height }} pixels. Outputs over 4096 pixels per side or 4 megapixels are rejected.</p>
          </fieldset>
          <div class="selection-actions"><button v-if="source" type="submit" class="primary" :disabled="busy">Rotate locally</button><button v-if="busy" type="button" class="secondary" @click="cancel">Cancel</button><button v-if="source || busy || error || pickerError" type="button" class="secondary" @click="remove">Remove image</button></div>
        </form>
        <FreeEditorFeedback :message="message" :error="pickerError || error" />
      </section>
      <section class="editor-previews" aria-labelledby="rotate-previews-title">
        <h2 id="rotate-previews-title">Image previews</h2>
        <p v-if="!source" class="help editor-empty">Choose a local image to see its preview here.</p>
        <div v-if="source" class="result"><h3>Source image</h3><img :src="source.url" alt="Local source image"></div>
        <section v-if="result" class="result" aria-label="Rotated image"><h3>Rotated output</h3><img :src="result" alt="Rotated PNG preview"><a class="primary" :href="result" download="imgengine-rotated.png">Download PNG</a></section>
      </section>
    </div>
    <FreeToolLinks current-path="/rotate-image" />
  </section></main>
</template>

<style scoped>
.local-rotate > .help { margin-top: 1rem; }
.rotation-options { display: flex; flex-wrap: wrap; gap: .5rem; grid-column: 1 / -1; min-width: 0; } .rotation-options [aria-pressed=true] { outline: 3px solid #b7d0ff; outline-offset: 2px; }
button:focus-visible, input:focus-visible { outline: 3px solid #b7d0ff; outline-offset: 3px; }
</style>
