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
  // Draw the strips as vectors so even closely spaced peers stay sharp on paper.
  const white = rgb(1, 1, 1)
  const comparisonColors = [rgb(0.9, 0.36, 0.09), rgb(0.4, 0.25, 0.82), rgb(0.8, 0.14, 0.24)]
  function marker(kind, x, top) {
    const y = height - top
    if (kind === 'clinic') {
      page.drawCircle({ x, y, size: 4.6, color: accent, borderWidth: 1.2, borderColor: white })
    } else if (kind === 'peer') {
      page.drawRectangle({ x: x - 0.68, y: y - 5.7, width: 1.36, height: 11.4, color: muted, opacity: 0.38 })
    } else if (kind === 'national' || kind === 'median') {
      const median = kind === 'median'
      page.drawLine({
        start: { x, y: y - 8.5 },
        end: { x, y: y + 8.5 },
        thickness: median ? 1.3 : 1.65,
        color: median ? muted : ink,
        dashArray: median ? [2.2, 1.5] : undefined,
      })
    } else {
      const shape = ['M-4 -4 H4 V4 H-4 Z', 'M0 -5 L5 4 H-5 Z', 'M0 -5 L5 0 L0 5 L-5 0 Z'][kind]
      page.drawSvgPath(shape, { x, y, color: comparisonColors[kind], borderColor: white, borderWidth: 1 })
    }
  }
  function chartKey(compares) {
    for (const [key, x, label] of [
      ['clinic', 42, 'Selected clinic'],
      ['peer', 136, 'Each peer'],
      ['median', 208, 'Peer median'],
      ['national', 292, 'National'],
    ]) {
      marker(key, x, 133)
      text(label, x + 9, 136, 9, normal, ink)
    }
    if (compares.length) {
      text('See page 3', 371, 136, 9, normal, muted)
      compares.forEach((_, i) => {
        const x = 444 + i * 40
        marker(i, x, 133)
        text('BCD'[i], x + 9, 136, 9, bold)
      })
    }
  }
  function distribution(m, res, compares, x0, x1, top) {
    if (res.v == null) {
      text('Not published', x0, top + (m.succ ? 1 : 8), 9, normal, muted)
      return
    }
    const { lo, hi, position } = distributionScale(m, res, compares)
    const x = (v) => x0 + position(v) * (x1 - x0)
    const y = height - top
    page.drawLine({ start: { x: x0, y }, end: { x: x1, y }, thickness: 0.85, color: rule })
    for (const peer of res.vals) marker('peer', x(peer.v), top)
    if (res.median != null) marker('median', x(res.median), top)
    if (m.nat != null) marker('national', x(m.nat), top)
    compares.forEach((c, i) => {
      const value = m.get(c)
      if (value != null) marker(i, x(value), top)
    })
    marker('clinic', x(res.v), top)
    text(m.fmt(lo), x0, top + 15, 8, normal, muted)
    text(m.fmt(hi), x1, top + 15, 8, normal, muted, true)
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
    chartKey,
    distribution,
    marker,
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
  const {
    newPage,
    chartKey,
    distribution,
    marker,
    text,
    row,
    tableHead,
    band,
    left,
    right,
    span,
    normal,
    bold,
    muted,
    ink,
    accent,
    rule,
  } = layout
  const limit = min
    ? '* Below the peer minimum of ' +
      min +
      ' observations across ages. Interpret these figures with caution.'
    : 'All sample sizes are included.'
  function heading(label) {
    newPage()
    text(label.toUpperCase(), left, 78, 9.5, bold, accent)
    text(mine.name, left, 100, 21, bold, ink, false, span)
    text(
      [mine.sub + ' ' + mine.st + ' ' + mine.pc, mine.g, 'Compared with ' + group].join('   /   '),
      left,
      116,
      10,
      normal,
      muted,
      false,
      span,
    )
    chartKey(compares)
  }
  function measures(outcomes) {
    const clinicX = outcomes ? 143 : 247
    const start = outcomes ? 231 : 264
    const rowHeight = outcomes ? 32 : 34
    const end = 418
    const medianX = 496
    const head = 157
    text('Measure', left + 6, head, 9, bold, muted)
    text('Clinic', clinicX, head, 9, bold, muted, true)
    if (outcomes) text('Rank', 211, head, 9, bold, muted, true)
    text('Distribution', start, head, 9, bold, muted)
    text('Peer median', medianX, head, 9, bold, muted, true)
    text('National', right - 6, head, 9, bold, muted, true)
    band(head + 5, 0.7, rule)
    let top = head + 6,
      previous
    for (const { m, res } of metrics.filter(({ m }) => Boolean(m.succ) === outcomes)) {
      const index = m.key === 'succ'
      const [, k, i] = m.key.match(/^m(\d+)_(\d+)$/) || []
      if (!index && previous !== m.grp) {
        previous = m.grp
        band(top, 19)
        text(m.grp, left + 6, top + 13, 10, bold, accent)
        const sample = k && m.base(mine) ? 'Sample ' + m.base(mine) + '    /    ' : ''
        text(
          sample + (k ? reportYear(k) : D.meta.profileStatsYear),
          right - 6,
          top + 13,
          9,
          bold,
          accent,
          true,
        )
        top += 19
      }
      const baseline = top + (outcomes ? 13 : 20)
      const rank = reportRank(res)
      const showRank = !outcomes && rank !== '-'
      text(
        m.label,
        left + 6,
        showRank ? top + 14 : baseline,
        10,
        index ? bold : normal,
        ink,
        false,
        outcomes ? 68 : 159,
      )
      text(reportValue(m, res.v) + (res.thin ? '*' : ''), clinicX, baseline, 10.5, bold, accent, true)
      if (outcomes) {
        text(rank, 211, baseline, 10, bold, ink, true)
        const quartile = { top: 'Top quarter', mid: 'Middle half', bottom: 'Bottom quarter' }[res.q]
        if (quartile) text(quartile, 211, top + 25, 8.5, normal, res.q === 'top' ? accent : muted, true)
        const bounds = mine.m[k]?.b[i]
        if (index) text('National baseline 100', left + 6, top + 25, 8.5, normal, muted)
        else if (bounds?.[1] != null && bounds[2] != null) {
          text('Likely ' + pct(bounds[1]) + ' to ' + pct(bounds[2]), left + 6, top + 25, 8.5, normal, muted)
        }
      } else if (showRank) {
        text('Rank ' + rank, left + 6, top + 26, 8.5, normal, muted)
      }
      distribution(m, res, compares, start, end, top + 12)
      text(reportValue(m, res.median), medianX, baseline, 10, normal, ink, true)
      text(reportValue(m, m.nat), right - 6, baseline, 10, normal, ink, true)
      top += rowHeight
      band(top, 0.5, rule)
    }
    return top
  }
  heading('Clinic benchmark   /   Treatment outcomes')
  const bottom = measures(true)
  text(limit, left, bottom + 16, 9, bold, accent)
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
  text(overview, left, bottom + 33, 10, bold, ink, false, span)
  text(
    'Samples cover all ages. The likely range shows uncertainty. Ranks include the clinic, while peer medians exclude it.',
    left,
    bottom + 49,
    9,
    normal,
    muted,
    false,
    span,
  )
  text(
    'An equals sign marks a tie. A dash means the value or comparison is unavailable. Each chart has its own scale.',
    left,
    bottom + 62,
    9,
    normal,
    muted,
    false,
    span,
  )
  text(
    "Clinic results cannot predict an individual patient's chance of success.",
    left,
    bottom + 77,
    9.5,
    bold,
  )

  heading('Clinic benchmark   /   Practice and patients')
  const profileBottom = measures(false)
  text('How the benchmark works', left, profileBottom + 27, 14, bold)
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
      min
        ? 'The selected clinic stays in the comparison even when its sample falls below the threshold.'
        : 'Each grey tick represents one peer. Ticks overlap when clinics have the same or similar results.',
    ],
    [
      'Practice and patient mix',
      'Higher single embryo transfer rates and lower multiple birth and cancellation rates rank first.',
      'The remaining measures describe the clinic and its patients. They carry no rank.',
    ],
  ]
  notes.forEach(([label, a, b], i) => {
    const y = profileBottom + 48 + i * 53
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
    marker(i === 0 ? 'clinic' : i - 1, left + 5, 106 + i * 14)
    text(keys[i], left + 16, 110 + i * 14, 10, bold, accent)
    text(c.name + '  /  ' + c.sub + ' ' + c.st, left + 32, 110 + i * 14, 10, i ? normal : bold)
  })
  tableHead(['Measure', ...keys], positions, 174)
  let top = 181,
    groupName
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
