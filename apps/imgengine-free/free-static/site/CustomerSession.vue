<script setup lang="ts">
import { nextTick, ref } from 'vue'

const emit = defineEmits<{ finish: [] }>()
const prompt = ref<HTMLDialogElement>()
const trigger = ref<HTMLButtonElement>()
const notice = ref('')

function ask() {
  notice.value = ''
  prompt.value?.showModal()
}
async function finish() {
  prompt.value?.close()
  emit('finish')
  await nextTick()
  notice.value = 'Tool reset. Check Downloads and close other customer tabs.'
  trigger.value?.focus()
}
</script>

<template>
  <aside aria-label="Shared computer" class="session">
    <span aria-live="polite">{{ notice }}</span>
    <button ref="trigger" type="button" class="secondary" @click="ask">Finish customer</button>
    <dialog ref="prompt" aria-labelledby="finish-title" aria-describedby="finish-explanation">
      <h2 id="finish-title">Finish this customer?</h2>
      <p id="finish-explanation">Save the result first. Resetting this tool clears its current work and settings. Downloaded files, original images and other tabs stay on the device.</p>
      <div class="selection-actions">
        <button type="button" class="secondary" autofocus @click="prompt?.close()">Keep editing</button>
        <button type="button" class="primary" @click="finish">Reset this tool</button>
      </div>
    </dialog>
  </aside>
</template>

<style scoped>
.session { max-width: 68rem; margin: auto; display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: .5rem; padding: .6rem 1rem 0; }
.session > span { color: var(--img-color-muted); font-size: .9rem; }
.session > button { padding: .5rem .85rem; font-size: .9rem; }
dialog { width: min(26rem, calc(100% - 4rem)); background: var(--img-color-surface); color: var(--img-color-text); border: 1px solid #617da7; border-radius: 1rem; padding: 1.25rem; }
dialog::backdrop { background: rgb(0 0 0 / .72); }
dialog h2 { font-size: 1.4rem; }
dialog p { line-height: 1.5; }
</style>
