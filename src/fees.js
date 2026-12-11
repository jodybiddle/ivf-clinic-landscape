// Prices are clinic estimates for one cycle. Don't infer a total for missing services.
const schedules = new Map(fees.schedules.flatMap((f) => f.ids.map((id) => [id, f])))
const feeLabels = {
  hasIvf: 'IVF',
  hasIcsi: 'IVF with ICSI',
  hasIui: 'IUI',
  hasCryoEggs: 'Elective egg freezing',
}
const checkedOn = new Date(fees.checked + 'T00:00:00Z').toLocaleDateString('en-AU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
function price(c, treatment = 'hasIvf', useQuote = false) {
  const quote = useQuote && work[c.r]?.treatment === treatment ? total(c) : null
  if (quote != null)
    return { text: fmt(quote), low: quote, high: quote, own: true, label: 'Your quote' }
  const source = schedules.get(c.r),
    cost = source?.rates[treatment]
  if (cost == null) return { text: 'Check with clinic', low: null }
  const [low, high] = Array.isArray(cost) ? cost : [cost, cost]
  const kind = source.kind
  const prefix =
    { average: 'Avg. ', from: 'From ', calculated: 'Est. ', approx: 'About ' }[kind] || ''
  const text = prefix + fmt(low) + (low === high ? '' : '–' + fmt(high))
  return {
    text,
    source,
    low: kind === 'older' ? null : low,
    high: kind === 'from' ? null : high,
    label:
      kind === 'older'
        ? '2025 estimate'
        : kind === 'freeze-all'
          ? 'Freeze-all only'
          : kind === 'calculated'
            ? 'Calculated estimate'
            : source.ids.length > 1
              ? 'Group estimate'
              : 'Clinic estimate',
  }
}
function feeSource(p) {
  if (p.own) return 'Your saved quote'
  if (!p.source) return ''
  return webLink(p.source.url, p.label) + (p.source.date ? ' (' + esc(p.source.date) + ')' : '')
}
function feeGuide(c) {
  const s = schedules.get(c.r)
  if (!s)
    return '<p>We could not verify an out-of-pocket estimate for this site. Ask for an itemised quote.</p>'
  return `<div class="feeGuide">${Object.keys(s.rates)
    .map(
      (k) =>
        `<div class="between"><span>${feeLabels[k]}</span><strong>${price(c, k).text}</strong></div>`,
    )
    .join('')}
 <p>${esc(s.note)}</p><small>${webLink(s.url, s.label)} ${esc(s.date || 'Undated schedule')}. Checked ${checkedOn}.</small></div>`
}
function feeNotice() {
  return `Estimates in AUD use a standard or initial cycle where available. Inclusions, Medicare rebates and hospital cover vary. Ranges can cover more than one cycle type. A complete quote for the chosen treatment takes priority. We checked clinic schedules on ${checkedOn}.`
}
function ranksFor(records, getValue) {
  const eligible = records
    .filter((r) => getValue(r) != null)
    .sort((a, b) => getValue(b) - getValue(a))
  const ranks = new Map()
  if (eligible.length < 2) return ranks
  let rank = 0
  eligible.forEach((r, i) => {
    if (!i || getValue(r) !== getValue(eligible[i - 1])) rank = i + 1
    ranks.set(r, rank)
  })
  return ranks
}
