// Run with Playwright and Chromium installed. Set BROWSER=webkit to test WebKit.
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const fs = require('node:fs/promises')
const browserType = require('playwright')[process.env.BROWSER || 'chromium']

;(async () => {
  const browser = await browserType.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
    page.setDefaultTimeout(6500)
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e)
    })
    page.on('console', (e) => {
      if (e.type() === 'error') console.error(e.text())
    })
    await page.route('https://fonts.googleapis.com/**', (r) =>
      r.fulfill({ contentType: 'text/css', body: '' }),
    )
    const target = process.env.SITE_URL || pathToFileURL(path.resolve(__dirname, 'index.html')).href
    await page.goto(target + '#benchmark', { waitUntil: 'domcontentloaded' })
    const output = process.env.REPORT_DIR
    if (output) await fs.mkdir(output, { recursive: true })
    const shot = async (name) => {
      if (output) await page.screenshot({ path: path.join(output, name + '.png') })
    }
    async function download(selector, name, pages) {
      const [file] = await Promise.all([page.waitForEvent('download'), page.click(selector)])
      const bytes = await fs.readFile(await file.path())
      if (pages) {
        const info = await page.evaluate(async (base64) => {
          const doc = await window.PDFLib.PDFDocument.load(base64)
          return { count: doc.getPageCount(), title: doc.getTitle() }
        }, bytes.toString('base64'))
        assert.equal(info.count, pages)
        assert.ok(info.title.includes('IVF Atlas'))
        assert.match(file.suggestedFilename(), /\.pdf$/)
      } else {
        assert.match(file.suggestedFilename(), /\.csv$/)
        assert.ok(bytes.length > 100)
      }
      if (output) await file.saveAs(path.join(output, name + (pages ? '.pdf' : '.csv')))
      console.log(name, file.suggestedFilename(), bytes.length)
    }
    const outcomeGroups = [
      '1. Births per complete egg retrieval cycle',
      '2. Births per first-ever egg retrieval cycle',
      '3. Births per treatment attempt',
      '4. Births per embryo transferred',
      '5. Pregnancies per treatment attempt',
    ]
    const checkGroups = async (selector) => {
      const groups = await page.locator(selector).allTextContents()
      assert.deepEqual(groups.slice(0, 6), ['Overall', ...outcomeGroups])
    }
    await checkGroups('table.bm tr.gh')
    const theme = () => page.getAttribute('html', 'data-theme')
    assert.equal(await theme(), 'dark')
    assert.equal(await page.getAttribute('meta[name="robots"]', 'content'), 'noindex')
    assert.ok(await page.locator('.brand img').evaluate((img) => img.naturalWidth > 0))
    await shot('dark')
    await download('[data-pdf="benchmark"]', 'benchmark', 2)
    await page.click('[data-mode="light"]')
    await page.reload({ waitUntil: 'domcontentloaded' })
    assert.equal(await theme(), 'light')
    await shot('light')
    await page.selectOption('#bmPeers', 'all')
    await page.selectOption('#bmMin', '0')
    const indexStrip = page.locator('table.bm .strip').first()
    assert.equal(await indexStrip.locator('.peer').count(), 88)
    assert.deepEqual(await indexStrip.locator('text').allTextContents(), ['47', '153'])
    // Each on-screen strip has one selected-clinic dot, plus a key on each PDF page.
    await page.evaluate(() => {
      const proto = window.PDFLib.PDFPage.prototype
      const draw = proto.drawCircle
      window.pdfDots = 0
      proto.drawCircle = function (options) {
        window.pdfDots++
        return draw.call(this, options)
      }
    })
    await download('[data-pdf="benchmark"]', 'national', 2)
    assert.equal(
      await page.evaluate(() => window.pdfDots),
      (await page.locator('table.bm .strip').count()) + 2,
    )
    for (let i = 0; i < 3; i++) await page.selectOption('#bmAdd', { index: 1 })
    await download('[data-pdf="benchmark"]', 'compare', 3)
    await download('[data-act="bmcsv"]', 'benchmark')
    await page.selectOption('#bmMine', '263')
    await download('[data-pdf="benchmark"]', 'missing', 3)
    await page.click('[data-view="market"]')
    await download('[data-pdf="market"]', 'market', 9)
    const rateKeys = await page
      .locator('#rankby option')
      .evaluateAll((opts) => opts.map((o) => o.value).filter((v) => /^m[1-5]_/.test(v)))
    assert.deepEqual(rateKeys, ['m1_0', 'm2_0', 'm3_0', 'm3_1', 'm3_2', 'm4_0', 'm5_0'])
    await page.selectOption('#rankby', 'm2_0')
    await download('[data-pdf="market"]', 'first-cycle', 9)
    await page.fill('#q', 'Minerva')
    await page.selectOption('#rankby', 'm3_2')
    await download('[data-pdf="market"]', 'filtered', 1)
    await download('#csv', 'market')
    await page.fill('#q', 'ZZZ-no-results')
    assert.ok(await page.isDisabled('[data-pdf="market"]'))
    await page.setViewportSize({ width: 375, height: 812 })
    await page.evaluate(() =>
      localStorage.setItem('ivfl:list', JSON.stringify({ 244: { s: 'partner', n: 'private text' } })),
    )
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.click('[data-view="shortlist"]')
    await download('[data-pdf="shortlist"]', 'shortlist', 1)
    await download('#slCsv', 'shortlist')
    await page.click('[data-view="benchmark"]')
    await page.click('[data-mode="dark"]')
    await checkGroups('.mcards .mgh')
    await shot('mobile')
    assert.equal(await theme(), 'dark')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
