// Optional browser checks. Run with Node and Playwright after building.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')
const url = pathToFileURL(join(__dirname, 'index.html')).href
async function test(browser) {
  const page = await browser.newPage()
  page.setDefaultTimeout(3000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e))
  const $ = (s) => page.locator(s)
  const hit = async (s) => $(s).first().click()
  const click = (act) => hit('[data-act="' + act + '"]')
  const open = async (name) => {
    await hit('nav a[href="#' + name + '"]')
    await $('nav a[href="#' + name + '"][aria-current]').waitFor()
  }
  const choose = async (key, v) => {
    const control = await $('[data-key="' + key + '"]').elementHandle()
    await control.selectOption(v)
    assert.ok(await control.evaluate((el) => el.isConnected), key + ' replaced the active picker')
  }
  await page.goto(url)
  assert.equal(await $('meta[name=robots]').getAttribute('content'), 'noindex')
  assert.equal(await $('.directoryTable tbody tr').count(), 98)
  assert.equal(await $('.rankName .rank').first().innerText(), '#1')
  await choose('M.age', '1')
  await choose('M.sort', 'name')
  await choose('M.sort', 'rate')
  await choose('M.age', '0')
  await click('more')
  await choose('M.model', 'Low-cost')
  await choose('M.model', '')
  await click('more')
  await hit('button[data-act=state][data-id=NSW]')
  assert.equal(await $('#count').innerText(), '33')
  await hit('[data-act=owner][data-id=Independent]')
  assert.ok(+(await $('#count').innerText()) < 33)
  await click('reset')
  await click('matrix')
  await hit('.matrix button:not([disabled])')
  assert.ok(+(await $('#count').innerText()) > 0)
  await click('reset')
  await $('#query').fill('minerva')
  assert.equal(await $('.directoryTable tbody tr').count(), 1)
  await hit('.name')
  await $('.sheetBody').waitFor()
  await hit('dialog [data-act=bench]')
  await $('.side').waitFor()
  await choose('B.metric', '4')
  const minerva = $('.btable tbody tr').filter({ hasText: 'Minerva Fertility' })
  assert.match(await minerva.innerText(), /Small sample/)
  assert.equal(await minerva.locator('td').first().innerText(), '–')
  assert.match(await $('.sideTable').first().innerText(), /Small sample/)
  await choose('B.min', '50')
  assert.match(await minerva.locator('td').first().innerText(), /#/)
  await choose('B.metric', '3')
  await choose('B.age', '2')
  await choose('B.metric', '2')
  assert.equal(await $('[data-key="B.age"]').inputValue(), '1')
  await choose('B.sort', 'rate')
  await click('clearCmp')
  await hit('.binrow button:not([disabled])')
  assert.ok((await $('.btable tbody tr').count()) < 33)
  await hit('.binrow button[aria-pressed=true]')
  assert.equal(await $('.btable tbody tr').count(), 33)
  for (let i = 0; i < 4; i++)
    await choose('add', await $('[data-key=add] optgroup option').first().getAttribute('value'))
  assert.ok(await $('[data-key=add]').isDisabled())
  assert.equal(await $('.sideTable thead .name').count(), 4)
  await choose('B.sort', 'rate')
  await click('clearCmp')
  await open('patient')
  // A history choice must not change the age-specific measure or any clinic's rank.
  await $('#pc').fill('2022')
  await choose('P.age', '2')
  const patientMinerva = $('.result').filter({ hasText: 'Minerva Fertility' })
  const order = () =>
    $('.result').evaluateAll((cards) =>
      cards.map((el) => [
        el.querySelector('.name').dataset.id,
        el.querySelector('.rank')?.textContent,
      ]),
    )
  const baseline = await order()
  assert.equal(baseline.length, 22)
  assert.equal(await $('.result .rank').count(), 19)
  assert.deepEqual(baseline[0], ['244', '#1'])
  assert.equal(await $('.outcomeContext').count(), 0)
  for (const [prior, label] of [
    ['first', 'first-ever egg retrieval'],
    ['repeat', 'complete egg retrieval'],
  ]) {
    await choose('P.prior', prior)
    assert.deepEqual(await order(), baseline)
    assert.equal(await $('[data-key="P.metric"]').inputValue(), '3')
    assert.match(await patientMinerva.locator('.facts').innerText(), /34.2%.*39–42/s)
    const extra = await patientMinerva.locator('.outcomeContext').innerText()
    assert.ok(extra.includes(label))
    assert.match(extra, /35–42.*No published figure/s)
    assert.ok((await $('.outcomeContext strong').count()) > 0)
  }
  assert.match(await $('.explain').innerText(), /first-time and returning/)
  for (const [measure, count] of [
    ['1', 14],
    ['2', 13],
  ]) {
    await choose('P.metric', measure)
    assert.equal(await $('.result .rank').count(), count)
    assert.equal(await patientMinerva.locator('.rank').count(), 0)
    assert.match(await patientMinerva.locator('.facts').innerText(), /Unavailable.*35–42/s)
    assert.match(await patientMinerva.locator('.outcomeContext').innerText(), /39–42.*34.2%/s)
    const explicit = await order()
    await choose('P.prior', measure === '1' ? 'first' : 'repeat')
    assert.deepEqual(await order(), explicit)
  }
  await choose('P.metric', '3')
  assert.deepEqual(await order(), baseline)
  await choose('P.prior', '')
  await $('#pc').fill('2153')
  await choose('P.age', '1')
  await choose('P.radius', '10')
  assert.ok((await $('.result').count()) >= 2)
  await choose('P.order', 'rate')
  assert.equal(await $('.result .rank').first().innerText(), '#1')
  assert.match(await $('#matches').innerText(), /7,039.15/)
  assert.match(await $('#matches').innerText(), /7,049–.7,765/)
  assert.doesNotMatch(await $('#matches').innerText(), /First appointment/)
  await choose('P.treatment', 'hasIcsi')
  assert.match(await $('#matches').innerText(), /7,685.15/)
  await choose('P.treatment', 'hasIvf')
  await choose('P.order', 'name')
  await click('questions')
  assert.ok((await $('dialog li').count()) >= 3)
  await hit('dialog [data-act=worksheet]')
  for (const [key, val] of Object.entries({
    cycle: '4000',
    drugs: '500',
    hospital: '100',
    storage: '200',
    other: '0',
  }))
    await $('input[name=' + key + ']').fill(val)
  assert.equal(await $('#sum').innerText(), '$4,800')
  await hit('dialog button.primary')
  await choose('P.order', 'cost')
  assert.match(await $('.result').first().innerText(), /\$1,000/)
  assert.match(await $('#matches').innerText(), /\$4,800/)
  await $('#budget').fill('4500')
  assert.doesNotMatch(await $('#matches').innerText(), /\$4,800/)
  await $('#budget').fill('')
  await choose('P.age', '3')
  assert.ok(await $('[data-key="P.metric"]').isDisabled())
  assert.equal(await $('.patientplot, .outcomeContext').count(), 0)
  await open('shortlist')
  await $('[data-note]').fill('Example note')
  await click('share')
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (x) => (window.link = x) },
    }),
  )
  await click('link')
  const shared = await page.evaluate(() => window.link)
  assert.ok(shared.includes('#shortlist='))
  const payload = JSON.parse(Buffer.from(shared.split('#shortlist=')[1], 'base64url').toString())
  assert.equal(Object.values(payload.list)[0].n, '')
  assert.ok(!JSON.stringify(payload).includes('4000'))
  await page.keyboard.press('Escape')
  await page.reload()
  assert.equal(await $('[data-note]').inputValue(), 'Example note')
  const old = Buffer.from(
    JSON.stringify({
      v: 1,
      list: { 244: { s: 'talks', n: 'Legacy note', t: 1 } },
      w: { indep: 40 },
    }),
  ).toString('base64url')
  await page.goto(url + '#shortlist=' + old)
  await click('merge')
  assert.equal(await $('[data-note="244"]').inputValue(), 'Legacy note')
  const download = page.waitForEvent('download')
  await click('slCsv')
  assert.equal((await download).suggestedFilename(), 'ivf-shortlist.csv')
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 820 })
    for (const name of ['benchmark', 'patient', 'market', 'shortlist']) {
      await open(name)
      assert.ok(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        name + ' overflow at ' + width,
      )
    }
  }
  assert.deepEqual(errors, [])
  console.log('IVF Atlas browser checks passed')
}
;(async () => {
  const browser = await chromium.launch()
  try {
    await test(browser)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
