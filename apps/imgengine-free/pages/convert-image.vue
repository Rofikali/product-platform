<script setup lang="ts">
import FreeEditorFeedback from '~/components/free/FreeEditorFeedback.vue'
import FreeLocalFilePicker from '~/components/free/FreeLocalFilePicker.vue'
import { onMounted, ref } from 'vue'
import { useLocalConvert } from '~/composables/useLocalConvert'
const { source, result, format, busy, error, message, select, changeFormat, convert, cancel, reset, extension } = useLocalConvert()
const input = ref<InstanceType<typeof FreeLocalFilePicker> | null>(null)
const ready = ref(false)
onMounted(() => { ready.value = true })
const pickerError = ref('')
function choose(file: File) { pickerError.value = ''; void select(file) }
function remove() { pickerError.value = ''; reset(); input.value?.focus() }
const guide = 'Choose a JPEG or PNG, select the output format, then download the converted image. PNG preserves transparency and JPEG uses a white background.'
useSeoMeta({ title: 'Convert an image locally — IMGENGINE', description: guide })
</script>
<template>
  <main class="page-shell"><section class="render-card local-convert local-editor-workspace-card" aria-labelledby="convert-title">
    <p class="eyebrow">IMGENGINE · LOCAL TOOL</p><h1 id="convert-title">Convert an image</h1>
    <p class="intro">{{ guide }}</p>
    <p class="help">No upload or account required.</p>
    <p class="help">Up to 4 MiB, 4 megapixels and 8192 pixels per side. Output keeps stored pixel dimensions, removes metadata, and can vary slightly by browser. JPEG composites transparency onto white; PNG preserves transparency.</p>
    <div class="editor-workspace">
      <section class="editor-controls" aria-labelledby="convert-settings-title">
        <h2 id="convert-settings-title">Image settings</h2>
        <form class="render-form" @submit.prevent="convert"><FreeLocalFilePicker :image="source" ref="input" input-id="convert-file" :disabled="!ready" @select="choose" @reject="pickerError = $event" />
          <fieldset v-if="source" class="layout-fields" :disabled="busy"><legend>Output format</legend><label>Format <select aria-label="Format" :value="format" aria-describedby="convert-help" @change="changeFormat(($event.target as HTMLSelectElement).value)"><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option></select></label><p id="convert-help" class="help layout-note">Conversion re-encodes the image locally; EXIF and other source metadata are not preserved.</p></fieldset>
          <div class="selection-actions"><button v-if="source" type="submit" class="primary" :disabled="busy">Convert locally</button><button v-if="busy" type="button" class="secondary" @click="cancel">Cancel</button><button v-if="source || busy || error || pickerError" type="button" class="secondary" @click="remove">Remove image</button></div>
        </form>
        <FreeEditorFeedback :message="message" :error="pickerError || error" />
      </section>
      <section class="editor-previews" aria-labelledby="convert-previews-title">
        <h2 id="convert-previews-title">Image previews</h2>
        <p v-if="!source" class="help editor-empty">Choose a local image to see its preview here.</p>
        <div v-if="source" class="result"><h3>Source image</h3><p class="help">Source: {{ source.width }} × {{ source.height }} pixels.</p><img :src="source.url" alt="Local source image"></div>
        <section v-if="result" class="result" aria-label="Converted image"><h3>Converted output</h3><img :src="result" :alt="`Converted ${format === 'image/jpeg' ? 'JPEG' : 'PNG'} preview`"><a class="primary" :href="result" :download="`imgengine-converted.${extension()}`">Download {{ format === 'image/jpeg' ? 'JPEG' : 'PNG' }}</a></section>
      </section>
    </div>
    <FreeToolLinks current-path="/convert-image" />
  </section></main>
</template>
<style scoped>.local-convert > .help { margin-top: 1rem; }  input:focus-visible { outline: 3px solid #b7d0ff; outline-offset: 3px; }</style>
