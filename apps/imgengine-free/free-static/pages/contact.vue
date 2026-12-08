<script setup lang="ts">
import FreeNoticeContact from '../site/FreeNoticeContact.vue'

useSeoMeta({
  title: 'Contact — IMGENGINE Free',
  description: 'Contact IMGENGINE Free for support, privacy, security or accessibility questions.',
})
</script>

<template>
  <main class="page-shell">
    <article class="render-card free-notice" aria-labelledby="contact-title">
      <p class="eyebrow">IMGENGINE · FREE</p>
      <h1 id="contact-title">Contact IMGENGINE Free</h1>
      <p>For support, privacy, security or accessibility questions, email the operator. Include the tool name, browser version and a short description of what happened.</p>
      <p>Do not send photographs, passwords, payment details or identity documents. This static site has no contact form or support backend.</p>
      <FreeNoticeContact />
      <p><NuxtLink to="/support">Support guidance</NuxtLink> · <NuxtLink to="/privacy">Privacy notice</NuxtLink></p>
    </article>
  </main>
</template>
