const tabs = {
  market: ['Market', 'Map'],
  benchmark: ['Benchmark', 'ChartNoAxesColumn'],
  patient: ['Patient view', 'HeartPulse'],
  shortlist: ['Shortlist', 'Bookmark'],
}
function nav() {
  $('nav').innerHTML = Object.entries(tabs)
    .map(
      ([id, [name, icon]]) =>
        `<a href="#${id}" ${view === id ? 'aria-current="page"' : ''}>${I(icon)}${name}${id === 'shortlist' && marked().length ? `<span class="count">${marked().length}</span>` : ''}</a>`,
    )
    .join('')
  $('.about').innerHTML = I('Info') + '<span>Independent prototype</span>'
  $('.about').setAttribute('aria-label', 'About this study')
}
function tray() {
  $('.tray')?.remove()
  if (!cmp.length || (view === 'benchmark' && window.scrollY < 550)) return
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div class="tray"><span>${cmp.length} of 4 selected</span>${chosen()
      .map(
        (c) =>
          `<button title="Remove ${esc(c.name)}" class="chip" data-act="compare" data-id="${c.r}"><span>${esc(c.name)}</span>${I('X')}</button>`,
      )
      .join(
        '',
      )}${btn('showCompare', view === 'benchmark' ? 'View selection' : 'Compare', 'Scale', '', 'primary')}${iconBtn('clearCmp', 'Clear comparison', 'X', '')}</div>`,
  )
}
function render() {
  save('market2', M)
  save('bench2', B)
  save('compare', cmp)
  nav()
  ;({ market, benchmark, patient, shortlist })[view]()
  tray()
}
function route() {
  interval = null
  if (location.hash === '#main') {
    main.focus()
    return
  }
  if (sheet.open) sheet.close()
  incoming = null
  if (location.hash.startsWith('#shortlist=')) importLink()
  view = incoming
    ? 'shortlist'
    : Object.hasOwn(tabs, location.hash.slice(1))
      ? location.hash.slice(1)
      : 'market'
  document.title = tabs[view][0] + ' | IVF Atlas'
  render()
  window.scrollTo(0, 0)
}
function go(v) {
  if (location.hash === '#' + v) route()
  else location.hash = v
}
const close = () => sheet.close()
function setCompare(id, fromPicker = false) {
  interval = null
  if (!cmp.includes(id) && cmp.length === 4) {
    toast('Remove one clinic to compare another.')
    return
  }
  cmp = toggle(cmp, id)
  if (fromPicker) {
    save('compare', cmp)
    benchmark(true)
    tray()
  } else render()
  if (sheet.open) profile(byId.get(sheet.dataset.clinic || id))
}
function addMark(c) {
  list[c.r] ??= { s: 'target', n: '', t: Date.now() }
  save('list', list)
}
function showSelection() {
  if (view === 'benchmark') {
    $('.side')?.scrollIntoView()
    return
  }
  if (view === 'patient') {
    let s = scenario()
    if (s) {
      B.metric = String(s.k)
      B.age = s.i
    } else toast('Showing general clinic outcomes. These do not apply to every treatment.')
    B.peer = 'all'
  }
  go('benchmark')
}
function changeSort(key) {
  M.dir = M.sort === key ? -M.dir : ['name', 'g'].includes(key) ? 1 : -1
  M.sort = key
  save('market2', M)
  marketTable()
}
const actions = {
  about,
  close,
  profile,
  erase: (c) => {
    if (confirm('Delete the quote and consultation details for ' + c.name + '?')) {
      delete work[c.r]
      save('worksheet', work)
      close()
      render()
    }
  },

  method: () =>
    panel(
      'How rankings work',
      `<p>${minNote}</p><p>Each clinic’s rank is one plus the number of clinics with higher reported rates. Equal rates share the same rank. A rank needs at least two eligible clinics.</p><p>Each chart bar counts clinics in a five-point interval, including the lower bound. The vertical line marks the national rate. Filtering the chart keeps the original ranks. Export includes the whole comparison group.</p>${legend()}<p>The range around each rate comes from YourIVFSuccess. A wider range means greater uncertainty. ${caution}</p>`,
    ),
  interval: (_, i) => {
    interval = interval === +i ? null : +i
    render()
  },
  worksheet,
  questions: (c) =>
    panel(
      'Questions for ' + c.name,
      `<p>Use these prompts during a first call.</p><ol>${questions(c)
        .map((q) => `<li>${q}</li>`)
        .join(
          '',
        )}</ol><div class="row">${btn('copyQuestions', 'Copy questions', 'Copy', c.r)}${btn('worksheet', 'Record quote', 'FileText', c.r, 'primary')}</div>`,
    ),
  copyQuestions: (c) => copyText([c.name, ...questions(c)].join('\n')),
  state: (_, id) => {
    M.st = M.st === id ? '' : id
    render()
  },
  owner: (_, id) => {
    M.g = M.g === id ? '' : id
    render()
  },
  unmap: () => {
    M.g = M.st = ''
    render()
  },
  cell: (_, id) => {
    ;[M.g, M.st] = id.split('|')
    render()
    $('#directory').scrollIntoView()
  },
  matrix: () => {
    matrix = !matrix
    render()
  },
  sort: (_, id) => changeSort(id),
  direction: () => {
    M.dir *= -1
    render()
  },
  more: () => {
    more = !more
    render()
  },
  reset: () => {
    M = marketDefaults()
    render()
  },
  resetP: () => {
    P = patientDefaults()
    render()
  },
  msvc: (_, id) => {
    M.svc = toggle(M.svc, id)
    render()
  },
  psvc: (_, id) => {
    P.services = toggle(P.services, id)
    render()
    $('.setup details').open = true
  },
  export: () => exportClinics(marketRows()),
  slCsv: () => exportClinics(marked(), true),
  benchCsv,
  save: (c) => {
    if (list[c.r]) {
      if (
        list[c.r].n &&
        !confirm(
          'Remove this clinic and its shortlist note? The separate worksheet will stay in this browser.',
        )
      )
        return
      delete list[c.r]
      save('list', list)
      toast('Removed from shortlist')
    } else {
      addMark(c)
      toast('Saved to shortlist')
    }
    render()
    if (sheet.open) profile(c)
  },
  bench: (c) => {
    cmp = [c.r, ...cmp.filter((x) => x !== c.r)].slice(0, 4)
    B.peer = c.st
    go('benchmark')
  },
  compare: (c) => setCompare(c.r),
  clearCmp: () => {
    cmp = []
    render()
  },
  compareSaved: () => {
    cmp = marked()
      .sort((a, b) => list[b.r].t - list[a.r].t)
      .slice(0, 4)
      .map((c) => c.r)
    go('benchmark')
  },
  allPeers: () => {
    B.peer = 'all'
    render()
  },
  showCompare: showSelection,
  share: () =>
    panel(
      'Share shortlist',
      `<p>Anyone who receives the link can read its contents. Quotes and consultation worksheets stay in this browser.</p><label class="field">Your name (optional)<input id="author" maxlength="60" value="${esc(load('me', ''))}"></label><p><label><input type="checkbox" id="includeNotes"> Include shortlist notes</label></p>${btn('link', 'Copy link', 'Copy', '', 'primary')}`,
    ),
  link: () => {
    save('me', $('#author').value)
    copyText(makeLink())
  },
  copyList: () =>
    copyText(
      marked()
        .map((c) => c.name + ' (' + c.st + ') ' + status[list[c.r].s] + ' ' + list[c.r].n)
        .join('\n'),
    ),
  dismiss: () => {
    incoming = null
    history.replaceState(null, '', '#shortlist')
    render()
  },
  replace: () => {
    if (!confirm('Replace all shortlist statuses and notes with the shared list?')) return
    list = incoming.list
    save('list', list)
    actions.dismiss()
  },
  merge: () => {
    for (const [id, v] of Object.entries(incoming.list))
      if (!list[id] || v.t >= list[id].t) list[id] = { ...v, n: v.n || list[id]?.n || '' }
    save('list', list)
    actions.dismiss()
  },
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]')
  if (!el) return
  const { act, id } = el.dataset
  actions[act]?.(byId.get(id), id)
  if (!sheet.open && !el.isConnected && e.detail === 0)
    Array.from(document.querySelectorAll('[data-act]'))
      .find((x) => x.dataset.act === act && x.dataset.id === id)
      ?.focus?.({ preventScroll: true })
})
document.addEventListener('change', (e) => {
  const t = e.target,
    key = t.dataset.key
  if (!key) return
  if (key !== 'B.sort') interval = null
  if (key === 'add') {
    if (t.value) setCompare(t.value, true)
    return
  }
  if (key === 'M.sort') {
    changeSort(t.value)
    return
  }
  const [scope, k] = key.split('.')
  if (scope === 'status') {
    list[k].s = t.value
    list[k].t = Date.now()
    save('list', list)
    return
  }
  const obj = { B, M, P }[scope]
  obj[k] = typeof obj[k] === 'number' ? Number(t.value) : t.value
  if (key === 'B.metric' && B.age >= measures[B.metric][1].length) B.age = 1
  // Keep native selects mounted. Moving focus to a replacement can reopen the iOS picker.
  if (scope === 'P') patientResults()
  if (scope === 'M') {
    save('market2', M)
    refreshMarket()
  }
  if (scope === 'B') {
    save('bench2', B)
    benchmark(true)
  }
})
document.addEventListener('input', (e) => {
  const t = e.target
  if (t.id === 'query') {
    M.q = t.value
    save('market2', M)
    marketTable()
  }
  if (['pc', 'budget'].includes(t.id)) {
    P[t.id] = t.value
    patientResults()
  }
  if (t.dataset.note) {
    const x = list[t.dataset.note]
    x.n = t.value
    x.t = Date.now()
    save('list', list)
  }
  if (t.form?.id === 'worksheet') {
    const fields = moneyParts.map(([k]) => t.form.elements.namedItem(k))
    $('#sum').textContent = fields.every((f) => f.value !== '' && f.validity.valid)
      ? fmt(fields.reduce((a, f) => a + Number(f.value), 0))
      : 'Unknown'
  }
})
sheet.addEventListener('submit', (e) => {
  e.preventDefault()
  const id = e.target.dataset.id
  work[id] = Object.fromEntries(new FormData(e.target))
  save('worksheet', work)
  addMark(byId.get(id))
  close()
  render()
  toast('Worksheet saved in this browser')
})
window.addEventListener(
  'scroll',
  () => {
    if (view === 'benchmark' && cmp.length && !!$('.tray') !== window.scrollY >= 550) tray()
  },
  { passive: true },
)
window.addEventListener('hashchange', route)
route()
