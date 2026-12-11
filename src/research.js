function panel(title, html) {
  sheet.innerHTML = `<div class="sheetTop"><h2 id="sheetTitle">${esc(title)}</h2>${iconBtn('close', 'Close', 'X', '')}</div><div class="sheetBody">${html}</div>`
  if (!sheet.open) sheet.showModal()
  sheet.scrollTop = 0
}
function about() {
  panel(
    'About IVF Atlas',
    `<h3>Independent research prototype</h3>
<p>Jody and Antony use this tool to study the Australian IVF market and test ways to compare clinics. The project is independent of PrepairIT. We may take the idea to UNSW for discussion. UNSW has no role in this prototype and has not endorsed it.</p>
<h3>Access and notes</h3><p>Anyone with the link can open this site. We ask search engines to leave it out of results. Use fictional scenarios and keep identifying health details out of the notes. This browser stores your shortlist and worksheets. A shared shortlist contains clinic selections and statuses. Notes are optional. Worksheets stay here.</p>
<h3>Where the figures come from</h3><p>We downloaded the clinic data on 11 December 2026 from ${webLink('https://yourivfsuccess.com.au/clinics', 'YourIVFSuccess')}, run by UNSW's National Perinatal Epidemiology and Statistics Unit using ANZARD data. Clinics report their services. Check availability with each site. Review ${webLink('https://yourivfsuccess.com.au/terms', 'UNSW’s terms')} and confirm written permission for reuse and distribution.</p>
<p>Births per attempt and per embryo use ${years.measure3Year} data. Retrieval measures follow eggs collected in ${years.measure1Year1} through transfers in ${years.measure1Year2}. Pregnancies and practice figures use ${years.measure5Year} data.</p>
<h3>Fees</h3><p>${feeNotice()} We found IVF estimates for ${schedules.size} of ${rows.length} sites, including group schedules. Check the linked source and ask the clinic about extras. Estimates dated 2025 are shown for reference only.</p>
<h3>Reading the charts</h3>${legend()}<p>The dot is the published rate. The bar shows the source's lower and upper bounds. A wide bar means more uncertainty. The national rate uses patient data. The group median gives each clinic equal weight.</p>
<p>Rank counts how many eligible sites reported a higher rate, plus one. Ties share a rank. ${minNote} ${caution} Discuss treatment with a qualified clinician.</p>
<h3>Ownership and fees</h3><p>${D.ownersNote}</p><p>We count clinic locations. A group’s share of sites can differ from its share of patients. The model label gives no guarantee about price.</p>
<h3>Map and software</h3><p>State outlines adapted from ${webLink('https://www.naturalearthdata.com/', 'Natural Earth')}. Approximate postcode centres use median coordinates from ${webLink('https://www.geonames.org/', 'GeoNames')} under ${webLink('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}. Icons by Lucide. Type set in Plus Jakarta Sans and Public Sans.</p>

`,
  )
}
function profile(c) {
  sheet.dataset.clinic = c.r
  const m = c.own
  panel(
    c.name,
    `<p>${esc(c.a)}, ${locationText(c)}</p>
<div class="row">${bookmark(c)}${btn('bench', 'Benchmark', 'ChartColumn', c.r, 'primary')}${btn('compare', cmp.includes(c.r) ? 'Remove comparison' : 'Compare', cmp.includes(c.r) ? 'Minus' : 'Plus', c.r)}</div>
<section><h3>Clinic details</h3><p>${dot(c)}${esc(c.g)}. ${esc(c.model)}. ${c.est ? 'Opened in ' + c.est + '.' : ''} ${c.vol ? esc(c.vol) + ' cycles a year.' : 'Annual cycles unavailable.'}</p>
${m ? `<p>${esc(m.note)} ${webLink(m.src, 'Ownership source')} (${esc(m.conf)} confidence)</p>` : ''}
<div class="row">${webLink(c.web, 'Clinic website')}${webLink('https://yourivfsuccess.com.au/clinics/' + c.r, 'YourIVFSuccess')}</div>
<h3>Listed services</h3><p>${c.sv?.map((k) => esc(treatmentNames.get(k))).join(', ') || 'No service list published.'}</p></section>
<section><h3>Published out-of-pocket fees</h3>${feeGuide(c)}${total(c) != null ? '<p>Your ' + esc(treatmentNames.get(work[c.r].treatment)) + ' quote is ' + fmt(total(c)) + '.</p>' : ''}<div class="row">${btn('worksheet', 'Quote and notes', 'FileText', c.r)}${btn('questions', 'Questions to ask', 'ClipboardList', c.r)}</div></section>
<section><h3>Nearby alternatives</h3><p>Nearest sites that list ${esc(treatmentNames.get(P.treatment))} and any other selected services.</p>
${
  rows
    .filter((r) => r !== c && required().every((k) => r.sv?.includes(k)))
    .map((r) => [r, near(r, [c.lat, c.lng])])
    .sort((a, b) => a[1] - b[1])
    .slice(0, 3)
    .map(
      ([r, d]) =>
        `<div class="between neighbour">${clinicName(r)}<div class="row">${esc(km(d))}${addCompare(r)}</div></div>`,
    )
    .join('') || '<p>None with all the selected services.</p>'
}</section>
<section><h3>Reported outcomes</h3>${legend()}<p>${caution} Sample sizes cover all ages for each measure.</p>
${[3, 1, 2, 4, 5]
  .map((k) => {
    let m = c.m[k]
    return `<h4>${measures[k][0]} (${measures[k][2]})</h4>${m ? `<small>Total sample ${m.n.toLocaleString()}</small>` + m.b.map((b, i) => `<div class="measure"><div>${measures[k][1][i]}<b>${pct(b[0])}</b></div><div>${plot(b, national.m[k][i])}<small>${bandText(b)}. National ${pct(national.m[k][i])}</small></div></div>`).join('') : '<small>Unavailable</small>'}`
  })
  .join('')}</section>
${[
  ['Practice', practice],
  ['Patient mix', patientMix],
]
  .map(
    ([h, items]) =>
      `<section><h3>${h} (${years.profileStatsYear})</h3><table><thead><tr><th>Measure</th><th>Clinic</th><th>National</th></tr></thead><tbody>${items.map(([l, k]) => `<tr><td>${l}</td><td>${pct(c.mix?.[k])}</td><td>${pct(national.mix[k])}</td></tr>`).join('')}</tbody></table></section>`,
  )
  .join('')}`,
  )
}
function worksheet(c) {
  const w = work[c.r] || {}
  panel(
    c.name,
    `<h3>Published out-of-pocket fees</h3>${feeGuide(c)}<form id="worksheet" data-id="${c.r}"><h3>Compare a single cycle (AUD)</h3>
${select('Quoted treatment', 'quoteTreatment', D.services, w.treatment || P.treatment, 'quoteTreatment').replace('data-key="quoteTreatment"', 'name="treatment"')}
<p>Enter out-of-pocket amounts for the same treatment at each clinic. Use 0 for an included item. Leave an unknown fee blank.</p>
${moneyParts.map(([k, l]) => `<label class="fee">${l}<input type="number" step="0.01" min="0" name="${k}" value="${esc(w[k])}" placeholder="Unknown"></label>`).join('')}
<div class="between ruler">Estimated total <strong id="sum">${fmt(total(c))}</strong></div>
<div class="fields">
<label class="field">Date checked<input type="date" name="date" value="${esc(w.date)}"></label>
<label class="field wide">Specialist or team<input name="specialist" maxlength="150" value="${esc(w.specialist)}"></label>
<label class="field wide">Experience and quote source<textarea name="experience" maxlength="2000" placeholder="Communication, continuity of care, fee exclusions">${esc(w.experience)}</textarea></label></div>
<p>Stored in this browser. Leave out personal health information. Saving also adds this clinic to the shortlist.</p>
<div class="row"><button class="primary">Save details</button>${work[c.r] ? '<button type="button" data-act="erase" data-id="' + c.r + '">Delete worksheet</button>' : ''}</div></form>`,
  )
}
const encode = (s) =>
  btoa(unescape(encodeURIComponent(s)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
function importLink() {
  try {
    const p = JSON.parse(
      decodeURIComponent(
        escape(atob(location.hash.slice(11).replace(/-/g, '+').replace(/_/g, '/'))),
      ),
    )
    const clean = {}
    for (const [id, v] of Object.entries(p.list))
      if (byId.has(id) && Object.hasOwn(status, v.s))
        clean[id] = { s: v.s, n: String(v.n || '').slice(0, 4000), t: Number(v.t) || 0 }
    incoming = { list: clean, from: String(p.from || 'Shared').slice(0, 60) }
  } catch {
    incoming = { bad: true }
  }
}
function makeLink() {
  const entries = Object.fromEntries(
    marked().map((c) => [c.r, { ...list[c.r], n: $('#includeNotes').checked ? list[c.r].n : '' }]),
  )
  return (
    location.href.split('#')[0] +
    '#shortlist=' +
    encode(JSON.stringify({ v: 1, list: entries, from: $('#author').value }))
  )
}
async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value)
    toast('Copied to clipboard')
  } catch {
    panel('Copy manually', `<textarea id="copyValue" readonly>${esc(value)}</textarea>`)
    $('#copyValue').select()
  }
}
function shortlist() {
  const cs = marked()
  main.innerHTML =
    title(
      'Research shortlist',
      'Your notes and quotes stay in this browser. Leave personal health information out of the research.',
      cs.length
        ? btn('slCsv', 'Export CSV', 'Download') +
            btn('share', 'Share list', 'Share2', '', 'primary')
        : '',
    ) +
    (incoming
      ? `<div class="panel notice">${incoming.bad ? 'This link is incomplete.' : `<p>${esc(incoming.from)} sent ${Object.keys(incoming.list).length} clinics. Merge keeps the newer status and preserves your notes when the sender left them out. Replace overwrites your list.</p>${btn('merge', 'Merge lists')}${btn('replace', 'Replace list')}`}${btn('dismiss', 'Dismiss')}</div>`
      : '') +
    (cs.length
      ? `<div class="row shorttools">${btn('compareSaved', 'Compare ' + Math.min(4, cs.length) + (cs.length > 4 ? ' most recent' : ' saved'), 'Scale')}${btn('copyList', 'Copy as text', 'Copy')}<p>Use the plus buttons to pick up to four clinics.</p></div>` +
        cs
          .sort((a, b) => list[b.r].t - list[a.r].t)
          .map(
            (
              c,
            ) => `<article class="panel note"><div><div class="row">${clinicName(c)}${addCompare(c)}${bookmark(c)}</div>
<p>${esc(c.g)}. IVF estimate ${price(c).text}. ${total(c) != null ? 'Saved quote ' + fmt(total(c)) + '.' : ''}</p>
<div class="row">${btn('worksheet', 'Quote and notes', 'FileText', c.r, 'subtle')}${btn('bench', 'Benchmark', 'ChartColumn', c.r, 'link')}</div></div>
<div>${select('Status', 'status.' + c.r, Object.entries(status), list[c.r].s, 'inline')}
<textarea aria-label="Notes for ${esc(c.name)}" maxlength="4000" data-note="${c.r}" placeholder="Research notes and next steps">${esc(list[c.r].n)}</textarea></div></article>`,
          )
          .join('')
      : empty(
          'Use the bookmark beside a clinic to save it here.',
          '<a href="#market">Browse clinics</a>',
        ))
}
