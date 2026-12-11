const treatmentNames = new Map(D.services)
const required = () => [...new Set([P.treatment, ...P.services])]
const near = (c, origin) => {
  if (!origin) return null
  const rad = (x) => (x * Math.PI) / 180
  const [lat, lng] = origin
  return (
    12742 *
    Math.asin(
      Math.sqrt(
        Math.sin(rad(c.lat - lat) / 2) ** 2 +
          Math.cos(rad(lat)) * Math.cos(rad(c.lat)) * Math.sin(rad(c.lng - lng) / 2) ** 2,
      ),
    )
  )
}
const km = (n) => (n == null ? '' : n < 1 ? '<1 km' : Math.round(n) + ' km')
const outcomeNames = {
  3: 'Births per attempt',
  2: 'Births per first-ever retrieval',
  1: 'Births per complete cycle',
}
function outcome(k) {
  // Both retrieval measures combine the two older bands into 35–42.
  const [name, ages, year] = measures[k]
  const i = ages.length === ageBands.length ? +P.age : Math.min(+P.age, 1)
  return { k, i, name, age: ages[i], year }
}
function scenario() {
  if (
    !['hasIcsi', 'hasIvf'].includes(P.treatment) ||
    !['0', '1', '2'].includes(P.age) ||
    required().some((k) =>
      ['hasEggDonation', 'hasSpermDonation', 'hasSurrogacy', 'hasCryoEggs'].includes(k),
    )
  )
    return null
  return outcome(P.metric)
}
function additionalOutcome(primary) {
  if (!primary) return null
  const retrieval = { first: 2, repeat: 1 }[P.prior]
  if (retrieval && retrieval !== primary.k) return outcome(retrieval)
  return primary.k !== 3 ? outcome(3) : null
}
function outcomeContext(c, extra) {
  if (!extra) return ''
  const m = c.m[extra.k],
    band = m?.b[extra.i]
  const label = extra.name + ', ' + extra.age.toLowerCase() + ' (' + extra.year + ')'
  const detail = band
    ? `<strong>${pct(band[0])}</strong><small>Likely range ${bandText(band)}. Total sample ${m.n} across ages.${m.n < 100 ? ' Small sample.' : ''}</small>`
    : '<small>No published figure for this measure.</small>'
  return `<div class="outcomeContext"><span>${label}</span>${detail}</div>`
}
function questions(c) {
  let q = []
  if (!c.sv || !required().every((s) => c.sv.includes(s)))
    q.push('Which of the requested services can I access at this location?')
  if (total(c) == null || work[c.r]?.treatment !== P.treatment)
    q.push(
      'Can I have a written estimate including medication, hospital fees, storage and any rebates?',
    )
  if (P.prior === 'repeat') q.push('Who would review the previous cycle, and what might change?')
  const s = scenario()
  if (!s || !c.m[s.k] || c.m[s.k].n < 100)
    q.push('What recent results can you share for this treatment and age group?')
  else q.push('Which patients and treatments are included in the published results?')
  q.push('Who will contact me between appointments, and can I see the same clinician throughout?')
  return q
}
function patient() {
  main.innerHTML =
    title(
      'Patient perspective',
      'Try a hypothetical search. Change the priorities to see which clinics move up the list.',
      btn('resetP', 'Start over', 'RotateCcw'),
    ) +
    `<div class="scenario"><section class="panel setup"><h2>Search preferences</h2>
<div class="fields"><label class="field">Postcode<input id="pc" inputmode="numeric" maxlength="4" placeholder="e.g. 2153" value="${esc(P.pc)}"></label>
${select('Within', 'P.radius', [['', 'Any distance'], ...['10', '25', '50', '100', '250', '500'].map((r) => [r, r + ' km'])], P.radius)}
${select('Age group', 'P.age', [['', 'Choose age'], ...ageBands.map((a, i) => [i, a]), ['3', '43 or over']], P.age)}
${select('Treatment', 'P.treatment', D.services, P.treatment, 'wide')}
${select(
  'IVF history',
  'P.prior',
  [
    ['', 'Unspecified'],
    ['first', 'First IVF cycle'],
    ['repeat', 'Previous IVF cycle'],
  ],
  P.prior,
  'wide',
)}
<small class="wide historyHint">IVF history adds context to each result. It leaves the ranking unchanged.</small>
<label class="field wide">Cycle budget (AUD)<input id="budget" type="number" min="0" step="any" placeholder="Optional" value="${esc(P.budget)}"></label></div>
<details ${P.services.length ? 'open' : ''}><summary>Other required services (${P.services.length})</summary>${services(P.services, 'psvc')}</details>
<p>Distances are straight lines from an approximate postcode centre. This search clears on reload.</p></section>
<section class="results"><div class="between"><h2 id="resultCount">Matching clinics</h2>
<div class="row resultControls">
${select(
  'Outcome',
  'P.metric',
  [3, 2, 1].map((k) => [k, outcomeNames[k]]),
  P.metric,
  'inline',
)}
${select(
  'Rank by',
  'P.order',
  [
    ['rate', 'Outcome rank'],
    ['distance', 'Nearest'],
    ['cost', 'Lowest estimate'],
    ['name', 'Clinic name'],
  ],
  P.order,
  'inline',
)}</div></div><div id="matches"></div></section></div>`
  patientResults()
}
function patientResults() {
  const origin = postcodes[P.pc],
    s = scenario(),
    extra = additionalOutcome(s)
  $('[data-key="P.metric"]').disabled = !s
  const out = $('#matches')
  if ((P.pc && !origin) || (P.budget !== '' && Number(P.budget) < 0)) {
    $('#resultCount').textContent = 'Check your search'
    out.innerHTML = empty(
      P.pc && !origin
        ? 'Enter a listed four-digit Australian postcode or clear the field.'
        : 'Enter a budget of zero or more.',
    )
    return
  }
  let unknown = 0
  const matches = rows
    .map((c) => ({
      c,
      distance: near(c, origin),
      fee: price(c, P.treatment, true),
      rate: s && c.m[s.k]?.n >= 100 ? c.m[s.k].b[s.i][0] : null,
    }))
    .filter(({ c, distance, fee }) => {
      if (
        (origin && P.radius && distance > +P.radius) ||
        (P.budget !== '' && fee.low != null && fee.low > Number(P.budget))
      )
        return false
      if (!c.sv) {
        unknown++
        return false
      }
      return required().every((k) => c.sv.includes(k))
    })
  const metric = P.order
  const score = (r) =>
    ({
      rate: r.rate,
      distance: r.distance == null ? null : -r.distance,
      cost: r.fee.low == null ? null : -r.fee.low,
    })[metric]
  const ranks = ranksFor(matches, score)
  matches.sort(
    (a, b) => (score(b) ?? -Infinity) - (score(a) ?? -Infinity) || a.c.name.localeCompare(b.c.name),
  )
  $('#resultCount').textContent =
    matches.length + ' service match' + (matches.length === 1 ? '' : 'es')
  const explain = []
  if (metric === 'rate') {
    if (!s)
      explain.push('No matching age-specific outcome for this search. Results are alphabetical.')
    else
      explain.push(
        'Highest rate first. Ranks require at least 100 observations across ages and two eligible clinics.',
      )
  }
  if (metric === 'distance' && !origin) explain.push('Enter a postcode for distance ranking.')
  if (metric === 'cost')
    explain.push(
      'Lowest estimate first, using the lower end of each range. Check inclusions before comparing.',
    )
  if (P.budget !== '')
    explain.push('Unknown prices and ranges that overlap your budget remain visible.')
  if (unknown)
    explain.push(
      unknown +
        (unknown === 1 ? ' site omitted' : ' sites omitted') +
        ' because services are unknown.',
    )
  if (s) {
    explain.unshift(`${s.name}, ${s.age.toLowerCase()} (${s.year}).`)
    if (s.k !== 3 && s.i === 1) explain.push('Retrieval results combine ages 35–42.')
    if (s.k === 1 || extra?.k === 1)
      explain.push('Complete cycles include both first-time and returning patients.')
    explain.push(caution)
  }
  out.innerHTML = `<p class="explain">${explain.join(' ')}</p><details class="feeHelp"><summary>How to read the fees</summary><p>${feeNotice()} We exclude older 2025 figures from price ranking and budget filters.</p></details>`
  if (!matches.length) {
    out.innerHTML += empty(
      'No clinic meets all these criteria. Widen the radius or remove a service.',
      btn('resetP', 'Clear search'),
    )
    return
  }
  out.innerHTML += matches
    .map((r) => {
      const { c, distance, fee } = r
      const m = s && c.m[s.k],
        band = m?.b[s.i],
        nat = s && national.m[s.k][s.i]
      const note =
        fee.low == null || fee.high == null || fee.high > +P.budget
          ? 'Verify cost'
          : 'Estimate within budget'
      return `<article class="panel result"><div class="between"><div class="row">${ranks.has(r) ? `<span class="rank">#${ranks.get(r)}</span>` : ''}${clinicName(c)}</div><div class="row">${addCompare(c)}${bookmark(c)}</div></div>
<p class="match">${I('Check')} Lists ${required()
        .map((k) => esc(treatmentNames.get(k)))
        .join(
          ', ',
        )}${distance != null ? ' • ' + esc(km(distance)) + ' away' : ''}${P.budget !== '' ? ' • ' + note : ''}</p>
<div class="facts"><div>${fee.own ? 'Saved quote' : 'Out-of-pocket estimate'}<b>${fee.text}</b><small>${feeSource(fee)}</small></div>${s ? `<div>${outcomeNames[s.k]}<b>${pct(band?.[0])}</b><small>${s.age} (${s.year})</small>${!band ? '<small>No published figure for this measure.</small>' : m.n < 100 ? '<small>Small sample</small>' : ''}</div>` : ''}</div>
${fee.source ? `<small class="feeNote">${esc(fee.source.note)}</small>` : ''}
${band ? `<div class="patientplot">${plot(band, nat)}<small>Likely range ${bandText(band)}. National ${pct(nat)}. Total sample ${m.n} across ages.${m.n < 100 ? ' Small sample.' : ''}</small></div>` : ''}
${outcomeContext(c, extra)}
<div class="between actions">${btn('questions', 'Questions to ask', 'ClipboardList', c.r, 'link')}${btn('worksheet', 'Review quote', 'FileText', c.r, 'subtle')}</div></article>`
    })
    .join('')
}
