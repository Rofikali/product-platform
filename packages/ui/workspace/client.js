const find = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const frame = find('.ws-header')
const menus = all('.ws-header details')
const toggle = find('.ws-toggle')
const nav = find('#ws-nav')

function drawer(open) {
  toggle.setAttribute('aria-expanded', String(open))
  nav.classList.toggle('ws-open', open)
}
function closeMenus(except) {
  for (const menu of menus) if (menu !== except) menu.open = false
}
for (const menu of menus) {
  menu.addEventListener('toggle', () => {
    if (menu.open) {
      closeMenus(menu)
      if (!nav.contains(menu)) drawer(false)
    }
  })
}
toggle.addEventListener('click', () => {
  closeMenus()
  drawer(!nav.classList.contains('ws-open'))
})
function outside(event) {
  if (!frame.contains(event.target)) drawer(false)
  closeMenus(event.target.closest('.ws-header details'))
}
document.addEventListener('click', outside)
document.addEventListener('focusin', outside)
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  const menu = menus.find(item => item.open)
  if (menu) {
    menu.open = false
    menu.querySelector('summary').focus()
  } else if (nav.classList.contains('ws-open')) {
    drawer(false)
    toggle.focus()
  }
})
nav.addEventListener('click', event => {
  if (event.target.closest('a')) {
    closeMenus()
    drawer(false)
  }
})

const key = 'product-platform.review.layout'
function layout(view) {
  document.body.dataset.layout = view === 'compact' ? 'compact' : 'gallery'
  for (const button of all('[data-view]')) {
    const active = button.dataset.view === document.body.dataset.layout
    button.setAttribute('aria-pressed', String(active))
    if (active) find('.ws-layout summary svg').replaceWith(button.querySelector('svg').cloneNode(true))
  }
}
try { layout(localStorage.getItem(key)) } catch { layout('gallery') }
for (const button of all('[data-view]')) {
  button.addEventListener('click', () => {
    layout(button.dataset.view)
    try { localStorage.setItem(key, button.dataset.view) } catch { /* The choice still works for this page. */ }
    closeMenus()
    find('.ws-layout summary').focus()
  })
}

const search = find('#ws-search')
if (search) {
  const filters = all('[data-filter]')
  const cards = all('.ws-card')
  let group = 'all'
  function filter() {
    let count = 0
    const words = search.value.toLowerCase().trim().split(/\s+/u)
    for (const card of cards) {
      const text = [card.dataset.product, card.textContent, card.getAttribute('href')].join(' ').toLowerCase()
      card.hidden = !(group === 'all' || card.dataset.product === group) || !words.every(word => text.includes(word))
      if (!card.hidden) count++
    }
    for (const b of filters) b.setAttribute('aria-pressed', String(group === b.dataset.filter))
    find('.ws-empty').hidden = count !== 0
    find('#ws-count').textContent = count + (count === 1 ? ' result' : ' results')
    document.body.classList.toggle('ws-searching', !!search.value.trim())
  }
  for (const b of filters) b.onclick = () => { group = b.dataset.filter; filter() }
  find('.ws-empty button').onclick = () => {
    search.value = ''
    group = 'all'
    filter()
    search.focus()
  }
  if (/Mac|iPhone|iPad/.test(navigator.platform)) find('.ws-search kbd').textContent = '⌘ K'
  search.addEventListener('input', filter)
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      search.select()
      search.focus()
    } else if (event.target === search && event.key === 'Enter') {
      find('.ws-card:not([hidden])')?.click()
    }
  })
  window.addEventListener('pageshow', filter)
}

const sample = find('#sample-file')
if (sample) {
  const zone = sample.closest('.ws-picker')
  function describe(file) {
    if (!file) return
    find('#sample-feedback').textContent = ['image/jpeg', 'image/png'].includes(file.type)
      ? file.name + ' · ' + Math.ceil(file.size / 1024) + ' KB'
      : 'Select a JPEG or PNG image.'
  }
  sample.onchange = () => describe(sample.files[0])
  zone.ondragover = event => { event.preventDefault(); zone.classList.add('ws-drag') }
  zone.ondragleave = () => zone.classList.remove('ws-drag')
  zone.ondrop = event => {
    event.preventDefault()
    zone.classList.remove('ws-drag')
    sample.value = ''
    describe(event.dataTransfer.files[0])
  }
  const form = find('#sample-form')
  const result = find('#sample-result')
  form.onsubmit = event => {
    event.preventDefault()
    const fields = new FormData(form)
    result.textContent = fields.get('sheet') + ' · ' + fields.get('paper')
  }
  form.onreset = () => { result.textContent = 'Example reset.' }
}
