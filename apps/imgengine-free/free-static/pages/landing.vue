<script setup lang="ts">
import { tools } from '../config/tools'

useSeoMeta({
  title: 'Private image tools — IMGENGINE Free',
  description: 'Resize, crop, compress, rotate, convert, arrange photo sheets, prepare signature images, size application photos and create PDFs from images directly on your device. No image upload or account.',
})
</script>

<template>
  <main class="home">
    <p class="home-kicker">IMGENGINE Free</p>
    <h1>Free image tools that run in your browser.</h1>
    <p class="summary">Choose a tool to edit a JPEG or PNG on your device. Your images stay in your browser until you download the result.</p>
    <h2 class="tools-heading">Choose an image tool</h2>
    <nav aria-label="Free image tools" class="tool-grid">
      <NuxtLink v-for="tool in tools" :key="tool.path" :to="tool.path" class="tool-card">
        <svg class="tool-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path :d="tool.iconPath" />
        </svg>
        <strong>{{ tool.name }}</strong>
        <span>{{ tool.description }}</span>
        <span class="arrow" aria-hidden="true">↗</span>
      </NuxtLink>
    </nav>
    <section class="trust-panel" aria-labelledby="privacy-first-title">
      <h2 id="privacy-first-title">Private by design</h2>
      <ul>
        <li>Selected images are processed in this browser.</li>
        <li>No account is required to use the Free tools.</li>
        <li>Download the result when you are ready.</li>
      </ul>
      <p>Each tool lists its supported formats and size limits. Exported images omit the original metadata.</p>
    </section>
  </main>
</template>

<style scoped>
.home {
  --free-home-card-surface: #122139;
  --free-home-card-border: #354d6e;
  --free-home-card-interactive: #182c48;
  --free-home-card-description: #c0cfe2;
  --free-home-trust-surface: #102038;
  max-width: 66rem; margin: 0 auto; padding: clamp(2rem, 6vw, 5rem) 1.5rem 2rem; }
.home-kicker { margin: 0 0 .85rem; color: var(--img-color-accent); font-size: .875rem; font-weight: 700; letter-spacing: .08em; }
.home h1 { max-width: 16ch; font-size: clamp(2.5rem, 6vw, 4.75rem); line-height: 1.02; letter-spacing: -.045em; }
.summary { color: var(--img-color-muted); max-width: 54ch; line-height: 1.6; font-size: 1.1rem; }
.tools-heading { margin: clamp(1.75rem, 4vw, 2.5rem) 0 .85rem; font-size: clamp(1.25rem, 3vw, 1.5rem); }
.tool-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: .85rem; margin: 0 0 1rem; }
@media (min-width: 40rem) { .tool-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (min-width: 64rem) { .tool-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.tool-card { position: relative; padding: 1.4rem 2.5rem 1.4rem 1.4rem; background: var(--free-home-card-surface); border: 1px solid var(--free-home-card-border); text-decoration: none; color: var(--img-color-text); }
.tool-card:hover, .tool-card:focus-visible { border-color: var(--img-color-accent); background: var(--free-home-card-interactive); }
.tool-icon { display: block; width: 1.5rem; height: 1.5rem; margin-bottom: .85rem; color: var(--img-color-accent); }
.tool-card strong { display: block; font-size: 1.45rem; }
.tool-card span { display: block; margin-top: .5rem; color: var(--free-home-card-description); font-weight: 400; line-height: 1.5; }
.tool-card .arrow { position: absolute; top: .9rem; right: 1rem; color: var(--img-color-accent); }
.trust-panel { margin-top: 2rem; padding: 1.25rem 1.4rem; border-left: 3px solid var(--img-color-accent); background: var(--free-home-trust-surface); }
.trust-panel h2 { font-size: 1.25rem; }.trust-panel ul { display: grid; gap: .4rem; margin: .8rem 0; padding-left: 1.2rem; }.trust-panel p { margin: 0; color: var(--img-color-muted); line-height: 1.5; }
</style>
