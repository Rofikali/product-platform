<script setup lang="ts">
import { computed, ref } from 'vue'
import { tools } from './free-static/config/tools'
import CustomerSession from './free-static/site/CustomerSession.vue'
import './assets/css/tokens.css'
import FreeSiteFooter from './free-static/site/FreeSiteFooter.vue'
import FreeSiteHeader from './free-static/site/FreeSiteHeader.vue'
const showFreeNotices = useRuntimeConfig().public.imgengineFreeStatic === true
if (showFreeNotices) {
  useHead({ htmlAttrs: { lang: 'en' } })
  useSeoMeta({ ogSiteName: 'IMGENGINE Free', ogType: 'website' })
}
const route = useRoute()
const isTool = computed(() => tools.some(tool => tool.path === route.path.replace(/\/$/, '')))
const session = ref(0)
</script>

<template>
  <div class="pp-ui" data-theme="dark">
    <FreeSiteHeader v-if="showFreeNotices" :key="$route.path" />
    <div v-if="showFreeNotices" id="free-content" tabindex="-1">
      <CustomerSession v-if="isTool" :key="$route.path" @finish="session++" />
      <!-- Remounting invokes each editor's own worker and object URL cleanup. -->
      <NuxtPage :key="session" />
    </div>
    <NuxtPage v-else />
    <FreeSiteFooter v-if="showFreeNotices" />
  </div>
</template>

<style>
@import "../../packages/design-system/tokens.css";
:root { color: var(--img-color-text); background: var(--img-color-background); font-family: var(--img-font-body); }
body { margin: 0; }
button, input, a { font: inherit; }
button, a { border-radius: .65rem; font-weight: 700; }
button { cursor: pointer; }
button:focus-visible, a:focus-visible, .drop-zone:focus-visible { outline: 3px solid var(--pp-focus, var(--img-color-link-focus)); outline-offset: 3px; }
.page-shell { box-sizing: border-box; width: 100%; min-width: 0; min-height: 100vh; display: grid; place-items: center; padding: clamp(1rem, 4vw, 3rem); }
.render-card { box-sizing: border-box; width: min(calc(100vw - 2rem), 46rem); min-width: 0; padding: clamp(1.5rem, 5vw, 3.5rem); border: 1px solid #2f4568; border-radius: 1.25rem; background: var(--img-color-surface); box-shadow: 0 2rem 6rem #0008; }
.eyebrow { margin: 0 0 .6rem; color: var(--img-color-accent); font-size: .75rem; font-weight: 800; letter-spacing: .14em; }
h1, h2 { margin: 0; line-height: 1.1; } h1 { font-size: clamp(2rem, 6vw, 3.8rem); } h2 { font-size: clamp(1.6rem, 4vw, 2.4rem); }
.intro, .help, .drop-zone span { color: var(--img-color-muted); line-height: 1.55; }.intro { max-width: 40rem; margin: 1rem 0 0; }
.mode-switch { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: 1.5rem; }
.local-tools { display: flex; flex-wrap: wrap; gap: .5rem 1rem; margin: 1.5rem 0 0; }.local-tools a { color: var(--img-color-link-focus); }
.mode-tab { min-height: 2.5rem; padding: .5rem .9rem; border: 1px solid #617da7; background: transparent; color: #edf4ff; }
.mode-tab[aria-pressed="true"] { border-color: #8bb8ff; background: #18345a; }
.render-form { display: grid; gap: 1rem; margin-top: 2rem; }
#free-content .render-form { grid-template-columns: minmax(0, 1fr); }
#free-content input[type=file] { min-width: 0; }
.layout-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem; margin: 0; padding: 1rem; border: 1px solid #2f4568; border-radius: .85rem; }
.layout-fields legend { padding: 0 .35rem; font-weight: 700; }.layout-fields label { display: grid; gap: .35rem; color: var(--img-color-muted); font-size: .9rem; }.layout-fields input, .layout-fields select { min-width: 0; padding: .55rem; border: 1px solid #617da7; border-radius: .45rem; background: #07101d; color: var(--img-color-text); }.layout-note { grid-column: 1 / -1; margin: 0; }
.drop-zone { display: grid; gap: .5rem; min-height: 10rem; place-content: center; box-sizing: border-box; padding: 1.5rem; border: 1px dashed #6987b8; border-radius: .85rem; text-align: center; cursor: pointer; background: #0a1526; }
.drop-zone--active, .drop-zone--selected { border-color: #99c0ff; background: #102442; }.drop-zone strong, .drop-zone span { overflow-wrap: anywhere; }
.visually-hidden { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
.help { margin: 0; font-size: .9rem; }.selection-actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: .5rem; }
.primary, .secondary { display: inline-flex; align-items: center; justify-content: center; min-height: var(--pp-control-min, 2.75rem); padding: .65rem 1rem; border: 1px solid transparent; text-decoration: none; }
.primary { background: #8bb8ff; color: #071323; }.secondary { border-color: #617da7; background: transparent; color: #edf4ff; }.primary:disabled, .secondary:disabled { opacity: .55; cursor: not-allowed; }
.status, .error { margin: 1.25rem 0 0; padding: .9rem 1rem; border-radius: .65rem; }.status { background: #142944; color: #c7dcff; }.error { background: #3b1720; color: #ffd1d7; }
.result { display: grid; gap: 1rem; margin-top: 2rem; }.result img { width: 100%; max-height: 30rem; object-fit: contain; border-radius: .85rem; background: #07101d; }
@media (max-width: 32rem) { .selection-actions, .layout-fields { display: grid; grid-template-columns: 1fr; }.primary, .secondary { width: 100%; } }
.free-notice { line-height: 1.6; }.free-notice a { color: var(--img-color-link-focus); }.free-notice h2 { font-size: 1.3rem; margin-top: 1.5rem; }.free-notice p { overflow-wrap: anywhere; }

/* Opt-in shared local editor workspace; no change to other render cards. */
.local-editor-workspace-card .editor-workspace { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; margin-top: 2rem; align-items: start; }
.local-editor-workspace-card .editor-controls, .local-editor-workspace-card .editor-previews { min-width: 0; }
.local-editor-workspace-card .editor-workspace h2 { font-size: 1.25rem; }
.local-editor-workspace-card .editor-controls .render-form { grid-template-columns: minmax(0, 1fr); margin-top: 1rem; }
.local-editor-workspace-card .editor-controls fieldset { min-width: 0; }
.local-editor-workspace-card .editor-previews { padding: 1rem; border: 1px solid #2f4568; border-radius: .85rem; background: var(--img-color-background); }
.local-editor-workspace-card .editor-previews .result { margin-top: 1.25rem; gap: .75rem; }
.local-editor-workspace-card .editor-previews h3 { margin: 0; font-size: 1rem; }
.local-editor-workspace-card .editor-previews .primary { box-sizing: border-box; }
.local-editor-workspace-card .editor-empty { margin-top: 1rem; }
@media (min-width: 64rem) {
  .local-editor-workspace-card { width: min(100%, 76rem); }
  .local-editor-workspace-card .editor-workspace { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 1.5rem; }
}
</style>
