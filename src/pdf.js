// Assemble reports from the same rows and calculations as the visible views.
// All measurements use points from the top left of an A4 page.
async function reportLayout(title, landscape) {
  const { PDFDocument, PageSizes, StandardFonts, rgb } = window.PDFLib
  const doc = await PDFDocument.create()
  doc.setTitle('IVF Atlas | ' + title)
  doc.setAuthor('IVF Atlas')
  const normal = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const logo = await doc.embedPng('__ATLAS_PNG__')
  const [width, height] = landscape ? [...PageSizes.A4].reverse() : PageSizes.A4
  const left = 36,
    right = width - left,
    span = right - left
  const ink = rgb(0.08, 0.14, 0.25),
    muted = rgb(0.28, 0.36, 0.46),
    accent = rgb(0.04, 0.38, 0.44)
  const pale = rgb(0.91, 0.96, 0.96),
    rule = rgb(0.82, 0.86, 0.89)
  const date = (d) => d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })
  const snapshot = date(new Date(D.fetched + 'T12:00:00'))
  let page

  function text(value, x, top, size = 10, font = normal, color = ink, alignRight = false, max = span) {
    const str = String(value ?? '-').replace(/[–—]/g, '-')
    const extent = font.widthOfTextAtSize(str, size)
    if (extent > max) size *= max / extent
    page.drawText(str, { x: alignRight ? x - Math.min(extent, max) : x, y: height - top, font, size, color })
  }
  function band(top, h, color = pale) {
    page.drawRectangle({ x: left, y: height - top - h, width: span, height: h, color })
  }
  function newPage() {
    page = doc.addPage([width, height])
    page.drawRectangle({ width, height, color: rgb(1, 1, 1) })
    text('For internal benchmarking only. Not for advertising', right, 39, 10, bold, ink, true)
    page.drawImage(logo, { x: left, y: height - 48, width: 25, height: 25 })
    text('IVF Atlas', left + 32, 41, 16, bold)
    band(59, 1, accent)
  }
  function tableHead(labels, ends, top) {
    labels.forEach((label, i) => text(label, i ? ends[i - 1] : left + 6, top, 9, bold, muted, i > 0))
    band(top + 6, 0.7, rule)
  }
  function row(label, values, ends, top, size = 10) {
    text(label, left + 6, top, size)
    values.forEach((v, i) => text(v, ends[i], top, size, i ? normal : bold, i ? ink : accent, true))
    band(top + 6, 0.5, rule)
  }
  async function finish() {
    const pages = doc.getPages()
    pages.forEach((p, i) => {
      page = p
      band(height - 48, 0.8, rule)
      text(
        'YourIVFSuccess  /  NPESU, UNSW  /  ANZARD snapshot, ' + snapshot,
        left,
        height - 31,
        8.5,
        bold,
        muted,
      )
      text(
        'Independent analysis by IVF Atlas. Patient mix and treatment choices affect clinic results.',
        left,
        height - 18,
        8.5,
        normal,
        muted,
      )
      text('Prepared ' + date(new Date()), right, height - 31, 8.5, normal, muted, true)
      text('Page ' + (i + 1) + ' of ' + pages.length, right, height - 18, 8.5, bold, ink, true)
    })
    return doc.save()
  }
  return {
    newPage,
    text,
    row,
    tableHead,
    band,
    finish,
    left,
    right,
    span,
    normal,
    bold,
    muted,
    ink,
    accent,
    rule,
  }
}

const reportValue = (m, v) => (v == null ? '-' : (m.fmt(v) ?? '-'))
const reportRank = (res) => (res.rank && res.n > 1 ? (res.tied ? '=' : '') + res.rank + ' of ' + res.n : '-')
const reportYear = (k) =>
  D.meta['measure' + k + 'Year'] || D.meta['measure' + k + 'Year1'] + '-' + D.meta['measure' + k + 'Year2']

function drawBenchmark(layout, { mine, group, min, metrics, compares }) {
  const { newPage, text, row, tableHead, band, left, right, span, normal, bold, muted, ink, accent, rule } =
    layout
  const index = metrics[0].res
  const limit = min
    ? '* Below the peer minimum of ' +
      min +
      ' observations across ages. Interpret these figures with caution.'
    : 'All sample sizes are included.'
  function heading(label) {
    newPage()
    text(label.toUpperCase(), left, 83, 10, bold, accent)
    text(mine.name, left, 114, 24, bold, ink, false, span)
    text(
      [mine.sub + ' ' + mine.st + ' ' + mine.pc, mine.g, 'Compared with ' + group].join('   /   '),
      left,
      134,
      10,
      normal,
      muted,
      false,
      span,
    )
  }
  heading('Clinic benchmark   /   Treatment outcomes')
  const summary = [
    ['Success index', index.v == null ? '-' : index.v.toFixed(0) + (index.thin ? '*' : '')],
    ['Index rank', reportRank(index)],
    ['National baseline', '100'],
    ['Annual cycles', mine.vol || '-'],
  ]
  summary.forEach(([label, value], i) => {
    const x = left + (span / 4) * i
    text(label, x, 165, 10, bold, muted)
    text(value, x, 190, 19, bold, i ? ink : accent)
  })
  band(201, 1, rule)
  const columns = [162, 260, 334, 416, 484, right - 6]
  tableHead(['Age', 'Clinic', 'Likely range', 'Rank', 'Peer median', 'National', 'Sample'], columns, 223)
  let top = 230,
    groupName
  for (const { m, res } of metrics.filter(({ m }) => m.succ && m.key !== 'succ')) {
    const [, k, i] = m.key.match(/^m(\d+)_(\d+)$/)
    if (groupName !== m.grp) {
      groupName = m.grp
      band(top, 22)
      text(m.grp, left + 6, top + 15, 10.5, bold, accent)
      text(reportYear(k), right - 6, top + 15, 9, bold, accent, true)
      top += 22
    }
    const bounds = mine.m[k]?.b[i]
    const range = bounds?.[1] != null && bounds[2] != null ? pct(bounds[1]) + ' to ' + pct(bounds[2]) : '-'
    row(
      m.label,
      [
        reportValue(m, res.v) + (res.thin ? '*' : ''),
        range,
        reportRank(res),
        reportValue(m, res.median),
        reportValue(m, m.nat),
        m.base(mine) || '-',
      ],
      columns,
      top + 15,
    )
    top += 22
  }
  text(limit, left, 657, 9.5, bold, accent)
  const rated = metrics.filter(({ m, res }) => m.sig && res.q)
  const topCount = rated.filter(({ res }) => res.q === 'top').length
  const bottomCount = rated.filter(({ res }) => res.q === 'bottom').length
  const overview = rated.length
    ? 'Of ' +
      rated.length +
      ' rates with a quartile ranking, ' +
      topCount +
      ' fall in the top quarter and ' +
      bottomCount +
      ' in the bottom quarter.'
    : 'Quartiles require a published rate and at least four clinics in the comparison.'
  text('Reading the results', left, 683, 14, bold)
  text(overview, left, 703, 10, bold, ink, false, span)
  ;[
    'Sample counts cover all age groups for each measure. The likely range shows the uncertainty in each published rate.',
    'Ranks include the selected clinic. The peer median excludes it. An equals sign marks a tie. A dash means the value',
    'is unavailable or no comparison is possible. See the next page for the index calculation and clinic profile.',
  ].forEach((line, i) => text(line, left, 721 + 15 * i, 10, normal, muted, false, span))
  text("Clinic results cannot predict an individual patient's chance of success.", left, 776, 10, bold)

  heading('Clinic benchmark   /   Practice and patients')
  const ends = [300, 385, 472, right - 6]
  tableHead(['Measure', 'Clinic', 'Rank', 'Peer median', 'National'], ends, 173)
  top = 180
  for (const { m, res } of metrics.filter(({ m }) => !m.succ)) {
    if (groupName !== m.grp) {
      groupName = m.grp
      band(top, 25)
      text(m.grp, left + 6, top + 17, 11, bold, accent)
      text(D.meta.profileStatsYear, right - 6, top + 17, 9, bold, accent, true)
      top += 25
    }
    row(
      m.label,
      [reportValue(m, res.v), reportRank(res), reportValue(m, res.median), reportValue(m, m.nat)],
      ends,
      top + 17,
    )
    top += 24
  }
  text('How the benchmark works', left, top + 36, 15, bold)
  const notes = [
    [
      'Success index',
      'IVF Atlas divides each available age-specific rate by its national rate, averages those ratios and multiplies by 100.',
      'The index uses births per attempt, births per embryo transferred and pregnancies per attempt.',
    ],
    [
      'Peer group',
      'Each outcome uses peers with published data' +
        (min ? ' and at least ' + min + ' observations across all ages.' : '.'),
      'The selected clinic stays in the comparison even when its sample falls below the threshold.',
    ],
    [
      'Practice and patient mix',
      'Higher single embryo transfer rates and lower multiple birth and cancellation rates rank first.',
      'The remaining measures describe the clinic and its patients. They carry no rank.',
    ],
  ]
  notes.forEach(([label, a, b], i) => {
    const y = top + 64 + i * 65
    text(label, left, y, 10.5, bold, accent)
    text(a, left, y + 16, 10, normal, muted, false, span)
    text(b, left, y + 31, 10, normal, muted, false, span)
  })
  if (!compares.length) return
  newPage()
  text('Clinics side by side', left, 90, 21, bold)
  const clinics = [mine, ...compares],
    keys = clinics.map((_, i) => 'ABCD'[i])
  const positions = clinics.map((_, i) => right - 6 - (clinics.length - 1 - i) * 74)
  clinics.forEach((c, i) => {
    text(keys[i], left, 110 + i * 14, 10, bold, accent)
    text(c.name + '  /  ' + c.sub + ' ' + c.st, left + 20, 110 + i * 14, 10, i ? normal : bold)
  })
  tableHead(['Measure', ...keys], positions, 174)
  top = 181
  for (const { m } of metrics) {
    if (groupName !== m.grp) {
      groupName = m.grp
      band(top, 18)
      text(m.grp, left + 6, top + 12.5, 9.5, bold, accent)
      top += 18
    }
    row(
      m.label,
      clinics.map(
        (c) => reportValue(m, m.get(c)) + (m.succ && m.get(c) != null && m.base(c) < min ? '*' : ''),
      ),
      positions,
      top + 10.5,
      9.5,
    )
    top += 16
  }
  text(limit, left, 769, 9.5, bold, accent)
  text('A dash means the clinic has no published value for this measure.', left, 783, 9, normal, muted)
}
function listReport(shortlist) {
  const selected = shortlist ? SL.flatMap(([key]) => shortlistGroup(key)) : lastSorted
  const rank = shortlist ? null : ranks(selected)
  const metric = (key) => METRICS.find((m) => m.key === key)
  const standard = ['name', 'st', 'g', 'score', 'succ', 'm3_0', 'm3_1', 'm3_2']
  const extra = !shortlist && !standard.includes(S.sort)
  const direction = TEXT_COLS.includes(S.sort)
    ? S.dir > 0
      ? 'A to Z'
      : 'Z to A'
    : S.dir > 0
      ? 'lowest first'
      : 'highest first'
  const subtitle = shortlist
    ? 'Grouped by status, then highest target score first'
    : sortLabel() + ', ' + direction
  const value = (key, r) => {
    if (key === 'est') return r.est ?? '-'
    const m = metric(key)
    return reportValue(m, m.get(r)) + (m.succ && m.get(r) != null && m.base(r) < S.minBase ? '*' : '')
  }
  return {
    title: shortlist ? 'Clinic shortlist' : 'Australian IVF market',
    subtitle,
    min: S.minBase,
    first: shortlist ? 'Status' : 'Rank',
    extra: extra ? colBy(S.sort).label : 'Annual cycles',
    data: selected.map((r) => ({
      label: shortlist ? SL_LABEL[LIST[r.r].s].slice(2) : rank.show(r.r),
      name: r.name,
      place: r.sub + ' ' + r.st + ' ' + r.pc,
      owner: r.g,
      cells: [
        value(extra ? S.sort : 'vr', r),
        r.score.toFixed(1),
        ...['succ', 'm3_0', 'm3_1', 'm3_2'].map((k) => value(k, r)),
      ],
    })),
  }
}
function drawList(layout, { title, subtitle, min, first, extra, data }) {
  const { newPage, text, tableHead, band, left, right, normal, bold, muted, ink, accent, rule } = layout
  const ends = [482, 545, 603, 670, 735, right - 5]
  // Balance the final pages so a large market is never followed by one isolated row.
  const perPage = Math.ceil(data.length / Math.ceil(data.length / 12))
  for (let start = 0; start < data.length; start += perPage) {
    newPage()
    text(title, left, 90, 21, bold)
    text(
      data.length + ' ' + (data.length === 1 ? 'clinic' : 'clinics') + '   /   ' + subtitle,
      left,
      111,
      11,
      normal,
      muted,
    )
    text(
      'Births per treatment attempt by age, ' + D.meta.measure3Year,
      right - 5,
      112,
      9.5,
      bold,
      accent,
      true,
    )
    band(121, 23)
    tableHead([first, extra, 'Target', 'Index', 'Under 35', '35-38', '39-42'], ends, 136)
    text('Clinic', 108, 136, 9, bold, muted)
    text('Owner', 310, 136, 9, bold, muted)
    const pageRows = data.slice(start, start + perPage)
    const notesTop = 160 + pageRows.length * 30
    pageRows.forEach(({ label, name, place, owner, cells }, i) => {
      const y = 144 + i * 30
      text(label, left + 6, y + 18, 10, bold, accent)
      text(name, 108, y + 12, 10, bold, ink, false, 191)
      text(place, 108, y + 24, 9, normal, muted, false, 191)
      text(owner, 310, y + 18, 9.5, normal, ink, false, 95)
      cells.forEach((v, j) =>
        text(v, ends[j], y + 18, 10, j === 2 ? bold : normal, j === 2 ? accent : ink, true),
      )
      band(y + 30, 0.6, rule)
    })
    text(
      'Target score measures research priority out of 100. The success index compares age-specific rates with a national baseline of 100.',
      left,
      notesTop,
      9.5,
      normal,
      muted,
    )
    text(
      (min ? '* Below ' + min + ' observations across ages. ' : '') +
        'A dash means unavailable or unranked. An equals sign marks a tie. Rankings use unrounded values.',
      left,
      notesTop + 15,
      9.5,
      normal,
      muted,
    )
  }
}

async function downloadReport(view) {
  const benchmark = view === 'benchmark'
  const mine = byId.get(BM.mine)
  const report = benchmark
    ? {
        title: mine.name,
        mine,
        group: peerName(mine),
        min: BM.min,
        metrics: BM._evals,
        compares: BM.cmp.map((id) => byId.get(id)),
      }
    : listReport(view === 'shortlist')
  const layout = await reportLayout(report.title, !benchmark)
  if (benchmark) drawBenchmark(layout, report)
  else drawList(layout, report)
  const bytes = await layout.finish()
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'IVF-Atlas-' + report.title.replace(/[^A-Za-z0-9]+/g, '-') + '.pdf'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-pdf]')
  if (!button || button.disabled) return
  button.disabled = true
  button.setAttribute('aria-busy', 'true')
  try {
    await downloadReport(button.dataset.pdf)
  } catch (error) {
    console.error(error)
    toast('Could not create the PDF. Please try again.')
  } finally {
    button.disabled = false
    button.removeAttribute('aria-busy')
  }
})
