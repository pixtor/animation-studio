// node tests/quick-actions.browser.mjs
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { mkdir } from 'node:fs/promises'

const direct = process.env.SLONYATA_EDITOR_URL
const server = direct
  ? null
  : await createServer({
      server: { host: '127.0.0.1', port: 0, open: false, watch: null, hmr: false },
      logLevel: 'error',
    })
const shots = process.env.SLONYATA_SCREENSHOTS
let browser
try {
  await server?.listen()
  const url = direct || 'http://127.0.0.1:' + server.httpServer.address().port
  assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname))
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  )
  const errors = []
  const page = await browser.newPage({ locale: 'ru-RU' })
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(7500)
  await page.addInitScript(() => localStorage.setItem('slonyata.first-tour.v1', 'done'))
  await page.route('**/api/**', (route) => route.fulfill({ json: { projects: [] } }))
  await page.goto(url)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const scene = button('Выбрать сцену'),
    remove = button('Удалить текущую сцену')
  await scene.waitFor()
  assert.equal(await remove.count(), 0)
  await scene.click()
  await button('Добавить сцену').click()
  const current = await scene.getAttribute('title')
  const blocked = []
  if (shots) await mkdir(shots, { recursive: true })
  for (const [width, height] of [
    [1440, 900],
    [1161, 820],
    [970, 768],
    [861, 768],
    [844, 390],
    [768, 850],
    [660, 800],
    [569, 800],
    [471, 760],
    [390, 844],
    [361, 740],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    if (shots) await page.screenshot({ path: shots + '/top-' + width + '.png' })
    for (const element of [
      scene,
      remove,
      button('Примеры проектов'),
      button('Проекты'),
      button('ИИ · Сценарий'),
      button('Экспорт'),
    ]) {
      const failure = await element.evaluate((e) => {
        const { x, y, width, height } = e.getBoundingClientRect()
        if (
          width < 24 ||
          height < 24 ||
          x < 0 ||
          x + width > innerWidth + 0.5 ||
          !e.contains(document.elementFromPoint(x + width / 2, y + height / 2))
        )
          return [e.getAttribute('aria-label'), x, width]
      })
      if (failure) blocked.push([width, ...failure])
    }
  }
  assert.deepEqual(blocked, [])
  await remove.click()
  assert.ok((await page.locator('.scene-confirm').textContent()).includes(current))
  await button('Отмена').click()
  assert.equal(await scene.getAttribute('title'), current)
  await remove.click()
  await button('Удалить сцену').click()
  await remove.waitFor({ state: 'detached' })
  assert.notEqual(await scene.getAttribute('title'), current)
  await button('Отменить (Ctrl Z)').click()
  assert.equal(await scene.getAttribute('title'), current)
  await button('Выбрать замену во всех сценах').click()
  await button('Иван').click()
  await page.getByText('Иван · сцен 2, кадров 17', { exact: true }).waitFor()
  await button('Отменить (Ctrl Z)').click()
  await page.setViewportSize({ width: 1440, height: 900 })
  await button('Заменить во всех сценах').click()
  await button('Илья').click()
  await page.getByText('Илья · сцен 2, кадров 17', { exact: true }).waitFor()
  await page.keyboard.press('Control+z')
  await page.setViewportSize({ width: 320, height: 640 })
  await button('Примеры проектов').click()
  await button('Смотреть пример «Пробежка на закате»').click()
  await button('Приостановить пример').click()
  await button('К примерам').click()
  await button('Открыть пример «День отдыха»').waitFor()
  await page.keyboard.press('Escape')
  await scene.waitFor()
  assert.equal(await scene.getAttribute('title'), current)
  assert.deepEqual(errors, [])
  console.log('Scene shortcut, confirmation and undo passed')
} finally {
  await browser?.close()
  await server?.close()
}
