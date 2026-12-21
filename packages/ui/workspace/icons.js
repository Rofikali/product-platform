// The symbol names are shared by navigation, the directory and the tool cards.
const paths = {
  down: 'm6 9 6 6 6-6',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  gallery: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
  menu: 'M3 6h18M3 12h18M3 18h18',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM12 14v3',
  photo: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 17l5-5 4 4 5-7 4 5M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0',
  resize: 'M9 4H5a1 1 0 0 0-1 1v4m16 6v4a1 1 0 0 1-1 1h-4M15 4h5v5M20 4l-6 6M4 15v5h5m-5 0 6-6',
  compress: 'M4 4l5 5M3 9h6V3m12 12h-6v6m0-6 5 5M4 20l5-5M3 15h6v6M21 9h-6V3m0 6 5-5',
  crop: 'M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14',
  rotate: 'M4 10a8.5 8.5 0 1 1 .5 6M4 4v6h6M12 8v4l3 2',
  convert: 'M3 8h16l-4-4M21 16H5l4 4',
  pdf: 'M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9ZM13 2v7h7M8 13h8M8 17h5',
  signature: 'M2 18C6 12 13 1 8 3S2 20 7 17s6-9 5-5-1 6 2 3 3 2 7-1M3 21h18',
  id: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM11 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM5.5 16c0-4 7-4 7 0M15 9h4m-4 4h3',
  edit: 'M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1Zm10-10 4 4M12 21h9',
  keys: 'M3 5h18q1 0 1 1v12q0 1-1 1H3q-1 0-1-1V6q0-1 1-1M6 9h.1m4 0h.1m4 0h.1m4 0h.1M6 12h.1m4 0h.1m4 0h.1m4 0h.1M8 15h8',
  type: 'M3 6V4h13v2M9.5 4v16M6 20h7M14 12v-1h8v1M18 11v9M16 20h4',
  upload: 'M12 16V3m-5 5 5-5 5 5M3 14v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5'
}

export function icon(name) {
  if (!Object.hasOwn(paths, name)) throw Error('Unknown workspace icon')
  return `<svg class="ws-icon" width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}
