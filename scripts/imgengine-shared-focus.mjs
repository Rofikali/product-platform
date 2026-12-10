import assert from 'node:assert/strict';
const replacements=[
  [
    "<div>\n    <FreeSiteHeader",
    "<div class=\"pp-ui\" data-theme=\"dark\">\n    <FreeSiteHeader"
  ],
  [
    "<style>\n:root",
    "<style>\n@import \"../../packages/design-system/tokens.css\";\n:root"
  ],
  [
    "outline: 3px solid var(--img-color-link-focus); outline-offset: 3px;",
    "outline: 3px solid var(--pp-focus, var(--img-color-link-focus)); outline-offset: 3px;"
  ],
  ["min-height: 2.75rem; padding: .65rem 1rem;","min-height: var(--pp-control-min, 2.75rem); padding: .65rem 1rem;"]
];
export function transformImgengineFocus(source){
 let out=source;
 for(const [before,after] of replacements){assert.equal(out.split(before).length,2,'unexpected IMGENGINE focus source');out=out.replace(before,after);}
 return out;
}

// Exact upstream Workers host disclosure correction; preserve original archive.
export function transformImgengineHostNotice(source){
 const before='Cloudflare Pages delivers the static site.',after='Cloudflare Workers Static Assets delivers the static site.';
 assert.equal(source.split(before).length,2,'unexpected original IMGENGINE hosting notice');
 assert.ok(!source.includes(after));
 return source.replace(before,after);
}
