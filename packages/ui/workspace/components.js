import { icon } from './icons.js'

// Static, trusted labels only. Never interpolate a search query, filename or user text.
const images = [
  ['Resize image', 'Set exact pixel dimensions', 'resize-image', 'resize', 'violet'],
  ['Compress image', 'Reduce file size', 'compress-image', 'compress', 'blue'],
  ['Crop image', 'Keep just the part you need', 'crop-image', 'crop', 'orange'],
  ['Photo sheet', 'Arrange photos for printing', 'photo-sheet', 'gallery', 'pink'],
  ['Image to PDF', 'Create a PDF from a photo', 'image-to-pdf', 'pdf', 'red'],
  ['Application photo', 'Prepare an ID photo', 'application-photo', 'id', 'blue'],
  ['Signature maker', 'Prepare a signature image', 'signature-maker', 'signature', 'violet'],
  ['Convert image', 'Change the file format', 'convert-image', 'convert', 'green'],
  ['Rotate image', 'Correct the orientation', 'rotate-image', 'rotate', 'orange']
]
const writing = [
  ['Assamese editor', 'Write in Assamese or English', 'editor', 'edit', 'green'],
  ['Character keys', 'Insert Assamese letters', 'keyboard-heading', 'keys', 'blue'],
  ['Roman typing', 'Find Assamese suggestions', 'translit-heading', 'type', 'violet']
]
export const products = {
  images: { title: 'IMGENGINE Free', copy: 'Resize, crop and print photos right in your browser.', action: 'Open image tools', art: 'prints' },
  writing: { title: 'Language Platform', copy: 'Write in Assamese or English and export your documents.', action: 'Start writing', art: 'writing' }
}
export const tools = [...images, ...writing].map(([title, hint, route, symbol, color], index) => {
  const group = index < images.length ? 'images' : 'writing'
  const href = group === 'writing' ? '/writing/#' + route : '/' + route + '/'
  return { title, hint, href, group, symbol, color }
})

function productNav(group, page) {
  const { title } = products[group]
  const links = tools.filter(t => t.group === group).map(t =>
    `<a href="${t.href}">${icon(t.symbol)}${t.title}</a>`).join('')
  return `<div class="ws-product ${page === group ? 'ws-current' : ''}">
    <a href="/${group}/">${title}</a>
    <details><summary aria-label="${title} shortcuts">${icon('down')}</summary>
    <div class="ws-popup">${links}</div></details></div>`
}

export function header(page, target = 'ws-main') {
  return `<div class="ws-frame" lang="en"><a class="ws-skip" href="#${target}">Skip to content</a>
  <header class="ws-header"><div class="ws-wrap ws-bar">
    <a class="ws-brand" href="/"><img src="/workspace/mark.svg" alt="" width="36" height="36">Product Platform</a>
    <nav id="ws-nav" aria-label="Main">
      <a href="/" ${page === 'home' ? 'aria-current="page"' : ''}>Home</a>
      ${productNav('images', page)}${productNav('writing', page)}
      <a href="/about-platform/" ${page === 'about' ? 'aria-current="page"' : ''}>About</a>
    </nav>
    <div class="ws-actions">
      <details class="ws-layout"><summary aria-label="Choose layout">${icon('gallery')}<span>Layout</span>${icon('down')}</summary>
      <div class="ws-popup"><button data-view="gallery" aria-pressed="true">${icon('gallery')}Gallery</button>
      <button data-view="compact" aria-pressed="false">${icon('list')}Compact</button></div></details>
      <button class="ws-toggle" type="button" aria-label="Navigation" aria-controls="ws-nav" aria-expanded="false">${icon('menu')}</button>
    </div>
  </div></header></div>`
}

export function footer() {
  return `<footer class="ws-frame ws-footer" lang="en"><div class="ws-wrap">
    <span>${icon('lock')} Files stay on your device</span>
    <nav aria-label="More"><a href="/">Home</a><a href="/about-platform/">About</a>
    <a href="/components/">UI kit</a><a href="/privacy/">Image privacy</a><a href="/terms/">Image terms</a><a href="/_nuxt/third-party-licenses.txt">Licenses</a>
    <a href="/support/">Image support</a><a href="/writing/#release-notices">Writing notices</a></nav>
  </div></footer>`
}

function panels() {
  return `<div class="ws-panels">${Object.entries(products).map(([group, p]) =>
    `<a class="ws-panel ws-${group}" href="/${group}/">
      <div><h2>${p.title}</h2><p>${p.copy}</p><span class="ws-primary">${p.action}</span></div>
      <img src="/workspace/${p.art}.svg" width="292" height="250" alt="">
    </a>`).join('')}</div>`
}

function card(t) {
  return `<a class="ws-card" href="${t.href}" data-product="${t.group}">
    <span class="ws-badge ws-${t.color}">${icon(t.symbol)}</span>
    <span><strong>${t.title}</strong><small>${t.hint}</small></span></a>`
}

export function directory(home) {
  const order = [0, 1, 9, 3, 2, 4, 10, 6, 5, 7, 11, 8]
  const catalog = home ? order.map(i => tools[i]) : tools.filter(t => t.group === 'images')
  const title = home ? 'What will you <em>create</em> today?' : 'IMGENGINE Free'
  return `<div class="ws-heading"><h1>${title}</h1>
    <label class="ws-search">${icon('search')}<input type="search" id="ws-search" placeholder="Search tools…" aria-label="Search tools" autocomplete="off"><kbd>Ctrl K</kbd></label></div>
    ${home ? panels() : '<p class="ws-copy">Choose a tool, open a local image and save the result. <a href="/about/">About IMGENGINE</a></p>'}
    <div class="ws-section"><h2 id="ws-title">${home ? 'Quick tools' : 'Image tools'}</h2>
      ${home ? `<div class="ws-filters" role="group" aria-label="Filter tools">
      <button data-filter="all" aria-pressed="true">All</button><button data-filter="images" aria-pressed="false">Images</button><button data-filter="writing" aria-pressed="false">Writing</button></div>` : ''}
    </div>
    <div class="ws-grid" aria-labelledby="ws-title">${catalog.map(card).join('')}</div>
    <p id="ws-count" class="ws-visually-hidden" role="status"></p>
    <div class="ws-empty" hidden>No matching tools. <button class="ws-primary">Reset search</button></div>`
}

export function about() {
  return `<div class="ws-heading"><h1>About Product Platform</h1></div>
  <p class="ws-copy">A shared workspace for everyday photo and writing tasks. Open a tool from Home or use the menu beside either product to jump straight to a task.</p>
  ${panels()}
  <div class="ws-section"><h2>Using this preview</h2></div>
  <div class="ws-box"><h3>Save before switching tools</h3><p>Images and writing are processed in your browser. Download the result before leaving. Use Finish customer to clear the current image tool. Downloads and other tabs stay on your device.</p>
  <h3>Privacy and offline use</h3><p>Try sample content here. The host receives ordinary page requests. This preview stores your layout choice in this browser when available. The writing editor’s offline installation is disabled in this preview.</p>
  <a href="/about/">About IMGENGINE Free</a> · <a href="/contact/">Image contact</a> · <a href="/writing/#release-notices">Writing notices</a> · <a href="/components/">Explore the UI kit</a></div>`
}

export function kit() {
  return `<div class="ws-heading"><h1>UI kit</h1></div>
  <p class="ws-copy">Try the shared controls below. For a working export, use the Resize image card.</p>
  <div class="ws-samples"><div class="ws-box"><h2>Image input</h2>
    <div class="ws-picker">${icon('upload')}<label for="sample-file">Choose a JPEG or PNG</label>
      <p>Drop a sample here or select a file.</p>
      <input type="file" id="sample-file" accept="image/jpeg,image/png">
    </div><p role="status" id="sample-feedback">This example only reads the file name and size.</p></div>
    <div class="ws-box"><h2>Fields and actions</h2>
      <form id="sample-form"><label>Sheet name<input name="sheet" required maxlength="60" value="Passport photos"></label>
      <label>Paper size<select name="paper"><option>A4</option><option>4 × 6 in</option></select></label>
      <button class="ws-primary">Apply</button> <button type="reset" class="ws-secondary">Reset</button></form>
      <p id="sample-result" role="status">Changes stay in this example.</p></div></div>
  <div class="ws-section"><h2>Tool cards</h2></div>
  <div class="ws-grid">${[0, 3, 9, 10].map(i => card(tools[i])).join('')}</div>`
}
