<script setup lang="ts">
import { ref } from 'vue';
import { PpButton, PpCard, PpTextField, PpFilePicker, PpDialog, PpNotice } from '../../packages/ui/index';
const title = ref('');
const open = ref(false);
const busy = ref(false);
const names = ref<string[]>([]);
const submitted = ref(0);
function selected(files: File[]) { names.value = files.map(f => f.name); }
</script>
<template>
  <main class="pp-ui" data-theme="light">
    <div class="pp-container pp-stack">
      <h1>Shared UI preview</h1>
      <PpCard>
        <h2>Document tools</h2>
        <form class="pp-stack" @submit.prevent="submitted++">
          <PpTextField v-model="title" label="Document title" help="Use a short title" :error="title ? '' : 'Title is required'" required />
          <PpFilePicker label="Choose images" accept="image/png" multiple help="Local files only" @select="selected" />
          <PpNotice>{{ names.join(', ') || 'No files selected' }}</PpNotice>
          <PpButton id="open" @click="open = true">Open options</PpButton>
          <PpButton type="submit">Save</PpButton>
          <PpButton :busy="busy" @click="busy = true">Process</PpButton>
          <PpNotice kind="error" v-if="!title">Check the document title.</PpNotice>
          <output id="submitted">{{ submitted }}</output>
          <output id="title-value">{{ title }}</output>
        </form>
      </PpCard>
      <PpDialog v-model="open" title="Options"><p>Choose your settings.</p></PpDialog>
    </div>
  </main>
</template>
