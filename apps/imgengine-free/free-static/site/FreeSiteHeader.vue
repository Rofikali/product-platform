<script setup lang="ts">
import { tools } from '../config/tools'
import { products } from '../config/products'

function closeMenu(event: KeyboardEvent) {
  const menu = event.currentTarget as HTMLDetailsElement
  if (!menu.open) return
  menu.open = false
  menu.querySelector<HTMLElement>('summary')?.focus()
}
</script>

<template>
  <header class="free-header">
    <a class="skip-content" href="#free-content">Skip to content</a>
    <nav aria-label="Site navigation" class="free-bar">
      <NuxtLink class="wordmark" to="/" aria-label="IMGENGINE home"><span aria-hidden="true" class="mark"></span>IMGENGINE</NuxtLink>
      <NuxtLink to="/">Home</NuxtLink>
      <NuxtLink v-for="tool in tools" :key="tool.path" class="desktop-tool" :to="tool.path">{{ tool.name }}</NuxtLink>
      <details name="free-header-menu" class="products-menu" @keydown.esc="closeMenu">
        <summary>Products</summary>
        <div class="product-menu" role="group" aria-label="Product availability">
          <template v-for="product in products" :key="product.name">
            <NuxtLink v-if="product.path" :to="product.path">{{ product.name }} — {{ product.status }}</NuxtLink>
            <span v-else class="planned-product">{{ product.name }} — {{ product.status }}</span>
          </template>
        </div>
      </details>
      <details name="free-header-menu" class="mobile-tools" @keydown.esc="closeMenu">
        <summary>Tools</summary>
        <div class="tool-menu">
          <a v-for="tool in tools" :key="tool.path" :href="tool.path" :aria-current="$route.path === tool.path ? 'page' : undefined">{{ tool.name }}</a>
        </div>
      </details>
    </nav>
  </header>
</template>

<style scoped>
.free-header { background: var(--img-color-surface); border-bottom: 1px solid #334764; }
.free-bar { max-width: 68rem; margin: auto; padding: .55rem 1rem; display: flex; align-items: center; gap: .25rem; }
.free-bar a, summary { color: #d8e4f4; padding: .75rem; text-decoration: none; }
.free-bar a:hover, summary:hover, a[aria-current="page"]:not(.wordmark) { color: white; background: #233955; }
.wordmark { margin-right: auto; display: inline-flex; align-items: center; gap: .6rem; letter-spacing: .06em; }
.mark { width: 1rem; height: 1rem; border: 3px solid #88b9ff; border-radius: .28rem; transform: rotate(-10deg); }
.desktop-tool { display: none; }
.mobile-tools { display: block; position: relative; }
.products-menu { position: relative; }
summary { cursor: pointer; font-weight: 700; }
summary:focus-visible { outline: 3px solid var(--img-color-link-focus); }
.tool-menu, .product-menu { position: absolute; z-index: 5; right: 0; min-width: 10rem; padding: .35rem; border: 1px solid #456180; border-radius: .75rem; background: var(--img-color-surface); }
.tool-menu a, .product-menu a, .planned-product { display: block; }
.planned-product { padding: .75rem; color: var(--img-color-muted); }
.skip-content { position: absolute; top: .5rem; left: .5rem; padding: .75rem; z-index: 10; background: #fff; color: #152941; transform: translateY(-200%); }
.skip-content:focus { transform: none; }
/* Keep the compact navigation at tablet widths; expose all links only when the header has room. */
@media (min-width: 64rem) {
  .free-bar { flex-wrap: wrap; }
  .desktop-tool { display: block; }
  .mobile-tools { display: none; }
}
@media (max-width: 28rem) {
  .free-bar { flex-wrap: wrap; }
  .wordmark { flex-basis: 100%; }
  .product-menu { left: 0; right: auto; }
}
</style>
