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
function scenario() {
  if (
    !['hasIcsi', 'hasIvf'].includes(P.treatment) ||
    !['0', '1', '2'].includes(P.age) ||
    required().some((k) =>
      ['hasEggDonation', 'hasSpermDonation', 'hasSurrogacy', 'hasCryoEggs'].includes(k),
    )
  )
    return null
  const k = P.prior === 'first' ? 2 : P.prior === 'repeat' ? 1 : 3
  return { k, i: k === 3 ? +P.age : Math.min(+P.age, 1) }
}
function questions(c) {
  let q = []
  if (!c.sv || !required().every((s) => c.sv.includes(s)))
    q.push('Which of the requested services can I access at this location?')
  if (total(c) == null || work[c.r]?.treatment !== P.treatment)
    q.push(
      'Can I have a written estimate including medication, hospital fees, storage and any rebates?',
    )
  if (days(c) == null || work[c.r]?.treatment !== P.treatment)
    q.push('When could I see a specialist and when could treatment start?')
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
<label class="field wide">Maximum out-of-pocket cost (AUD)<input id="budget" type="number" min="0" step="any" placeholder="Optional" value="${esc(P.budget)}"></label></div>
<details ${P.services.length ? 'open' : ''}><summary>Other required services (${P.services.length})</summary>${services(P.services, 'psvc')}</details>
<p>Distances are straight lines from an approximate postcode centre. This search clears on reload.</p></section>
<section class="results"><div class="between"><h2 id="resultCount">Matching clinics</h2>
${select(
  'Rank by',
  'P.order',
  [
    ['distance', 'Nearest'],
    ['cost', 'Lowest quote'],
    ['wait', 'Earliest visit'],
    ['name', 'Clinic name'],
  ],
  P.order,
  'inline',
)}</div><div id="matches"></div></section></div>`
  patientResults()
}
function patientResults() {
  const origin = postcodes[P.pc],
    s = scenario()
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
      cost: work[c.r]?.treatment === P.treatment ? total(c) : null,
      wait: work[c.r]?.treatment === P.treatment ? days(c) : null,
    }))
    .filter(({ c, distance, cost }) => {
      if (
        (origin && P.radius && distance > +P.radius) ||
        (P.budget !== '' && cost != null && cost > Number(P.budget))
      )
        return false
      if (!c.sv) {
        unknown++
        return false
      }
      return required().every((k) => c.sv.includes(k))
    })
  const metric = P.order,
    sortLabel = { distance: 'distance', cost: 'quoted total', wait: 'wait time' }
  matches.sort(
    (a, b) =>
      (P.budget !== '' ? Number(a.cost == null) - Number(b.cost == null) : 0) ||
      (a[metric] ?? Infinity) - (b[metric] ?? Infinity) ||
      a.c.name.localeCompare(b.c.name),
  )
  const ranking = metric !== 'name' && matches.some((r) => r[metric] != null)
  $('#resultCount').textContent =
    matches.length + ' service match' + (matches.length === 1 ? '' : 'es')
  out.innerHTML = `<p class="explain">${metric === 'distance' && !origin ? 'Enter a postcode to rank by distance. ' : metric !== 'name' && !ranking ? 'Add ' + sortLabel[metric] + ' details to a clinic profile to rank these results. ' : ''}${!ranking ? 'Clinics appear in alphabetical order. ' : ''}${P.budget !== '' ? 'Confirmed quotes within budget come first. Check unknown prices with the clinic. ' : ''}${unknown ? unknown + (unknown === 1 ? ' site omitted' : ' sites omitted') + ' because services are unknown. ' : ''}${s ? measures[s.k][0] + ', ' + measures[s.k][1][s.i].toLowerCase() + ' (' + measures[s.k][2] + '). These are clinic-wide figures. ' + caution : 'Choose an age and IVF or ICSI to see general IVF outcomes where available. No matching outcome is inferred for other services or ages 43 and over.'}</p>`
  if (!matches.length) {
    out.innerHTML += empty(
      'No clinic meets all these criteria. Widen the radius or remove a service.',
      btn('resetP', 'Clear search'),
    )
    return
  }
  out.innerHTML += matches
    .map(({ c, distance, cost, wait: w }, idx) => {
      const m = s && c.m[s.k],
        band = m?.b[s.i],
        nat = s && national.m[s.k][s.i]
      return `<article class="panel result"><div class="between"><div class="row">${ranking && matches[idx][metric] != null ? `<span class="rank">${1 + matches.slice(0, idx).filter((r) => r[metric] != null && (r[metric] !== matches[idx][metric] || (P.budget !== '' && (r.cost == null) !== (cost == null)))).length}</span>` : ''}${clinicName(c)}</div><div class="row">${addCompare(c)}${bookmark(c)}</div></div>
<p class="match">${I('Check')} Lists ${required()
        .map((k) => esc(treatmentNames.get(k)))
        .join(
          ', ',
        )}${distance != null ? ' • ' + esc(km(distance)) + ' away' : ''}${P.budget !== '' ? (cost == null ? ' • Verify cost' : ' • Within budget') : ''}</p>
<div class="facts"><div>Out of pocket<b>${fmt(cost)}</b></div><div>First appointment<b>${w == null ? 'Unknown' : wait(c)}</b></div>${s ? `<div>Published rate<b>${pct(band?.[0])}</b></div>` : ''}</div>
${band ? `<div class="patientplot">${plot(band, nat)}<small>Likely range ${bandText(band)}. National ${pct(nat)}. Total sample ${m.n} across ages.${m.n < 100 ? ' Small sample.' : ''}</small></div>` : ''}
<div class="between actions">${btn('questions', 'Questions to ask', 'ClipboardList', c.r, 'link')}${btn('worksheet', 'Review quote', 'FileText', c.r, 'subtle')}</div></article>`
    })
    .join('')
}
