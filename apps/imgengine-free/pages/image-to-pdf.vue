<script setup lang="ts">
import { computed,onBeforeUnmount,onMounted,ref,shallowRef,watch } from 'vue'
import FreeEditorFeedback from '~/components/free/FreeEditorFeedback.vue'
import { parseImagePdf,validatePdfInputs,pdfPage } from '~/utils/local-image-pdf'
import { createImagePdfWorker } from '~/utils/local-image-pdf-worker'

const guide='Choose and order JPEG or PNG images, set the paper and margins, then download a PDF created entirely on your device.'
useSeoMeta({title:'Image to PDF locally — IMGENGINE',description:guide})
const files=shallowRef<{id:number,file:File}[]>([]), input=ref<HTMLInputElement>()
const paper=ref('a4'),orientation=ref('portrait'),margin=ref('24')
const result=shallowRef<{url:string,bytes:number,pages:number}>(),busy=ref(false),error=ref('')
const owner=createImagePdfWorker()
let generation=0,nextId=0,disposed=false
const settings=computed(()=>{
  try{const spec=parseImagePdf(paper.value,orientation.value,margin.value);return {spec,size:pdfPage(spec),error:''}}
  catch(cause){return {spec:undefined,size:undefined,error:cause instanceof Error?cause.message:'Invalid settings.'}}
})
const message=computed(()=>busy.value?'Creating PDF locally…':result.value?'PDF ready to download.':files.value.length?'Review the page order and settings.':'Choose images to start.')
function invalidate(){
  generation++;owner.cancel();busy.value=false
  if(result.value)URL.revokeObjectURL(result.value.url)
  result.value=undefined;error.value=''
}
watch([paper,orientation,margin],invalidate,{flush:'sync'})
function choose(control:HTMLInputElement){
  const selected=Array.from(control.files??[]);control.value=''
  if(!selected.length||busy.value||disposed)return
  const combined=[...files.value.map(item=>item.file),...selected]
  try{
    validatePdfInputs(combined)
    invalidate();files.value=[...files.value,...selected.map(file=>({id:++nextId,file}))]
  }catch(cause){error.value=cause instanceof Error?cause.message:'Invalid image selection.'}
}
function move(index:number,step:number){
  if(busy.value||index+step<0||index+step>=files.value.length)return
  invalidate()
  const copy=[...files.value],a=copy[index]!,b=copy[index+step]!
  copy[index]=b;copy[index+step]=a;files.value=copy
}
onMounted(() => {
  if (input.value?.files?.length) choose(input.value)
})
function remove(index:number){if(busy.value)return;invalidate();files.value=files.value.filter((_,i)=>i!==index)}
function clear(){invalidate();files.value=[];input.value?.focus()}
async function generate(){
  if(busy.value||!files.value.length||!settings.value.spec||disposed)return
  invalidate();const current=generation;busy.value=true
  try{
    const output=await owner.render(files.value.map(item=>item.file),settings.value.spec)
    if(current!==generation||disposed)return
    result.value={url:URL.createObjectURL(output.blob),bytes:output.blob.size,pages:output.pages}
  }catch(cause){if(current===generation)error.value=cause instanceof Error?cause.message:'PDF generation failed.'}
  finally{if(current===generation)busy.value=false}
}
onBeforeUnmount(()=>{disposed=true;invalidate();files.value=[]})
</script>
<template>
  <main class="page-shell"><section class="render-card local-editor-workspace-card" aria-labelledby="image-pdf-title">
    <p class="eyebrow">IMGENGINE · LOCAL TOOL</p><h1 id="image-pdf-title">Image to PDF</h1><p class="intro">{{ guide }}</p>
    <p class="help">One image per page. Images keep their stored-raster orientation and aspect ratio, are re-encoded as JPEG at quality 85, with white behind transparency. This may reduce image quality; original metadata is not copied. No upload or account.</p>
    <div class="editor-workspace">
      <section class="editor-controls" aria-labelledby="pdf-settings"><h2 id="pdf-settings">PDF settings</h2>
        <form class="render-form" @submit.prevent="generate">
          <label>Choose JPEG or PNG images<input ref="input" type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" multiple :disabled="busy" @change="choose($event.target as HTMLInputElement)"></label>
          <p class="help">1–8 images; each up to 4 MiB and 4 megapixels, combined up to 16 MiB and 16 megapixels. Only still images; no input PDFs.</p>
          <fieldset class="layout-fields" :disabled="busy"><legend>Paper and layout</legend>
            <label><span id="pdf-paper-label">Paper</span><select v-model="paper" aria-labelledby="pdf-paper-label"><option value="a4">A4</option><option value="letter">US Letter</option></select></label>
            <label><span id="pdf-orientation-label">Orientation</span><select v-model="orientation" aria-labelledby="pdf-orientation-label"><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label>
            <label>Margin (points)<input v-model="margin" inputmode="numeric"></label>
            <p class="help layout-note">0–72 points (72 points = 1 inch). {{ settings.size ? settings.size.width+' × '+settings.size.height+' points.' : '' }}</p>
          </fieldset>
          <p v-if="settings.error" class="error" role="alert">{{settings.error}}</p>
          <div class="selection-actions">
            <button class="primary" type="submit" :disabled="busy||!files.length||!settings.spec">Create PDF locally</button>
            <button v-if="busy" class="secondary" type="button" @click="invalidate">Cancel</button>
            <button v-if="files.length||error" class="secondary" type="button" @click="clear">Clear images</button>
          </div>
        </form><FreeEditorFeedback :message="message" :error="error"/>
      </section>
      <section class="editor-previews" aria-labelledby="pdf-pages"><h2 id="pdf-pages">Page order and output</h2>
        <p v-if="!files.length" class="help">Choose images to arrange your PDF pages.</p>
        <ol v-else class="pdf-order" aria-label="PDF page order">
          <li v-for="(item,index) in files" :key="item.id">
            <p class="pdf-file">{{index+1}}. {{item.file.name}} · {{item.file.size}} bytes</p>
            <div class="selection-actions">
              <button class="secondary" type="button" :aria-label="'Move page '+(index+1)+' up'" :disabled="busy||index===0" @click="move(index,-1)">Up</button>
              <button class="secondary" type="button" :aria-label="'Move page '+(index+1)+' down'" :disabled="busy||index===files.length-1" @click="move(index,1)">Down</button>
              <button class="secondary" type="button" :aria-label="'Remove page '+(index+1)" :disabled="busy" @click="remove(index)">Remove</button>
            </div>
          </li>
        </ol>
        <section v-if="result" class="result" aria-label="Generated PDF"><h3>Generated PDF</h3><p class="help">{{result.pages}} pages · {{result.bytes}} bytes.</p><a class="primary" :href="result.url" download="imgengine-images.pdf">Download PDF</a><p class="help">Open the downloaded PDF in your own viewer to check page content and print layout.</p></section>
      </section>
    </div><FreeToolLinks current-path="/image-to-pdf"/>
  </section></main>
</template>
<style scoped>
.editor-controls .render-form > label { display: grid; min-width: 0; gap: .35rem; overflow-wrap: anywhere; }
.editor-controls input[type=file] { box-sizing: border-box; width: 100%; max-width: 100%; min-width: 0; }
.editor-controls .layout-fields { box-sizing: border-box; min-width: 0; }
.editor-controls .layout-fields label { min-width: 0; }
.selection-actions > button { box-sizing: border-box; max-width: 100%; white-space: normal; overflow-wrap: anywhere; }
.pdf-order{padding:0;list-style:none;display:grid;gap:.7rem}.pdf-order li{border:1px solid var(--img-color-border,#354d6e);padding:.7rem}.pdf-file{overflow-wrap:anywhere}
</style>
