let matrix = false,
  more = false
const stateNames = {
  NSW: 'New South Wales',
  VIC: 'Victoria',
  QLD: 'Queensland',
  SA: 'South Australia',
  WA: 'Western Australia',
  TAS: 'Tasmania',
  NT: 'Northern Territory',
  ACT: 'Australian Capital Territory',
}
function atlas() {
  const places = {
    WA: [166, 151],
    NT: [260, 94],
    SA: [265, 196],
    QLD: [352, 130],
    NSW: [351, 202],
    VIC: [295, 281, 348, 252],
    ACT: [474, 247, 390, 237],
    TAS: [455, 303, 378, 292],
  }
  const counts = Object.fromEntries(
    allStates.map((st) => [
      st,
      rows.filter((c) => c.st === st && (!M.g || group(c) === M.g)).length,
    ]),
  )
  const pins = rows.filter((c) => !M.g || group(c) === M.g)
  return `<div class="geo">
<svg viewBox="0 0 560 324" aria-hidden="true">
${allStates.map((st) => `<path class="land ${M.st === st ? 'selected' : ''}" d="${states[st]}" style="--shade:${counts[st] / Math.max(...Object.values(counts))}" data-act="state" data-id="${st}"/>`).join('')}
${pins.map((c) => `<circle cx="${(c.lng - 113) * 8.3 + 91}" cy="${(-c.lat - 10) * 8.85 + 13}" r="3.7" class="pin" opacity="${!M.st || M.st === c.st ? 1 : 0.28}"/>`).join('')}
${Object.values(places)
  .map(([x, y, x2, y2]) => (x2 ? `<path class="leader" d="M${x},${y} L${x2},${y2}"/>` : ''))
  .join('')}</svg>
${allStates.map((st) => `<button data-act="state" data-id="${st}" title="${stateNames[st]}" aria-pressed="${M.st === st}" style="left:${places[st][0] / 5.6}%;top:${places[st][1] / 3.24}%">${st} <b>${counts[st]}</b></button>`).join('')}</div>`
}
function ownership() {
  const scope = rows.filter((c) => !M.st || c.st === M.st)
  const gs = groups
    .map((g, i) => ({ g, i, n: scope.filter((c) => group(c) === g).length }))
    .sort((a, b) => b.n - a.n)
  return `<div class="bars">${gs.map(({ g, i, n }) => `<button aria-pressed="${M.g === g}" class="group plain" data-act="owner" data-id="${esc(g)}" style="--inkbar:${colours[i]}"><span>${esc(g)}</span><i><b style="width:${(n / gs[0].n) * 100}%"></b></i><strong>${n}</strong><small>${Math.round((100 * n) / scope.length)}%</small></button>`).join('')}</div>`
}
function crossTab() {
  return `<div class="scroll"><table class="matrix"><thead><tr><th>Owner</th>${allStates.map((s) => `<th>${s}</th>`).join('')}</tr></thead><tbody>${groups
    .map(
      (g) =>
        `<tr><td>${esc(g)}</td>${allStates
          .map((s) => {
            const n = rows.filter((c) => c.st === s && group(c) === g).length
            return `<td><button data-act="cell" data-id="${esc(g)}|${s}" aria-label="${esc(g)}, ${s}, ${n} sites" ${!n ? 'disabled' : ''} style="--strength:${Math.min(n * 9, 38)}%">${n || '·'}</button></td>`
          })
          .join('')}</tr>`,
    )
    .join('')}</tbody></table></div>`
}
const marketSorts = {
  name: 'Clinic',
  g: 'Owner',
  vol: 'Cycles per year',
  rate: 'Outcome rank',
  est: 'Year opened',
  services: 'Services',
  older: 'Age 40+',
}
function marketRows() {
  const cs = rows.filter(
    (c) =>
      (!M.st || M.st === c.st) &&
      (!M.g || M.g === group(c)) &&
      match(c, M.q) &&
      (!M.model || c.model === M.model) &&
      (!M.vol || c.vol === M.vol) &&
      (!M.result || (M.result === 'yes') === !!c.m[3]) &&
      (!M.saved || !!list[c.r]) &&
      (!M.svc.length || M.svc.every((k) => c.sv?.includes(k))),
  )
  const get = (c) =>
    ({
      rate: marketRate(c),
      vol: c.vr,
      services: c.sv?.length,
      older: c.mix?.age4044 == null ? null : c.mix.age4044 + (c.mix.ageOver44 || 0),
    })[M.sort] ?? (M.sort === 'vol' ? null : c[M.sort])
  return cs.sort((a, b) => {
    let x = get(a),
      y = get(b)
    return x == null
      ? y == null
        ? 0
        : 1
      : y == null
        ? -1
        : M.dir * (typeof x === 'string' ? x.localeCompare(y) : x - y)
  })
}
function marketRate(c) {
  return c.m[3]?.n >= M.min ? c.m[3].b[M.age][0] : null
}
function market() {
  main.innerHTML =
    title(
      'Australian IVF clinics',
      `${rows.length} sites across 8 states and territories. Select a region or owner to explore the directory.`,
      btn('export', 'Export CSV', 'Download'),
    ) +
    `<div class="overview"></div>
<section class="panel directory" id="directory"><div class="panelhead"><h2>Clinic directory <span class="count" id="count"></span></h2>
<div class="row tools"><label class="search">${I('Search')}<input aria-label="Search clinics" placeholder="Clinic, suburb or postcode" id="query" value="${esc(M.q)}"></label>
${btn('more', 'Filters', 'SlidersHorizontal', '', more ? 'active' : '')}
${select(
  'Age',
  'M.age',
  ageBands.map((a, i) => [i, a]),
  M.age,
  'inline',
)}</div></div>
${
  more
    ? `<div class="more"><div class="fields">${select('Region', 'M.st', [['', 'All regions'], ...allStates], M.st)}${select('Owner', 'M.g', [['', 'All owners'], ...groups], M.g)}
${select('Model', 'M.model', [['', 'All models'], ...new Set(rows.map((c) => c.model))], M.model)}
${select('Cycles a year', 'M.vol', [['', 'All volumes'], '0-250', '250-500', '500-1000', '1000-2500', '>2500'], M.vol)}
${select(
  'Births per attempt',
  'M.result',
  [
    ['', 'All clinics'],
    ['yes', 'Published'],
    ['no', 'Unavailable'],
  ],
  M.result,
)}
${select('Rank minimum', 'M.min', baseOpts, M.min)}
${select(
  'Shortlist',
  'M.saved',
  [
    ['', 'All clinics'],
    ['1', 'Saved only'],
  ],
  M.saved,
)}</div>
<h3>Must list all selected services</h3>${services(M.svc, 'msvc')}<p>${minNote}</p></div>`
    : ''
}
<div class="context row"><div id="marketInfo" class="row"></div>${select('Sort by', 'M.sort', Object.entries(marketSorts), M.sort, 'inline')}${iconBtn('direction', 'Reverse order', M.dir === 1 ? 'ArrowUp' : 'ArrowDown', '')}</div><div id="directoryRows"></div></section>`
  refreshMarket()
}
function refreshMarket() {
  $('.overview').innerHTML =
    `<section class="panel map"><div class="panelhead"><h2>Clinic locations</h2>${M.st || M.g ? btn('unmap', 'Clear selection', 'RotateCcw', '', 'link') : '<span class="mapkey"><i></i>Clinic site</span>'}</div>${atlas()}</section>
<section class="panel ownership"><div class="panelhead"><h2>Ownership${M.st && !matrix ? ' in ' + M.st : ''}</h2>${btn('matrix', matrix ? 'Show bars' : 'By state', matrix ? 'ChartBar' : 'Table2', '', 'subtle')}</div>${matrix ? crossTab() : ownership()}</section>`
  marketTable()
}
function marketTable() {
  const cs = marketRows()
  $('#count').textContent = cs.length
  const sortHead = (k) =>
    `<th><button class="plain" data-act="sort" data-id="${k}">${marketSorts[k]}${I(M.sort === k ? (M.dir === 1 ? 'ArrowUp' : 'ArrowDown') : 'ArrowUpDown')}</button></th>`
  let filtered = Object.keys(marketDefaults()).some(
    (k) =>
      !['sort', 'dir', 'age', 'min'].includes(k) && String(M[k]) !== String(marketDefaults()[k]),
  )
  const ranks = ranksFor(cs, marketRate)
  $('#directory [data-act="direction"]').innerHTML = I(M.dir === 1 ? 'ArrowUp' : 'ArrowDown')
  $('#directory [data-act="more"]').classList.toggle(
    'filtered',
    Boolean(M.svc.length || M.vol || M.model || M.result || M.saved),
  )
  $('[data-key="M.sort"]').value = M.sort
  $('#marketInfo').innerHTML = `${[M.st, M.g, M.model, M.vol]
    .filter(Boolean)
    .map((x) => `<b>${esc(x)}</b>`)
    .join('')}${filtered ? btn('reset', 'Clear filters', 'RotateCcw', '', 'link') : ''}
<span>Births per attempt, ${ageBands[M.age].toLowerCase()} (${years.measure3Year}). National rate ${pct(national.m[3][M.age])}. Ranks use the filtered clinics.</span>`
  $('#directoryRows').innerHTML = `${
    cs.length
      ? `<table class="directoryTable"><thead><tr>${sortHead('name')}${sortHead('g')}${sortHead('vol')}<th>IVF estimate</th>${sortHead('rate')}<th>Compare</th></tr></thead>
<tbody>${cs
          .map((c) => {
            let m = c.m[3],
              b = m?.b[M.age]
            const extra = {
              est: 'Opened ' + (c.est || 'year unknown'),
              services: c.sv ? c.sv.length + ' services' : 'Services unknown',
              older:
                'Age 40+ ' +
                pct(c.mix?.age4044 == null ? null : c.mix.age4044 + (c.mix.ageOver44 || 0)),
            }[M.sort]
            return `<tr><td><div class="rankName">${ranks.has(c) ? `<span class="rank">#${ranks.get(c)}</span>` : ''}${clinicName(c)}</div>${extra ? '<small>' + extra + '</small>' : ''}</td><td>${dot(c)}${esc(c.g)}</td><td>${esc(c.vol || 'Unknown')}</td><td class="feeCell"><span>${price(c).text}</span><small>${price(c).label || ''}</small></td><td><div class="value">${b ? pct(b[0]) : 'Unavailable'}${b && m.n >= M.min ? plot(b, national.m[3][M.age]) : b ? '<small>Small sample</small>' : ''}</div></td><td><div class="row">${addCompare(c)}${bookmark(c)}${iconBtn('profile', 'Open ' + c.name, 'ChevronRight', c.r)}</div></td></tr>`
          })
          .join('')}</tbody></table>`
      : empty('No clinics match your filters.', btn('reset', 'Clear filters'))
  }`
}
