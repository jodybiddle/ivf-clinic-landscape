const $ = (s) => document.querySelector(s),
  main = $('main'),
  sheet = $('#sheet')
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const I = (k) => icons[k] || '',
  pct = (v) => (v == null ? 'Unavailable' : v.toFixed(1) + '%'),
  fmt = (n) =>
    n == null
      ? 'Unknown'
      : '$' +
        Number(n).toLocaleString('en-AU', {
          minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2,
          maximumFractionDigits: 2,
        })
function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('ivfl:' + key)) ?? fallback
  } catch {
    return fallback
  }
}
function save(key, value) {
  try {
    localStorage.setItem('ivfl:' + key, JSON.stringify(value))
  } catch {
    toast('Storage unavailable. Changes only last until you reload.')
  }
}
function toast(message) {
  const t = $('#toast')
  t.textContent = message
  clearTimeout(toast.timer)
  toast.timer = setTimeout(() => (t.textContent = ''), 3500)
}
const rows = D.clinics.sort((a, b) => a.name.localeCompare(b.name, 'en-AU')),
  byId = new Map(rows.map((c) => [c.r, c]))
const national = D.national,
  years = D.meta,
  allStates = ['NSW', 'QLD', 'VIC', 'WA', 'SA', 'ACT', 'TAS', 'NT']
const groups = [
  'Monash IVF Group',
  'Virtus Health',
  'Independent',
  'Genea',
  'City Fertility',
  'Adora Fertility',
  'Public / university',
  'Other groups',
]
const colours = [
  '#3558db',
  '#178a89',
  '#8268cc',
  '#d46843',
  '#498ac1',
  '#be5689',
  '#728151',
  '#78859e',
]
const group = (c) => (groups.includes(c.g) ? c.g : 'Other groups'),
  dot = (c) => `<i class="dot" style="--dot:${colours[groups.indexOf(group(c))]}"></i>`
const ageBands = ['Under 35', '35–38', '39–42'],
  broad = ['Under 35', '35–42']
const measures = {
  3: ['Births per treatment attempt', ageBands, years.measure3Year],
  1: [
    'Births per complete egg retrieval cycle',
    broad,
    years.measure1Year1 + '–' + years.measure1Year2,
  ],
  2: [
    'Births per first-ever egg retrieval cycle',
    broad,
    years.measure2Year1 + '–' + years.measure2Year2,
  ],
  4: ['Births per embryo transferred', ageBands, years.measure4Year],
  5: ['Pregnancies per treatment attempt', ageBands, years.measure5Year],
}
const practice = [
  ['Single embryo transfers', 'singleEmbryoTransfers'],
  ['Twin or triplet births', 'multipleBirthRate'],
  ['Cancelled before egg collection', 'cancelledCycles'],
  ['Genetic testing (PGT)', 'pgtPercent'],
]
const patientMix = [
  ['First-time IVF patients', 'firstTimeIvf'],
  ['Previous birth', 'cyclesToPatientPrevBaby'],
  ['Under 30', 'ageUnder30'],
  ['30–34', 'age3034'],
  ['35–39', 'age3539'],
  ['40–44', 'age4044'],
  ['45 and over', 'ageOver44'],
  ['Female factor', 'causeInfertilityFemale'],
  ['Male factor', 'causeInfertilityMale'],
  ['Both partners', 'causeInfertilityBoth'],
  ['Unexplained', 'causeInfertilityUnexplained'],
]
const status = {
  target: 'Researching',
  contacted: 'Contacted',
  talks: 'In discussion',
  partner: 'Partner',
  no: 'Ruled out',
}
let list = load('list', {}),
  work = load('worksheet', {}),
  incoming = null,
  view = 'market'
// Earlier versions inserted an untouched demonstration clinic into every new list.
if (list['244']?.t === 0 && !list['244'].n) delete list['244']
let cmp = load('compare', [])
  .filter((id) => byId.has(id))
  .slice(0, 4)
const marketDefaults = () => ({
  q: '',
  st: '',
  g: '',
  model: '',
  vol: '',
  svc: [],
  result: '',
  saved: '',
  sort: 'rate',
  dir: -1,
  age: 0,
  min: 100,
})
let M = { ...marketDefaults(), ...load('market2', {}), sort: 'rate', dir: -1 }
let B = { metric: '3', age: 0, peer: 'all', min: 100, ...load('bench2', {}), sort: 'rate' }
const patientDefaults = () => ({
  pc: '',
  radius: '50',
  age: '0',
  treatment: 'hasIvf',
  prior: '',
  metric: 3,
  order: 'rate',
  budget: '',
  services: [],
})
let P = patientDefaults()
const chosen = () => cmp.map((id) => byId.get(id)),
  marked = () => rows.filter((c) => list[c.r])
const match = (c, q) =>
  [c.name, c.g, c.st, c.sub, c.pc].join(' ').toLowerCase().includes(q.trim().toLowerCase())
const opt = (v, t, k) =>
  `<option value="${esc(v)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(t)}</option>`
const select = (label, key, options, val, extra = '') =>
  `<label class="field ${extra}">${label}<select data-key="${key}">${options.map((o) => (Array.isArray(o) ? opt(...o, val) : opt(o, o, val))).join('')}</select></label>`
const btn = (act, label, icon = '', val = '', cls = '') =>
  `<button class="${cls}" data-act="${act}" data-id="${esc(val)}">${I(icon)}${esc(label)}</button>`
const iconBtn = (act, label, icon, id, cls = '') =>
  `<button class="icon ${cls}" data-act="${act}" data-id="${esc(id)}" aria-label="${esc(label)}" title="${esc(label)}">${I(icon)}</button>`
const bookmark = (c) =>
  iconBtn(
    'save',
    (list[c.r] ? 'Remove from shortlist: ' : 'Save to shortlist: ') + c.name,
    'Bookmark',
    c.r,
    list[c.r] ? 'saved' : '',
  )
const addCompare = (c) =>
  iconBtn(
    'compare',
    (cmp.includes(c.r) ? 'Remove from comparison: ' : 'Add to comparison: ') + c.name,
    cmp.includes(c.r) ? 'Check' : 'Plus',
    c.r,
    cmp.includes(c.r) ? 'picked' : '',
  )
const locationText = (c) => esc(c.sub) + ', ' + esc(c.st) + ' ' + String(c.pc).padStart(4, '0')
const clinicName = (c) =>
  `<button class="plain name" data-act="profile" data-id="${c.r}">${esc(c.name)}<small>${locationText(c)}</small></button>`
const title = (h, p, actions = '') =>
  `<div class="pagehead"><div><h1>${h}</h1><p>${p}</p></div><div class="row">${actions}</div></div>`
const baseOpts = [0, 50, 100, 200, 500].map((n) => [
  n,
  n ? n + '+ observations' : 'Any sample size',
])
const empty = (message, action = '') => `<div class="empty">${message}${action}</div>`
const webLink = (url, label) =>
  url
    ? `<a href="${esc(/^https?:\/\//i.test(url) ? url : 'https://' + url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${I('ArrowUpRight')}</a>`
    : ''
const services = (collection, key) =>
  `<div class="chips">${D.services.map(([id, name]) => `<button data-act="${key}" data-id="${id}" aria-pressed="${collection.includes(id)}">${collection.includes(id) ? I('Check') : ''}${esc(name)}</button>`).join('')}</div>`
const toggle = (a, k) => (a.includes(k) ? a.filter((v) => v !== k) : a.concat(k))
function download(file, lines) {
  const csv = lines
    .map((line) =>
      line
        .map((v) => {
          let s = String(v ?? '')
          if (typeof v === 'string' && /^\s*[=+@-]/.test(s)) s = "'" + s
          return '"' + s.replaceAll('"', '""') + '"'
        })
        .join(','),
    )
    .join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  a.download = file + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
function exportClinics(cs, notes = false) {
  const head = [
    'Clinic',
    'Suburb',
    'State',
    'Postcode',
    'Owner',
    'Model',
    'Cycles per year',
    'Opened',
    'Services',
    'Website',
  ]
  const lines = cs.map((c) => [
    c.name,
    c.sub,
    c.st,
    c.pc,
    c.g,
    c.model,
    c.vol,
    c.est,
    c.sv?.map((k) => new Map(D.services).get(k)).join(', '),
    c.web,
  ])
  for (const [k, [name, ages, year]] of Object.entries(measures)) {
    head.push(
      name + ' ' + year + ' total base',
      ...ages.flatMap((a) =>
        ['rate %', 'lower %', 'upper %'].map((x) => name + ' ' + year + ' ' + a + ' ' + x),
      ),
    )
    cs.forEach((c, i) =>
      lines[i].push(c.m[k]?.n, ...ages.flatMap((_, j) => c.m[k]?.b[j] ?? [null, null, null])),
    )
  }
  head.push(...[...practice, ...patientMix].map(([l]) => l + ' %'))
  cs.forEach((c, i) => lines[i].push(...[...practice, ...patientMix].map(([, k]) => c.mix?.[k])))
  head.push(
    'Published IVF estimate AUD',
    'Fee basis',
    'Schedule date',
    'Fee source',
    'Source checked',
    'Fee notes',
  )
  cs.forEach((c, i) => {
    const p = price(c),
      s = p.source
    lines[i].push(s ? p.text : '', p.label, s?.date, s?.url, s ? fees.checked : '', s?.note)
  })
  if (notes) {
    head.push(
      'Status',
      'Notes',
      'Quoted treatment',
      'Estimated total AUD',
      'Checked',
      'Experience',
      'Specialist',
    )
    cs.forEach((c, i) => {
      let w = work[c.r] || {}
      lines[i].push(
        status[list[c.r].s],
        list[c.r].n,
        new Map(D.services).get(w.treatment),
        total(c),
        w.date,
        w.experience,
        w.specialist,
      )
    })
  }
  download(notes ? 'ivf-shortlist' : 'ivf-clinics', [head, ...lines])
}
function plot(band, nat, limit = 100) {
  const [v, lo, hi] = band || []
  const at = (x) => Math.min(100, Math.max(0, (x * 100) / limit)) + '%'
  return `<div class="track" aria-hidden="true">${lo != null && hi != null ? `<span class="range" style="left:${at(lo)};width:${at(hi - lo)}"></span>` : ''}${nat != null ? `<i class="tick" style="left:${at(nat)}"></i>` : ''}${v != null ? `<i class="point" style="left:${at(v)}"></i>` : ''}</div>`
}
const bandText = (b) =>
  b?.[1] != null && b?.[2] != null ? pct(b[1]) + ' to ' + pct(b[2]) : 'Range unavailable'
const minNote =
  'The minimum uses the published total for each measure across ages. Age-specific sample sizes are unavailable. Clinics below the minimum keep their figures but receive no rank.'
const caution =
  'Patient mix and treatment choices affect clinic rates. They cannot predict an individual outcome.'
const legend = () =>
  `<div class="legend"><span><i class="point"></i> Clinic</span><span><i class="range"></i> Likely range</span><span><i class="tick"></i> National rate</span></div>`
