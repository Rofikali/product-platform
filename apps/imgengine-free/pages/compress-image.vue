<script setup lang="ts">
import FreeAdjustment from '~/components/free/FreeAdjustment.vue'
import FreeEditorFeedback from '~/components/free/FreeEditorFeedback.vue'
import FreeLocalFilePicker from '~/components/free/FreeLocalFilePicker.vue'
import { ref } from 'vue'
import { useLocalCompress } from '~/composables/useLocalCompress'

const { source, result, quality, mode, target, resultBytes, resultQuality, busy, error, message, select, changeQuality, changeMode, changeTarget, compress, cancel, reset } = useLocalCompress()
const input = ref<InstanceType<typeof FreeLocalFilePicker> | null>(null)
const pickerError = ref('')
function choose(file: File) { pickerError.value = ''; void select(file) }
function remove() { pickerError.value = ''; reset(); input.value?.focus() }
const guide = 'Choose a JPEG or PNG, choose JPEG quality or a maximum file size, then download the compressed JPEG. Your browser processes the image on your device.'
useSeoMeta({ title: 'Compress an image locally — IMGENGINE', description: guide })
</script>

<template>
  <main class="page-shell"><section class="render-card local-compress local-editor-workspace-card" aria-labelledby="compress-title">
    <p class="eyebrow">IMGENGINE · LOCAL TOOL</p><h1 id="compress-title">Compress an image</h1>
    <p class="intro">{{ guide }}</p>
    <p class="help">No upload or account required.</p>
    <p class="help">Up to 4 MiB, 4 megapixels and 8192 pixels per side. Output is JPEG, so PNG transparency is composited onto white; EXIF and other metadata are removed. JPEG quality controls file size and visible detail.</p>
    <div class="editor-workspace">
      <section class="editor-controls" aria-labelledby="compress-settings-title">
        <h2 id="compress-settings-title">Image settings</h2>
        <form class="render-form" @submit.prevent="compress">
          <FreeLocalFilePicker :image="source" ref="input" input-id="compress-file" @select="choose" @reject="pickerError = $event" />
          <fieldset v-if="source" class="layout-fields" :disabled="busy"><legend>JPEG compression</legend>
            <label class="layout-note">Compression mode <select :value="mode" @change="changeMode(($event.target as HTMLSelectElement).value === 'target' ? 'target' : 'quality')"><option value="quality">JPEG quality</option><option value="target">Target file size</option></select></label>
            <label v-if="mode === 'quality'">Quality <input :value="quality" inputmode="numeric" aria-describedby="quality-help" @input="changeQuality(($event.target as HTMLInputElement).value)"></label>
            <FreeAdjustment v-if="mode === 'quality'" label="Adjust JPEG detail" :value="quality" :min="40" :max="95" @adjust="changeQuality" />
            <p v-if="mode === 'quality'" id="quality-help" class="help layout-note">40–95. Lower quality usually makes a smaller file; 80 is the default.</p>
            <template v-if="mode === 'target'">
              <label>Target size (KB) <input :value="target" inputmode="numeric" aria-describedby="target-help" @input="changeTarget(($event.target as HTMLInputElement).value)"></label>
              <div class="selection-actions layout-note" role="group" aria-label="Quick file size targets"><button v-for="kb in [20, 50, 100, 200]" :key="kb" class="secondary" type="button" @click="changeTarget(String(kb))">{{ kb }} KB</button></div>
              <p id="target-help" class="help layout-note">1–4096 KB (1 KB = 1000 bytes). Keeps pixel dimensions, tries JPEG qualities 95 to 40 in finite steps, and refuses a result above the target. Resize first if needed.</p>
            </template>
          </fieldset>
          <div class="selection-actions"><button v-if="source" type="submit" class="primary" :disabled="busy">Compress locally</button><button v-if="busy" type="button" class="secondary" @click="cancel">Cancel</button><button v-if="source || busy || error || pickerError" type="button" class="secondary" @click="remove">Remove image</button></div>
        </form>
        <FreeEditorFeedback :message="message" :error="pickerError || error" />
      </section>
      <section class="editor-previews" aria-labelledby="compress-previews-title">
        <h2 id="compress-previews-title">Image previews</h2>
        <p v-if="!source" class="help editor-empty">Choose a local image to see its preview here.</p>
        <div v-if="source" class="result"><h3>Source image</h3><p class="help">Source: {{ source.width }} × {{ source.height }} pixels.</p><img :src="source.url" alt="Local source image"></div>
        <section v-if="result" class="result" aria-label="Compressed image"><h3>Compressed output</h3><p class="help">{{ resultBytes }} bytes · JPEG quality {{ resultQuality }}</p><img :src="result" alt="Compressed JPEG preview"><a class="primary" :href="result" download="imgengine-compressed.jpg">Download JPEG</a></section>
      </section>
    </div>
    <FreeToolLinks current-path="/compress-image" />
  </section></main>
</template>

<style scoped>
.local-compress > .help { margin-top: 1rem; }
input:focus-visible { outline: 3px solid #b7d0ff; outline-offset: 3px; }
</style>
