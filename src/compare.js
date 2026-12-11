function picker() {
  return `<label class="field addclinic"><span>Add clinic</span><select data-key="add" aria-label="Add clinic to comparison" ${cmp.length >= 4 ? 'disabled' : ''}><option value="">${cmp.length === 4 ? '4 clinics selected' : '+ Add clinic to compare'}</option>${allStates
    .map(
      (st) =>
        `<optgroup label="${stateNames[st]}">${rows
          .filter((c) => c.st === st && !cmp.includes(c.r))
          .map((c) => opt(c.r, c.name, ''))
          .join('')}</optgroup>`,
    )
    .join('')}</select></label>`
}
function peers() {
  const first = chosen()[0]
  return rows.filter(
    (c) =>
      B.peer === 'all' ||
      c.st === B.peer ||
      (B.peer === 'market' && marketRows().includes(c)) ||
      (B.peer === 'size' && first?.vr && first.vr === c.vr) ||
      (B.peer === 'owner' && first?.g === c.g),
  )
}
function benchmarkRows() {
  let k = B.metric,
    a = B.age,
    scope = peers()
  const eligible = scope.filter((c) => c.m[k] && c.m[k].n >= B.min)
  const records = [...new Set([...chosen(), ...scope])].map((c) => {
    const m = c.m[k],
      band = m?.b[a],
      rate = band?.[0]
    const rank =
      eligible.includes(c) && eligible.length > 1
        ? 1 + eligible.filter((r) => r.m[k].b[a][0] > rate).length
        : null
    return {
      c,
      m,
      band,
      rate,
      rank,
      reason: !band
        ? 'Unavailable'
        : m.n < B.min
          ? 'Small sample'
          : !scope.includes(c)
            ? 'Outside group'
            : eligible.length < 2
              ? 'Too few peers'
              : '',
    }
  })
  const sorted = records.sort((a, b) =>
    B.sort === 'name'
      ? a.c.name.localeCompare(b.c.name)
      : B.sort === 'size'
        ? (b.m?.n || 0) - (a.m?.n || 0)
        : (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.c.name.localeCompare(b.c.name),
  )
  return { sorted, eligible }
}
const moneyParts = [
  ['cycle', 'Clinic fee after rebates'],
  ['drugs', 'Medication'],
  ['hospital', 'Hospital and anaesthesia'],
  ['storage', 'Freezing and storage'],
  ['other', 'Other charges'],
]
const total = (c) =>
  moneyParts.every(([k]) => work[c.r]?.[k] != null && work[c.r][k] !== '')
    ? moneyParts.reduce((a, [k]) => a + Number(work[c.r][k]), 0)
    : null
function comparison(sorted, eligible, mid) {
  const cs = sorted.filter((row) => cmp.includes(row.c.r)).map((row) => row.c),
    k = B.metric,
    a = B.age
  if (!cs.length) return ''
  const line = (label, get) =>
    `<tr><th scope="row">${label}</th>${cs.map((c) => `<td>${get(c)}</td>`).join('')}</tr>`
  const info = [
    [
      'Published rate',
      (c) => {
        const m = c.m[k],
          b = m?.b[a]
        return b
          ? `<strong class="large">${pct(b[0])}</strong>${plot(b, national.m[k][a])}<small>${bandText(b)}</small>`
          : 'Unavailable'
      },
    ],
    [
      'Rank in group',
      (c) => {
        const r = sorted.find((x) => x.c === c)
        return r.rank ? '#' + r.rank + ' of ' + eligible.length : r.reason
      },
    ],
    ['National rate', () => pct(national.m[k][a])],
    ['Group median', () => pct(mid)],
    [
      'Total sample',
      (c) =>
        c.m[k]
          ? c.m[k].n.toLocaleString() + (c.m[k].n < B.min ? ' (unranked)' : '')
          : 'Unavailable',
    ],
    ['Owner', (c) => esc(c.g)],
    ...[...new Set(['hasIvf', P.treatment])]
      .filter((k) => feeLabels[k])
      .map((k) => [
        'Published ' + feeLabels[k] + ' estimate',
        (c) => {
          const p = price(c, k)
          return `<b>${p.text}</b><small>${feeSource(p)}</small>`
        },
      ]),
    ['Quoted treatment', (c) => esc(treatmentNames.get(work[c.r]?.treatment) || 'Unknown')],
    ['Quoted total', (c) => fmt(total(c))],
    ['Quote checked', (c) => esc(work[c.r]?.date || 'Unknown')],
    ['Specialist', (c) => esc(work[c.r]?.specialist || 'Unknown')],
    ['Experience notes', (c) => esc(work[c.r]?.experience || 'None')],
    ...practice.map(([label, key]) => [label, (c) => pct(c.mix?.[key])]),
  ]
  return `<section class="panel side"><div class="panelhead"><h2>Side by side <span class="count">${cs.length} of 4</span></h2>${btn('clearCmp', 'Clear comparison', 'X', '', 'link')}</div>
<div class="scroll"><table class="sideTable"><thead><tr><th>${esc(measures[k][0])}<small>${measures[k][1][a]} (${measures[k][2]})</small></th>${cs.map((c) => `<td><div class="between">${clinicName(c)}${iconBtn('compare', 'Remove ' + c.name, 'X', c.r)}</div></td>`).join('')}</tr></thead>
<tbody>${info.map(([l, g]) => line(l, g)).join('')}${line('Research', (c) => btn('worksheet', 'Edit details', 'FileText', c.r, 'subtle'))}</tbody></table></div>
<details><summary>Fee breakdown, all ages, services and patient mix</summary><div class="scroll"><table class="sideTable"><thead>${line('Clinic', (c) => esc(c.name))}</thead><tbody>
${moneyParts.map(([key, l]) => line(l, (c) => fmt(work[c.r]?.[key] || null))).join('')}
${[3, 1, 2, 4, 5].map((t) => measures[t][1].map((age, i) => line(measures[t][0] + ', ' + age, (c) => pct(c.m[t]?.b[i][0]) + (c.m[t]?.n < B.min ? ' (small sample)' : ''))).join('')).join('')}
${D.services.map(([key, label]) => line(label, (c) => (c.sv ? (c.sv.includes(key) ? 'Listed' : 'Unlisted') : 'Unknown'))).join('')}
${patientMix.map(([label, key]) => line(label, (c) => pct(c.mix?.[key]))).join('')}</tbody></table></div></details></section>`
}
function benchmark(update = false) {
  if (!cmp.length && ['size', 'owner'].includes(B.peer)) B.peer = 'all'
  const { sorted, eligible } = benchmarkRows(),
    [label, ages, year] = measures[B.metric],
    nat = national.m[B.metric][B.age]
  const vals = eligible.map((c) => c.m[B.metric].b[B.age][0]).sort((a, b) => a - b)
  const shown =
    interval == null
      ? sorted
      : sorted.filter(
          (r) => eligible.includes(r.c) && Math.min(19, Math.floor(r.rate / 5)) === interval,
        )
  const mid = vals.length
    ? (vals[Math.floor((vals.length - 1) / 2)] + vals[Math.floor(vals.length / 2)]) / 2
    : null
  if (!update)
    main.innerHTML =
      title(
        'Benchmark clinics',
        'Compare one outcome at a time. ' + caution,
        btn('benchCsv', 'Export results', 'Download'),
      ) +
      `<section class="panel bcontrols"><div class="fields">
${select(
  'Outcome',
  'B.metric',
  [3, 1, 2, 4, 5].map((k) => [k, measures[k][0]]),
  B.metric,
  'wide',
)}
${select(
  'Age group',
  'B.age',
  ages.map((a, i) => [i, a]),
  B.age,
)}
${select(
  'Compare against',
  'B.peer',
  [
    ['all', 'Australia'],
    ...allStates,
    ['market', 'Filtered directory'],
    ...(cmp.length
      ? [
          ['owner', 'First added clinic’s owner'],
          ['size', 'First added clinic’s size'],
        ]
      : []),
  ],
  B.peer,
)}
${select('Minimum sample', 'B.min', baseOpts, B.min)}</div><div class="between">${picker()}${legend()}</div></section>
<div id="sideSlot"></div>
<section class="panel benchmark"><div class="panelhead"><div id="measureTitle"></div>
${select(
  'Sort by',
  'B.sort',
  [
    ['rate', 'Rank'],
    ['size', 'Sample size'],
    ['name', 'Clinic name'],
  ],
  B.sort,
  'inline',
)}</div>
<div id="benchRows"></div></section>`
  if (update) {
    const age = $('[data-key="B.age"]')
    if (age.options.length !== ages.length)
      age.innerHTML = ages.map((a, i) => opt(i, a, B.age)).join('')
    age.value = String(B.age)
    const peer = $('[data-key="B.peer"]')
    if (cmp.length && !peer.querySelector('[value="owner"]')) {
      peer.add(new Option('First added clinic’s owner', 'owner'))
      peer.add(new Option('First added clinic’s size', 'size'))
    }
    const pickerEl = $('[data-key="add"]')
    if (pickerEl.value) {
      pickerEl.selectedOptions[0].remove()
      pickerEl.value = ''
      if (cmp.length === 4) {
        pickerEl.options[0].text = '4 clinics selected'
        pickerEl.disabled = true
      }
    }
  }
  $('#sideSlot').innerHTML = comparison(sorted, eligible, mid)
  $('#measureTitle').innerHTML =
    `<h2>${label}</h2><p>${ages[B.age]} in ${year}. ${eligible.length} clinics meet the minimum.</p>`
  $('#benchRows').innerHTML = `${distribution(eligible, nat, mid)}
<div class="context row">${interval == null ? (eligible.length ? 'Select a bar to see clinics in that range.' : 'No clinics meet this minimum.') : ''}<span>Close results can change order by chance.</span>${interval == null ? '' : btn('interval', 'Clear ' + interval * 5 + '–' + (interval + 1) * 5 + '% filter', 'X', interval, 'link')}${btn('method', 'How rankings work', 'CircleHelp', '', 'link')}</div>
${
  shown.length
    ? `<table class="btable"><thead><tr><th>Rank</th><th>Clinic</th><th>Rate</th><th>Likely range</th><th>Sample</th><th>Compare</th></tr></thead><tbody>
${shown.map(({ c, band, m, rate, rank, reason }) => `<tr class="${cmp.includes(c.r) ? 'highlight' : ''}"><td>${rank ? '#' + rank : '–'}</td><td>${clinicName(c)}</td><td><strong>${pct(rate)}</strong><small>${reason}</small></td><td>${band ? plot(band, nat) + '<small>' + bandText(band) + '</small>' : ''}</td><td>${m?.n?.toLocaleString() ?? '–'}</td><td><div class="row">${addCompare(c)}${bookmark(c)}</div></td></tr>`).join('')}</tbody></table>`
    : empty(
        'There are no clinics in this group. Try a wider selection.',
        btn('allPeers', 'Use Australia'),
      )
}`
}
function benchCsv() {
  const { sorted } = benchmarkRows(),
    [label, ages, year] = measures[B.metric]
  download('ivf-benchmark', [
    [
      'Clinic',
      'Group',
      'Outcome',
      'Year',
      'Age',
      'Minimum',
      'Rank',
      'Reason unranked',
      'Rate %',
      'Lower %',
      'Upper %',
      'National %',
      'Total sample',
      'Selected',
    ],
    ...sorted.map(({ c, rank, reason, m, band }) => [
      c.name,
      B.peer,
      label,
      year,
      ages[B.age],
      B.min,
      rank,
      reason,
      ...(band || [null, null, null]),
      national.m[B.metric][B.age],
      m?.n,
      cmp.includes(c.r),
    ]),
  ])
}

let interval = null
function distribution(eligible, nat, mid) {
  if (!eligible.length) return ''
  const rate = (c) => c.m[B.metric].b[B.age][0]
  const step = 5,
    end = Math.min(
      100,
      Math.max(50, Math.ceil((Math.max(nat, ...eligible.map(rate)) + 1) / 10) * 10),
    )
  let bins = Array.from({ length: end / step }, () => [])
  for (const c of eligible) bins[Math.min(bins.length - 1, Math.floor(rate(c) / step))].push(c)
  const peak = Math.max(...bins.map((b) => b.length))
  return `<div class="distribution"><div class="distSummary"><div>National rate <b>${pct(nat)}</b></div><div>Group median <b>${pct(mid)}</b></div></div>
<div class="chart"><div class="binrow">${bins
    .map((cs, i) => {
      const description =
        cs.length +
        ' clinic' +
        (cs.length === 1 ? '' : 's') +
        ' at ' +
        i * step +
        '% to ' +
        (i === 19 ? '100%' : 'under ' + (i + 1) * step + '%')
      return `<button data-act="interval" data-id="${i}" aria-pressed="${interval === i}" title="${description}" aria-label="${description}" ${cs.length ? '' : 'disabled'}><span class="column" style="height:${(cs.length / peak) * 78}%"><b>${cs.length || ''}</b></span></button>`
    })
    .join(
      '',
    )}<i class="nationalLine" style="left:${(100 * nat) / end}%"></i></div><div class="labels">${Array.from({ length: end / 10 + 1 }, (_, i) => `<span>${i * 10}%</span>`).join('')}</div></div></div>`
}
