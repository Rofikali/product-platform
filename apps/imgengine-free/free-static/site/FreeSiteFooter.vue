<script setup lang="ts">
import { products } from '../config/products'
import { tools } from '../config/tools'
</script>

<template>
  <footer class="free-site-footer">
    <div class="footer-content">
      <section aria-labelledby="footer-tools"><h2 id="footer-tools">Free tools</h2><nav aria-label="Free tools in footer"><NuxtLink v-for="tool in tools" :key="tool.path" :to="tool.path">{{ tool.name }}</NuxtLink></nav></section>
      <section aria-labelledby="footer-products"><h2 id="footer-products">IMGENGINE products</h2><p v-for="product in products" :key="product.name"><NuxtLink v-if="product.path" :to="product.path">{{ product.name }} — {{ product.status }}</NuxtLink><span v-else>{{ product.name }} — {{ product.status }}</span></p></section>
      <section aria-labelledby="footer-support"><h2 id="footer-support">About, support and legal</h2><nav aria-label="About, support, privacy and legal"><NuxtLink to="/about">About</NuxtLink><NuxtLink to="/contact">Contact</NuxtLink><NuxtLink to="/support">Support</NuxtLink><NuxtLink to="/privacy">Privacy</NuxtLink><NuxtLink to="/terms">Terms</NuxtLink><a href="/_nuxt/third-party-licenses.txt">Licenses</a></nav></section>
    </div>
    <p>IMGENGINE Free · browser-local tools</p>
  </footer>
</template>

<style scoped>
.free-site-footer { border-top: 1px solid #334764; padding: 2rem 1.5rem; color: var(--img-color-muted); }
.footer-content { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.5rem; max-width: 68rem; margin: 0 auto; }
h2 { margin: 0 0 .65rem; color: var(--img-color-text); font-size: 1rem; } nav { display: grid; gap: .45rem; } p { margin: .45rem 0; }
a { color: var(--img-color-link-focus); font-weight: 700; text-decoration: none; } a:hover { text-decoration: underline; }
.free-site-footer > p { max-width: 68rem; margin: 1.5rem auto 0; font-size: .9rem; }
@media (max-width: 44rem) { .footer-content { grid-template-columns: 1fr; } }
</style>
