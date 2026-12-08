import { buildProfile, validationAlias } from "./build-profile.mjs";

const profile = buildProfile();
export default defineNuxtConfig({
  // The editor still uses Nuxt 3's root-level pages/, components/ and utils/.
  // Nuxt 4 defaults to app/; explicitly preserve the existing application
  // source directory until a separately tested file-layout migration.
  srcDir: ".",
  dir: { app: "app" },
  devtools: { enabled: false },
  alias: validationAlias(profile),
  // Firefox treats speculative prefetch under default-src; disable it only
  // for the static candidate. Keep real module imports and preload intact.
  hooks: {
    "build:manifest": (manifest) => {
      if (profile !== "static") return;
      let disabled = 0;
      for (const entry of Object.values(manifest)) {
        if (entry.prefetch !== false) disabled++;
        entry.prefetch = false;
      }
      console.info("DP_STATIC_PREFETCH_POLICY disabled manifest entries:", disabled);
    },
  },
  typescript: {
    strict: true,
    typeCheck: true,
  },
  app: {
    head: {
      title: "Design Platform",
      meta: [
        { name: "description", content: "A template-driven design editor prototype." },
      ],
    },
  },
});
