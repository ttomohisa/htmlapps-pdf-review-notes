'use strict'
// Requires Playwright. Run after building with node scripts/verify-ux.cjs [browser].
const { strict: assert } = require('node:assert')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const { chromium, firefox, webkit } = require('playwright')
const engine = process.argv[2] || 'chromium'
const sizes = [[844, 390], [821, 710], [980, 640], [390, 844], [320, 640], [1360, 900]]
const entry = path.resolve(__dirname, '..', 'dist', 'index.html')

async function run() {
  const browser = await ({ chromium, firefox, webkit })[engine].launch()
  try {
    for (const [width, height] of sizes) {
      for (const language of ['ja-JP', 'en-US']) {
        const touch = width < 1000
        const context = await browser.newContext({
          viewport: { width, height }, hasTouch: touch, locale: language,
          isMobile: touch && engine !== 'firefox', reducedMotion: 'reduce',
        })
        try {
          const page = await context.newPage()
          page.setDefaultTimeout(13000)
          const issues = []
          page.on('pageerror', e => issues.push(e.message))
          await page.goto(pathToFileURL(entry).href, { waitUntil: 'load' })
          const get = s => page.locator(s).first()
          const press = item => touch ? item.tap() : item.click()
          const lang = get('[data-bk-action="language"]:visible')
          await lang.waitFor({ state: 'visible' })
          if (!(await page.locator('html').getAttribute('lang')).startsWith(language.slice(0, 2))) {
            await press(lang)
          }
          await page.waitForTimeout(320)
          assert((await page.locator('html').getAttribute('lang')).startsWith(language.slice(0, 2)))
          const file = { name: 'blank.pdf', mimeType: 'application/pdf', buffer: Buffer.from('JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9Db3VudCAxIC9LaWRzIFszIDAgUl0gPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA2MTIgNzkyXSAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMSA0IDAgUiA+PiA+PiAvQ29udGVudHMgNSAwIFIgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvSGVsdmV0aWNhID4+CmVuZG9iago1IDAgb2JqCjw8IC9MZW5ndGggNTAgPj4Kc3RyZWFtCkJUIC9GMSAyNiBUZiA4MCA2MDAgVGQgKEJyb3dzZXIgS2l0dHkgUUEgNDIpIFRqIEVUCmVuZHN0cmVhbQplbmRvYmoKeHJlZgowIDYKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDA5IDAwMDAwIG4gCjAwMDAwMDAwNTggMDAwMDAgbiAKMDAwMDAwMDExNSAwMDAwMCBuIAowMDAwMDAwMjQxIDAwMDAwIG4gCjAwMDAwMDAzMTEgMDAwMDAgbiAKdHJhaWxlcgo8PCAvUm9vdCAxIDAgUiAvU2l6ZSA2ID4+CnN0YXJ0eHJlZgo0MTEKJSVFT0YK', 'base64') }
          await get('#fileInput').setInputFiles(file)
          const toast = get('#appToast')
          await toast.waitFor({ state: 'visible' })
          await page.waitForFunction(() => {
            const el = document.querySelector('#appToast')
            return el.innerText.trim() && Number(getComputedStyle(el).opacity) > .9
          })
          await page.waitForTimeout(360)
          const result = await toast.evaluate(el => {
            const t = el.getBoundingClientRect()
            const collisions = []
            for (const item of document.querySelectorAll('#replaceButton,#pageInput,#zoomInButton,#zoomOutButton,#exportSessionButton,#languageButton,#helpButton')) {
              if (item.disabled || !item.getClientRects().length) continue
              const b = item.getBoundingClientRect()
              if (b.width < 4 || b.height < 4 || b.bottom < 0 || b.top > innerHeight) continue
              const w = Math.min(b.right, t.right) - Math.max(b.left, t.left)
              const h = Math.min(b.bottom, t.bottom) - Math.max(b.top, t.top)
              if (w > 1 && h > 1) collisions.push(item.id)
            }
            return {
              collisions, text: el.innerText.trim(), hit: getComputedStyle(el).pointerEvents,
              fits: t.width > 50 && t.height > 8 && t.x >= -1 && t.right <= innerWidth + 1 &&
                t.top >= -1 && t.bottom <= innerHeight + 1 && el.scrollWidth <= el.clientWidth + 1,
            }
          })
          assert.deepEqual(result.collisions, [], 'A toast covers a control at ' + width + 'px')
          assert(result.fits && result.text)
          assert.equal(result.hit, 'none')
          await press(get('#appToastClose'))
          await toast.waitFor({ state: 'hidden' })
          const fileChoice = page.waitForEvent('filechooser')
          await press(get('#replaceButton'))
          await (await fileChoice).setFiles([])
          assert.deepEqual(issues, [])
          console.log('PASS', engine, width, height, language)
        } finally {
          await context.close()
        }
      }
    }
  } finally {
    await browser.close()
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
