export const classify = (name,path,mode)=>{
 if(!["100644","100755"].includes(mode))return "excluded:non-regular";
 if(/(^|\/)(Cargo\.(toml|lock)|rust-toolchain(\.toml)?|CMakeLists\.txt|Makefile)$|\.(rs|c|cc|cpp|h|hpp|a|so|py|pyc)$/i.test(path))return "excluded:native-or-out-of-scope-language";
 if(/(^|\/)(\.env(?:\.|$)|\.github\/|Dockerfile(?:\.|$)|\.dockerignore$)/i.test(path))return "excluded:legacy-infrastructure";
 if(name==="imgengine"){
  const prefix="imgengine-saas/frontend/";
  if(path==="wrangler.free-static.json"||/^docs\/releases\/free\//.test(path))return "hold:release-evidence";
  if(!path.startsWith(prefix))return "excluded:outside-free-frontend";
  const p=path.slice(prefix.length);
  if(p.startsWith("server/"))return "excluded:server-runtime";
  if(p==="docker-entrypoint.sh"||p==="AGENTS.md"||p==="components/ServerRenderApp.vue"||p==="components/SheetRenderPanel.vue"||/^composables\/use(?:ImgengineApi|LayoutRenderWorkflow|RenderWorkflow|SheetRenderWorkflow)/.test(p)||/^playwright\.(?:live|parity)\./.test(p)||/^tests\/browser\/(?:crop-parity|sheet-crop-live)/.test(p))return "hold:legacy-api-or-governance";
  if(/^(scripts\/|playwright|nuxt\.config|package\.json|pnpm-|vitest\.config|tsconfig)/.test(p))return "hold:build-and-test-reconciliation";
  return "candidate:web";
 }
 if(name==="language-platform"){
  if(path.startsWith("public/")||path==="SOURCE-LICENSE.md")return "candidate:web";
  if(path.startsWith("research/"))return "excluded:research";
  if(/^(infra\/|tests\/|package\.json$|pnpm-lock\.yaml$|wrangler\.jsonc$)/.test(path))return "hold:build-and-test-reconciliation";
  return "excluded:original-governance-and-evidence";
 }
 if(name==="design-platform"){
  if(path.startsWith("crates/"))return "excluded:native-crates";
  if(path.startsWith("fixtures/"))return "candidate:web";
  if(path.startsWith("web/")){
   if(/^web\/(?:scripts\/|browser-tests\/|package\.json$|pnpm-lock\.yaml$|nuxt\.config\.ts$|tests\/validation-parity\.test\.ts$|utils\/document-validation\.ts$)/.test(path))return "hold:wasm-or-build-reconciliation";
   return "candidate:web";
  }
  return "excluded:original-governance-and-evidence";
 }
 throw Error("unknown source");
};
