<script setup lang="ts">
import { ref, useId, onMounted, onBeforeUnmount, watch } from 'vue';
defineProps<{ title: string }>();
const open = defineModel<boolean>({ required: true });
const element = ref<HTMLDialogElement>();
const titleId = useId();
let mounted = false;
function sync() {
  const dialog = element.value;
  if (!mounted || !dialog) return;
  if (open.value && !dialog.open) dialog.showModal();
  else if (!open.value && dialog.open) dialog.close();
}
function closed() {
  if (element.value && !element.value.open) open.value = false;
}
function cancel(event: Event) {
  event.preventDefault();
  open.value = false;
}
onMounted(() => { mounted = true; sync(); });
watch(open, sync, { flush: 'post' });
onBeforeUnmount(() => { mounted = false; if (element.value?.open) element.value.close(); });
</script>
<template>
  <dialog ref="element" class="pp-dialog" :aria-labelledby="titleId" @close="closed" @cancel="cancel">
    <div class="pp-stack">
      <h2 :id="titleId">{{ title }}</h2>
      <slot />
      <button type="button" class="pp-button" autofocus @click="open = false">Close</button>
    </div>
  </dialog>
</template>
