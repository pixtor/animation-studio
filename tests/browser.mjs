import assert from 'node:assert/strict'
import { readFile, mkdir } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const output = process.env.SLONYATA_SCREENSHOTS
const errors = []
async function snapshot(page, label) {
  if (!output) return
  await mkdir(output, { recursive: true })
  await page.screenshot({ path: join(output, label + '.png') })
}

async function launch() {
  const executable = process.env.CHROME_PATH
  if (executable) return chromium.launch({ executablePath: executable, headless: true })
  const failures = []
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch({ channel, headless: true })
    } catch (error) {
      failures.push(error.message.split('\n')[0])
    }
  }
  throw new Error(
    'Для теста нужен Chromium, Chrome или Edge. Укажите CHROME_PATH. ' + failures.join(' '),
  )
}
const button = (page, name) => page.getByRole('button', { name, exact: true })
const check = (page, name) => page.getByRole('switch', { name, exact: true })
const select = (page, name) => page.getByRole('combobox', { name, exact: true })
const film = (page) => page.locator('canvas.film')
const overlay = (page, key) => page.locator('[data-action="joint:' + key + '"]')
async function center(locator) {
  const rect = await locator.boundingBox()
  assert.ok(rect, 'Expected a visible element')
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
}
async function drag(page, key, dx, dy) {
  const target = overlay(page, key),
    { x, y } = await center(target)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 9 })
  await page.mouse.up()
  const end = await center(target)
  assert.ok(Math.hypot(end.x - x, end.y - y) > 4, 'Joint must move')
  return { x, y }
}
async function download(page, kind) {
  await button(page, 'Экспорт').click()
  const dialog = page.locator('.export-dialog')
  await button(dialog, kind).click()
  if (['MP4', 'GIF', 'PNG'].includes(kind)) await select(dialog, 'Разрешение').selectOption('360')
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 90000 }),
    button(dialog, 'Скачать ' + (kind === 'Проект' ? 'проект' : kind)).click(),
  ])
  const data = await readFile(await download.path())
  await button(dialog, 'Закрыть').click()
  console.log('  ' + kind + ' · ' + data.length + ' bytes')
  return data
}
async function latestDocument(page) {
  return page.evaluate(async () => {
    const db = await new Promise((ok, fail) => {
      const open = indexedDB.open('slonyata-animation')
      open.onsuccess = () => ok(open.result)
      open.onerror = () => fail(open.error)
    })
    function query(store, key) {
      return new Promise((ok, fail) => {
        const req = db.transaction(store, 'readonly').objectStore(store).get(key)
        req.onsuccess = () => ok(req.result)
        req.onerror = () => fail(req.error)
      })
    }
    try {
      return await query('docs', await query('settings', 'last'))
    } finally {
      db.close()
    }
  })
}
async function saved(page) {
  await page.keyboard.press('Control+s')
  await page.locator('.saved.saved').waitFor({ state: 'attached' })
  return latestDocument(page)
}
async function visibleHeader(page) {
  for (const name of ['Проекты', 'ИИ · Сценарий', 'Экспорт']) {
    const box = await button(page, name).boundingBox()
    assert.ok(
      box && box.x >= 0 && box.x + box.width <= page.viewportSize().width + 0.1,
      'Visible header action ' + name,
    )
  }
  const overflow = await page.evaluate(() =>
    [...document.querySelectorAll('.top,.stage-toolbar,.mobile-selection,.timeline-tools,.rail')]
      .filter((e) => e.scrollWidth - e.clientWidth > 2)
      .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
  )
  assert.deepEqual(overflow, [])
}
async function openEditor(browser, url, options) {
  const page = await browser.newPage({ locale: 'ru-RU', ...options })
  page.setDefaultTimeout(15000)
  await page.addInitScript(() => localStorage.setItem('slonyata.first-tour.v1', 'done'))
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text().slice(0, 320))
  })
  await page.route('**/api/generate**', (route) => {
    errors.push('The local editing test must stay offline')
    return route.abort()
  })
  await page.goto(url)
  await film(page).waitFor()
  await page.locator('.loading-canvas').waitFor({ state: 'hidden' })
  return page
}

async function desktop(browser, url) {
  const page = await openEditor(browser, url, { viewport: { width: 1440, height: 900 } })
  await visibleHeader(page)
  await snapshot(page, 'desktop')
  assert.equal((await saved(page)).scenes[0].frames.length, 16)
  await button(page, 'Добавить ключ').click()
  assert.equal(await overlay(page, 'la').count(), 1)
  const before = await drag(page, 'la', 47, -30)
  assert.equal(await overlay(page, 'la').getAttribute('aria-pressed'), 'true')
  await snapshot(page, 'joint-key')
  await page.keyboard.press('Control+z')
  assert.deepEqual(await center(overlay(page, 'la')), before)
  await page.keyboard.press('Control+Shift+z')
  assert.equal(await overlay(page, 'la').getAttribute('aria-pressed'), 'true')
  await page.keyboard.press('v')
  await button(page, 'Кадр 1').click()
  await page.keyboard.press('t')
  const tween = page.locator('.tween-dialog')
  await tween.waitFor()
  await button(tween, 'Добавить · 5').click()
  const after = await saved(page)
  assert.equal(after.scenes[0].frames.length, 22)
  assert.equal(after.scenes[0].frames[6].layers[0].rig.u.la.pin, true)
  await button(page, 'Кадр 1').click()
  await button(page, 'Приветствует').click()
  await button(page, 'Эмоция').click()
  await button(page, 'Рассмеялся').click()
  await button(page, 'Руки и кисти').click()
  await button(page, 'Жест кисти').click()
  await snapshot(page, 'gesture-menu')
  await button(page.locator('.gear-menu'), 'Лайк').click()
  const edited = (await saved(page)).scenes[0].frames[0].layers[0]
  assert.equal(edited.rig.q.emo, 11)
  assert.equal(edited.rig.u.fingers.la.p, 'Лайк')
  await page.reload()
  await film(page).waitFor()
  await page.locator('.loading-canvas').waitFor({ state: 'hidden' })
  assert.equal(await button(page, 'Эмоция').getAttribute('title'), 'Рассмеялся')
  const initial = await film(page).evaluate((c) => c.toDataURL())
  await button(page, 'Воспроизвести').click()
  await page.waitForFunction(
    (data) => document.querySelector('canvas.film').toDataURL() !== data,
    initial,
  )
  await button(page, 'Пауза').click()
  await page.keyboard.press('Home')
  const packed = await download(page, 'Проект')
  const project = JSON.parse(gunzipSync(packed).toString())
  assert.deepEqual(project.scenes[0].frames[0].layers[0], JSON.parse(JSON.stringify(edited)))
  await page
    .locator('[data-project-file]')
    .setInputFiles({ name: 'copy.slon', mimeType: 'application/octet-stream', buffer: packed })
  await page.getByText('Открыта копия проекта', { exact: true }).waitFor()
  const copy = await saved(page)
  assert.notEqual(copy.id, project.id)
  assert.deepEqual(copy.scenes, project.scenes)
  const png = await download(page, 'PNG')
  assert.equal(png.toString('ascii', 1, 4), 'PNG')
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [640, 360])
  const gif = await download(page, 'GIF')
  assert.equal(gif.toString('ascii', 0, 3), 'GIF')
  assert.ok(gif.length > 10000)
  const mp4 = await download(page, 'MP4')
  assert.equal(mp4.toString('ascii', 4, 8), 'ftyp')
  assert.ok(mp4.length > 10000)
  await button(page, 'Движения').click()
  await page.getByRole('button', { name: /^Реплика Мимика по тексту/ }).click()
  await page.getByLabel('Текст реплики').fill('Нам пора тренироваться!')
  await check(page, 'Субтитры').click()
  await snapshot(page, 'speech')
  await button(page, 'Вставить реплику').click()
  const spoken = await saved(page)
  assert.ok(spoken.scenes[0].frames.length > copy.scenes[0].frames.length)
  assert.ok(
    spoken.scenes[0].frames[1].layers.some((l) => l.kind === 'text' && l.text.includes('тренироваться')),
  )
  await button(page, 'Готовые позы Эмиля').click()
  await button(page, 'Позы').click()
  await button(page, 'Смотрит время').click()
  const old = await saved(page)
  assert.ok(
    old.scenes[0].frames.some((f) =>
      f.layers.some((l) => l.kind === 'actor' && !l.rig && l.index === 22),
    ),
  )
  await page.reload()
  await film(page).waitFor()
  assert.ok(
    (await latestDocument(page)).scenes[0].frames.some((f) =>
      f.layers.some((l) => l.index === 22 && !l.rig),
    ),
  )
  await page.close()
  console.log(
    'Desktop · joints, undo, tween, facial keys, persistence, playback, export and legacy poses passed',
  )
}

async function detailEditor(browser, url) {
  const page = await openEditor(browser, url, { viewport: { width: 1440, height: 900 } })
  const open = async (name) => {
    const label = button(page, name)
    await label.click()
    await label.evaluate((node) => node.closest('.section')?.scrollIntoView({ block: 'start' }))
  }
  const current = async () => (await saved(page)).scenes[0].frames[0].layers[0]
  await button(page, 'Стоит').click()
  await open('Пальцы и предметы')
  await snapshot(page, 'finger-joints')
  const bone = page.locator('.finger-points .chosen circle[data-bone="1"]')
  await bone.scrollIntoViewIfNeeded()
  const { x, y } = await center(bone)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 18, y - 23, { steps: 8 })
  await page.mouse.up()
  const bent = await current()
  assert.ok(Math.abs(bent.rig.u.fingers.la.j[0][1]) >= 2, 'Finger joint must respond to drag')
  await button(page, 'Большой').click()
  await page.getByRole('slider', { name: 'Кончик пальца', exact: true }).press('End')
  assert.equal((await current()).rig.u.fingers.la.j[4][2], 54)
  await button(page, 'Предмет в кисти').click()
  await snapshot(page, 'object-menu')
  const search = page.getByRole('searchbox', { name: 'Поиск по названию' })
  if (await search.count()) await search.fill('бутыл')
  await button(page.locator('.gear-menu'), 'Бутылка').click()
  const initialView = (await current()).rig.view
  await button(page, 'Взять в текущем ракурсе').click()
  const sideGrip = await current()
  assert.equal(sideGrip.rig.view, initialView)
  assert.equal(sideGrip.rig.u.fingers.la.prop, 4)
  await button(page, 'Повернуть анфас и взять').click()
  if ((await check(page, 'Закрепить хват').getAttribute('aria-checked')) === 'false')
    await check(page, 'Закрепить хват').click()
  const held = await current()
  assert.equal(held.rig.view, 0)
  assert.equal(held.rig.u.fingers.la.prop, 4)
  assert.equal(held.rig.u.la.anchor, 2)
  await open('Хват двумя руками')
  await button(page, 'Турник').click()
  await page.getByRole('slider', { name: 'Высота подъёма', exact: true }).press('End')
  assert.equal((await current()).rig.u.pair.level, 100)
  assert.ok(await select(page, 'Ракурс корпуса').isDisabled())
  await snapshot(page, 'exercise')
  await button(page, 'Отпустить снаряд').click()
  assert.equal((await current()).rig.u.fingers.la.prop, 4)
  await select(page, 'Область правок').selectOption('scene')
  await open('Образ')
  await button(page, 'Курортный').click()
  await open('Обувь и опора')
  await button(page, 'Модель обуви').click()
  await snapshot(page, 'shoe-menu')
  await button(page.locator('.gear-menu'), 'Эмиль · кеды').click()
  const batch = (await saved(page)).scenes[0].frames
  for (const f of batch) {
    const rig = f.layers[0].rig
    assert.equal(rig.outfit, 'resort')
    assert.equal(rig.u.feet.rl.model, 'court')
    assert.equal(rig.u.feet.ll.model, 'court')
  }
  await select(page, 'Область правок').selectOption('frame')
  await select(page, 'Точка опоры стопы').selectOption('2')
  assert.equal((await current()).rig.u.ll.anchor, 2)
  await snapshot(page, 'planted')
  await button(page, 'Штанга').click()
  await button(page, 'Вставить повтор').click()
  await button(page, 'Вставить движение').click()
  const updated = (await saved(page)).scenes[0].frames
  assert.equal(updated.length, 32)
  for (const f of updated.slice(1, 17)) {
    assert.equal(f.layers[0].rig.u.pair.kind, 'bar')
    assert.equal(f.layers[0].rig.outfit, 'resort')
    assert.equal(f.layers[0].rig.u.feet.ll.model, 'court')
  }
  await page.close()
  console.log(
    'Details · finger drag, thumb bend, grip, exercise, outfit, shoe models and contacts passed',
  )
}

async function propMotions(browser, url) {
  const page = await openEditor(browser, url, { viewport: { width: 1440, height: 900 } })
  await button(page, 'Образ').click()
  await button(page, 'Курортный').click()
  await button(page, 'Движения').click()
  const query = page.getByRole('searchbox', { name: 'Поиск движений' })
  let total = 16
  for (const [name, word, side, prop, length, direction, view, turn] of [
    ['Глоток воды', 'бутылка', 'la', 4, 24, 'Профиль влево', 2, 4],
    ['Смотрит в телефон', 'смартфон', 'la', 10, 24, 'Анфас', 0, 0],
    ['Подъём гантели', 'бицепс', 'ra', 2, 20, 'Профиль вправо', 6, 8],
  ]) {
    await page.locator('.timeline-scroll').evaluate((node) => (node.scrollLeft = 0))
    await button(page, 'Кадр 1').click()
    await query.fill(word)
    const tile = page.locator('.motion-tile').filter({ hasText: name })
    await tile.click()
    await page.locator('.motion-dialog').waitFor()
    await select(page, 'Ракурс движения').selectOption({ label: direction })
    await button(page, 'Вставить движение').click()
    await page.locator('.motion-dialog').waitFor({ state: 'hidden' })
    const list = (await saved(page)).scenes[0].frames
    total += length
    assert.equal(list.length, total)
    for (const f of list.slice(1, length + 1)) {
      const pose = f.layers[0].rig
      assert.equal(pose.u.fingers[side].prop, prop)
      assert.equal(pose.outfit, 'resort')
      assert.equal(pose.view, view)
      assert.equal(pose.q.turn, turn)
    }
    await page.locator('.timeline-scroll').evaluate((node) => (node.scrollLeft = 850))
    await button(page, 'Кадр ' + (length / 2 + 2)).click()
    await page.waitForTimeout(140)
    await snapshot(page, 'prop-motion-' + prop)
  }
  await page.reload()
  await film(page).waitFor()
  const loaded = (await latestDocument(page)).scenes[0].frames
  assert.equal(loaded.length, total)
  assert.equal(loaded[1].layers[0].rig.u.fingers.ra.prop, 2)
  // Advancing the timeline must not rebuild each movement's whole preview.
  await button(page, 'Движения').click()
  await page.locator('.motion-tile canvas').first().waitFor()
  const playback = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const gallery = document.querySelector('.cast-scroll')
        const keys = new Set()
        let redraws = 0
        const observer = new MutationObserver((records) => {
          redraws += records.filter((record) => record.target.matches('.motion-tile canvas')).length
        })
        observer.observe(gallery, {
          subtree: true,
          attributes: true,
          attributeFilter: ['width', 'height'],
        })
        const start = performance.now()
        const sample = () => {
          keys.add(document.querySelector('canvas.film').getAttribute('aria-label'))
          if (keys.size < 5 && performance.now() - start < 3000) {
            requestAnimationFrame(sample)
            return
          }
          observer.disconnect()
          document.querySelector('button[aria-label="Пауза"]')?.click()
          resolve({ keys: keys.size, redraws })
        }
        document.querySelector('button[aria-label="Воспроизвести"]').click()
        requestAnimationFrame(sample)
      }),
  )
  assert.equal(playback.keys, 5, 'Playback should progress with the motions tab visible')
  assert.equal(playback.redraws, 0, 'The selected actor’s gallery should stay still during playback')
  await page.close()
  console.log('Actions · bottle, phone and dumbbell clips, selected views, outfit and local reload passed')
}

async function figmaImport(browser, url) {
  const page = await openEditor(browser, url, {
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    isMobile: true,
  })
  const before = await saved(page)
  const { frames } = before.scenes[0]
  const clip = {
    type: 'slonyata-motion',
    version: 1,
    character: 'emil',
    title: 'Приветствие из Figma',
    fps: 24,
    frames: frames
      .slice(0, 4)
      .map((f, index) => ({ pose: { ...f.layers[0].rig, outfit: 'resort' }, ticks: index + 2 })),
  }
  const file = async (data) => {
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      button(page, 'Движение из Figma').tap(),
    ])
    await chooser.setFiles({
      name: 'hello.motion.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    })
  }
  await page.locator('[data-pane="actor"]').tap()
  await button(page, 'Движения').tap()
  await snapshot(page, 'motion-import-phone')
  await file({ ...clip, frames: [clip.frames[0], { pose: null, ticks: 1 }] })
  const warning = page.locator('.motion-import [role="alert"]')
  await warning.waitFor()
  assert.match(await warning.textContent(), /№2/)
  assert.deepEqual((await latestDocument(page)).scenes, before.scenes)
  await snapshot(page, 'motion-invalid-phone')
  await file(clip)
  await page.locator('.motion-import').waitFor({ state: 'hidden' })
  const imported = await saved(page)
  assert.equal(imported.id, before.id)
  assert.equal(imported.scenes.length, 2)
  assert.deepEqual(imported.scenes[0], before.scenes[0])
  const scene = imported.scenes[1]
  assert.equal(scene.name, clip.title)
  assert.equal(
    scene.frames.map((f) => f.ticks).reduce((a, b) => a + b),
    7,
  )
  for (const [index, f] of scene.frames.entries()) {
    assert.deepEqual(f.bg, frames[0].bg)
    assert.deepEqual(f.layers[0].rig, clip.frames[index].pose)
  }
  const sceneButton = await button(page, 'Выбрать сцену').boundingBox()
  const controls = await page.locator('.tools-right').boundingBox()
  assert.ok(sceneButton.x + sceneButton.width <= controls.x, 'Scene title must not overlap the controls')
  await snapshot(page, 'motion-applied-phone')
  await page.keyboard.press('Control+z')
  assert.equal((await saved(page)).scenes.length, 1)
  await page.keyboard.press('Control+Shift+z')
  assert.equal((await saved(page)).scenes.length, 2)
  await page.reload()
  await film(page).waitFor()
  const loaded = (await latestDocument(page)).scenes
  assert.deepEqual(loaded, imported.scenes)
  await page.close()
  console.log(
    'Figma · mobile file picker, key validation, scene timing and background, undo and reload passed',
  )
}

async function legacyPoints(browser, url) {
  const page = await openEditor(browser, url, { viewport: { width: 1280, height: 800 } })
  const doc = await saved(page)
  const p = { id: 'legacy', type: 'seat', label: '', x: 0.4, y: 0.75, view: 3, height: 0.72 }
  doc.scenes[0].frames[0].bg.anchors = [p, { ...p, id: 'bar', type: 'bar', label: '   ' }]
  await page.evaluate(
    (data) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('slonyata-animation')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const db = req.result
          const tx = db.transaction('docs', 'readwrite')
          tx.objectStore('docs').put(data)
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
          tx.onabort = () => reject(tx.error)
        }
      }),
    doc,
  )
  await page.reload()
  await film(page).waitFor()
  const actual = (await saved(page)).scenes[0].frames[0].bg.anchors
  assert.deepEqual(actual, [
    { ...p, label: 'Сиденье' },
    { ...p, id: 'bar', type: 'bar', label: 'Перекладина' },
  ])
  await page.close()
  console.log('Legacy points · local empty labels restore as seat and bar on reload')
}

async function rendered(page) {
  return film(page).evaluate(async (c) => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const out = document.createElement('canvas')
    out.width = 640
    out.height = 360
    out.getContext('2d').drawImage(c, 0, 0, out.width, out.height)
    return out.toDataURL()
  })
}

// Decode the actual downloaded file and compare the portions covered by each
// actor with a reference image of the canvas before and after hiding that layer.
async function verifyMovie(page, reference, absent, movie) {
  const result = await page.evaluate(
    async ({ reference, absent, movie }) => {
      const video = document.createElement('video')
      video.muted = true
      video.playsInline = true
      video.preload = 'auto'
      const ready = new Promise((ok, fail) => {
        const timer = setTimeout(() => fail(Error('Render timeout')), 12000)
        video.onloadeddata = () => {
          clearTimeout(timer)
          ok()
        }
        video.onerror = () => {
          clearTimeout(timer)
          fail(Error(video.error?.message ?? 'Video decoding failed'))
        }
      })
      video.src = 'data:video/mp4;base64,' + movie
      await ready
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      const bytes = async (value) => {
        if (typeof value === 'string') {
          const img = new Image()
          img.src = value
          await img.decode()
          value = img
        }
        ctx.drawImage(value, 0, 0, canvas.width, canvas.height)
        return ctx.getImageData(0, 0, canvas.width, canvas.height).data
      }
      const first = await bytes(video),
        base = await bytes(reference)
      const stats = []
      for (const image of absent) {
        const other = await bytes(image)
        let pixels = 0,
          error = 0,
          hidden = 0
        function difference(a, b, index) {
          return (
            Math.abs(a[index] - b[index]) +
            Math.abs(a[index + 1] - b[index + 1]) +
            Math.abs(a[index + 2] - b[index + 2])
          )
        }
        for (let i = 0; i < base.length; i += 4) {
          if (difference(base, other, i) < 110) continue
          pixels++
          error += difference(base, first, i)
          hidden += difference(other, first, i)
        }
        stats.push({ pixels, relativeError: Number((error / hidden).toFixed(3)) })
      }
      return { size: [canvas.width, canvas.height], duration: video.duration, stats }
    },
    { reference, absent, movie: movie.toString('base64') },
  )
  assert.deepEqual(result.size, [640, 360])
  assert.ok(result.duration > 1)
  for (const stats of result.stats) {
    assert.ok(stats.pixels > 1000, 'The actor must be visible')
    assert.ok(stats.relativeError < 0.45, 'The actor must be present in the decoded video')
  }
  console.log('  Decoded first frame · ' + JSON.stringify(result))
}

async function castEditor(browser, url) {
  const page = await openEditor(browser, url, {
    viewport: { width: 1440, height: 900 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  })
  if (!(await button(page, 'Заменить персонажа').count())) {
    await page.close()
    return
  }
  await select(page, 'Область правок').selectOption('scene')
  const start = (await saved(page)).scenes[0].frames
  await button(page, 'Заменить персонажа').tap()
  const picker = page.locator('.cast-grid')
  await snapshot(page, 'cast')
  const all = await picker.locator('small').allTextContents()
  assert.equal(new Set(all).size, 8)
  assert.ok(all.includes('Аскар'))
  for (const name of [...all.filter((n) => n !== 'Иван'), 'Иван']) {
    if (!(await picker.count())) await button(page, 'Заменить персонажа').tap()
    await button(picker, name).tap()
    const changed = (await saved(page)).scenes[0].frames
    for (const [index, f] of changed.entries()) {
      const before = start[index].layers[0],
        after = f.layers[0]
      assert.equal(after.name, name)
      assert.deepEqual(
        [after.x, after.y, after.id, after.rig.q.emo],
        [before.x, before.y, before.id, before.rig.q.emo],
      )
    }
  }
  await page.setViewportSize({ width: 320, height: 640 })
  for (const name of ['Эмиль', 'Тимер']) {
    await page.locator('[data-pane="actor"]').tap()
    await visibleHeader(page)
    await button(page, 'Добавить персонажа').tap()
    await snapshot(page, 'cast-picker-phone')
    await button(picker, name).tap()
  }
  const scene = (await saved(page)).scenes[0]
  for (const f of scene.frames)
    assert.deepEqual(
      f.layers.map((l) => l.character),
      ['ivan', 'emil', 'timur'],
    )
  for (const [width, height] of [
    [320, 640],
    [844, 390],
    [390, 844],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(140)
    await visibleHeader(page)
    await snapshot(page, 'cast-editor-' + width)
  }
  await page.locator('[data-pane="layers"]').tap()
  const reference = await rendered(page),
    absent = []
  for (const name of ['Иван', 'Эмиль', 'Тимер']) {
    const row = page
      .locator('.layer-row')
      .filter({ has: page.locator('.layer-label', { hasText: name }) })
    await button(row, 'Скрыть').tap()
    absent.push(await rendered(page))
    await button(row, 'Показать').tap()
  }
  await page.setViewportSize({ width: 390, height: 844 })
  const movie = await download(page, 'MP4')
  await verifyMovie(page, reference, absent, movie)
  await page.close()
  console.log(
    'Cast · eight characters, scene changes, phone and landscape layouts plus a decoded three-character MP4 passed',
  )
}

async function backgroundEditor(browser, url) {
  const page = await openEditor(browser, url, { viewport: { width: 1440, height: 900 } })
  await page.locator('[data-pane="location"]').click()
  await page.locator('.location').filter({ hasText: 'Аллея в парке' }).first().click()
  await page.locator('.loading-canvas').waitFor({ state: 'hidden' })
  await button(page, 'Вписать').click()
  const before = await rendered(page)
  const extend = check(page, 'Размыть поля фона')
  assert.equal(await extend.getAttribute('aria-checked'), 'false')
  await extend.click()
  const after = await rendered(page)
  await snapshot(page, 'extended-background')
  const project = await saved(page)
  assert.equal(project.scenes[0].frames[0].bg.extend, true)
  assert.equal(project.scenes[0].frames[1].bg.extend, undefined)
  const png = await download(page, 'PNG')
  const stats = await page.evaluate(
    async ({ before, after, png }) => {
      const c = document.createElement('canvas')
      c.width = 640
      c.height = 360
      const ctx = c.getContext('2d', { willReadFrequently: true })
      const data = async (src) => {
        const image = new Image()
        image.src = src
        await image.decode()
        ctx.drawImage(image, 0, 0, c.width, c.height)
        return ctx.getImageData(0, 0, c.width, c.height).data
      }
      const old = await data(before),
        filled = await data(after),
        exported = await data('data:image/png;base64,' + png)
      let changed = 0,
        center = 0,
        maxError = 0
      for (let y = 1; y < 360; y += 6)
        for (let x = 1; x < 640; x += 6) {
          const i = (y * 640 + x) * 4
          for (let j = 0; j < 3; j++) {
            const delta = Math.abs(filled[i + j] - old[i + j])
            if (x < 170 || x > 470) {
              if (delta > 10) changed++
              maxError = Math.max(maxError, Math.abs(exported[i + j] - filled[i + j]))
            }
            if (x > 230 && x < 410) center = Math.max(center, delta)
          }
        }
      return { changed, center, maxError }
    },
    { before, after, png: png.toString('base64') },
  )
  assert.ok(stats.changed > 8000)
  assert.equal(stats.center, 0)
  assert.ok(stats.maxError < 10)
  await page.reload()
  await film(page).waitFor()
  assert.equal((await latestDocument(page)).scenes[0].frames[0].bg.extend, true)
  await page.close()
  console.log(
    'Background · optional blur fills both margins without altering the central image, saved and exported',
  )
}

async function phoneProject(browser, url) {
  const page = await openEditor(browser, url, {
    viewport: { width: 320, height: 640 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  })
  await page.locator('.project-title').tap()
  await button(page, 'Новый проект').tap()
  const dialog = page.getByRole('dialog', { name: 'Новый проект' })
  await dialog.getByLabel('Название').fill('Вертикальный тест')
  await button(dialog, '9:16').tap()
  assert.equal(await button(dialog, '9:16').getAttribute('aria-pressed'), 'true')
  await select(dialog, 'Частота нового проекта').selectOption('24')
  await select(dialog, 'Начать с персонажем').selectOption('vlad')
  await snapshot(page, 'new-project-phone')
  await button(dialog, 'Создать').tap()
  await dialog.waitFor({ state: 'hidden' })
  const before = await saved(page)
  assert.deepEqual([before.title, before.format, before.fps], ['Вертикальный тест', '9:16', 24])
  const actor = before.scenes[0].frames[0].layers[0]
  assert.equal(actor.character, 'vlad')
  await page.locator('.mobile-selection .flex').tap()
  await button(page, 'Пальцы и предметы').tap()
  await button(page.getByRole('group', { name: 'Кисть для настройки' }), 'Правая').tap()
  await button(page, 'Предмет в кисти').tap()
  const popup = page.locator('.gear-menu')
  await select(popup, 'Категория предметов').selectOption('Работа и творчество')
  await snapshot(page, 'phone-work-objects')
  await button(popup, 'Синтезатор').tap()
  await button(page, 'Повернуть анфас и взять').tap()
  await button(page, 'Скрыть панель').tap()
  const held = await saved(page)
  assert.equal(held.scenes[0].frames[0].layers[0].rig.u.fingers.ra.prop, 39)
  await page.locator('[data-pane="location"]').tap()
  await page.locator('.location').filter({ hasText: 'Аллея в парке' }).first().tap()
  await button(page, 'Вписать').tap()
  await button(page, 'Размыть поля').tap()
  await button(page, 'Отразить').tap()
  const quick = page.locator('.quick-background')
  assert.ok(await quick.evaluate((el) => el.scrollWidth === el.clientWidth))
  await snapshot(page, 'phone-backdrop')
  const project = await saved(page),
    f = project.scenes[0].frames[0]
  assert.ok(f.bg.flip && f.bg.extend && f.bg.fit === 'contain')
  await button(page, 'Готово').tap()
  await page.locator('[data-pane="draw"]').tap()
  await button(page, 'Кисть').tap()
  await button(page, 'Цвет #ff791c').tap()
  assert.equal(await button(page, 'Цвет #ff791c').getAttribute('aria-pressed'), 'true')
  await snapshot(page, 'phone-drawing')
  await page.close()
  console.log(
    'Mobile project · vertical canvas, cast selection, right-hand grip, background and brush passed',
  )
}

async function mobile(browser, url) {
  const page = await openEditor(browser, url, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  })
  await visibleHeader(page)
  await snapshot(page, 'phone')
  await button(page, 'Суставы').tap()
  const target = overlay(page, 'la')
  const { x, y } = await center(target)
  const session = await page.context().newCDPSession(page)
  const touch = (type, points) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points })
  await touch('touchStart', [{ x, y }])
  for (let i = 1; i <= 8; i++) await touch('touchMove', [{ x: x + 2 * i, y: y - 2 * i }])
  await touch('touchEnd', [])
  await page.waitForFunction(
    () => document.querySelector('[data-action="joint:la"]')?.getAttribute('aria-pressed') === 'true',
  )
  await snapshot(page, 'phone-joints')
  await page.locator('.mobile-selection .flex').tap()
  await select(page, 'Ракурс корпуса').selectOption({ label: 'Анфас' })
  await button(page, 'Добавить ключ').tap()
  assert.equal(await overlay(page, 'la').count(), 1)
  await page.locator('[data-pane="actor"]').tap()
  await button(page, 'Движения').tap()
  await page.locator('.motion-tile').filter({ hasText: 'Ходьба' }).tap()
  await select(page, 'Направление движения').selectOption({ label: 'Профиль вправо' })
  await snapshot(page, 'phone-walk')
  await button(page, 'Вставить движение').tap()
  await page.locator('.motion-dialog').waitFor({ state: 'hidden' })
  const doc = await saved(page)
  assert.equal(doc.scenes[0].frames.length, 25)
  assert.equal(doc.scenes[0].frames[2].layers[0].rig.view, 6)
  for (const [width, height] of [
    [320, 640],
    [844, 390],
    [980, 660],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(140)
    await visibleHeader(page)
    await snapshot(page, 'editor-' + width)
  }
  await page.close()
  console.log(
    'Touch · wrist drag, properties, new key, directed step sequence and compact layouts passed',
  )
}

async function restFilm(browser, url) {
  const page = await openEditor(browser, url, {
    viewport: { width: 1440, height: 900 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  })
  await page.route('**/api/**', (route) => route.fulfill({ status: 200, json: { projects: [] } }))
  await button(page, 'Проекты').click()
  await button(page, 'Примеры').click()
  await button(page, 'Открыть пример «День отдыха»').click()
  await page.locator('.projects-dialog').waitFor({ state: 'hidden' })
  const picker = page.locator('.cast-grid')
  await button(page, 'Заменить персонажа').click()
  await snapshot(page, 'day-title-cast')
  await button(picker, 'Иван').click()
  const allActors = (doc) =>
    doc.scenes
      .flatMap((s) => s.frames)
      .flatMap((f) => f.layers)
      .filter((l) => l.kind === 'actor')
  const lead = (doc) => doc.scenes[0].frames[0].layers.find((l) => l.id === 'wrist')?.performer
  const result = await saved(page)
  assert.equal(result.scenes.length, 9)
  assert.equal(lead(result), 'ivan')
  assert.ok(allActors(result).every((l) => l.character === 'ivan' && l.rig))
  await snapshot(page, 'day-title-ivan')
  await page.keyboard.press('Control+z')
  assert.equal(lead(await saved(page)), 'emil')
  await page.keyboard.press('Control+y')
  assert.equal(lead(await saved(page)), 'ivan')
  await button(page, 'Кадр 14').click()
  await button(page, 'Заменить персонажа').click()
  await snapshot(page, 'day-role-menu')
  const whole = button(page, 'Все сцены')
  assert.equal(await whole.getAttribute('aria-pressed'), 'true')
  await button(page, 'Выделение').click()
  await button(picker, 'Влад').click()
  const edit = await saved(page)
  assert.equal(allActors(edit).filter((l) => l.character === 'vlad').length, 1)
  await page.keyboard.press('Control+z')
  await page.setViewportSize({ width: 320, height: 640 })
  await page.locator('[data-pane="actor"]').tap()
  await button(page, 'Заменить персонажа').tap()
  await snapshot(page, 'day-phone-cast')
  await whole.tap()
  await button(picker, 'Андрей').tap()
  const next = await saved(page)
  assert.equal(lead(next), 'andrey')
  assert.ok(allActors(next).every((l) => l.character === 'andrey' && l.rig))
  assert.equal(allActors(next).length, 502)
  await snapshot(page, 'day-phone-press')
  await page.keyboard.press('Control+z')
  assert.equal(lead(await saved(page)), 'ivan')
  await page.keyboard.press('Control+Shift+z')
  assert.equal(lead(await saved(page)), 'andrey')
  await page.close()
  console.log('День отдыха · смена героя на заставке, отмена и повтор, мобильная замена прошли')
}

async function partTransitions(browser, url) {
  for (const [width, height] of [
    [1366, 800],
    [390, 844],
    [320, 640],
    [844, 390],
  ]) {
    const page = await openEditor(browser, url, { viewport: { width, height }, hasTouch: width < 900 })
    const before = await saved(page)
    const panel = page.locator('.tween-parts')
    if (width > 900) {
      await button(page, 'Кадр 2').click()
      await button(page, 'Кадр 8').click({ modifiers: ['Shift'] })
      await page.keyboard.press('Shift+t')
    } else {
      await button(page, 'Действия с кадрами').click()
      await button(page, 'Промежуточные кадры').last().click()
      await button(page, 'Части тела').click()
      for (const [key, value] of [
        ['Последний ключ', '8'],
        ['Первый ключ', '2'],
      ]) {
        const input = panel.getByRole('spinbutton', { name: key })
        await input.fill(value)
        await input.press('Enter')
      }
    }
    await panel.waitFor()
    await snapshot(page, 'part-' + width)
    for (const [key, value] of [
      ['Последний ключ', '8'],
      ['Первый ключ', '2'],
    ]) {
      assert.equal(await panel.getByRole('spinbutton', { name: key }).inputValue(), value)
    }
    const part = (name) => panel.getByRole('checkbox', { name, exact: true })
    const checked = () => panel.locator('.part-grid input:checked').count()
    assert.equal(await checked(), 0)
    assert.ok(await button(panel, 'Применить').isDisabled())
    await part('Левая рука').check()
    await part('Левая кисть').check()
    await part('Голова').check()
    assert.equal(await checked(), 3)
    await snapshot(page, 'multi-' + width)
    await button(panel, 'Выбрать всё').click()
    assert.equal(await checked(), 16)
    await part('Рот').uncheck()
    assert.equal(await checked(), 15)
    await snapshot(page, 'multi-all-' + width)
    await button(panel, 'Снять всё').click()
    assert.equal(await checked(), 0)
    await part('Правая рука').check()
    const overflow = await panel.evaluate((d) => d.scrollWidth - d.clientWidth)
    assert.ok(overflow <= 2, 'Dialog overflows ' + width + ' by ' + overflow)
    await button(panel, 'Приостановить пример').click()
    await button(panel, 'Следующий рисунок').click()
    const value = () => panel.getByLabel('Кадр предпросмотра').inputValue()
    const at = await value()
    await button(panel, 'До').click()
    await button(panel, 'После').click()
    assert.equal(await value(), at)
    await button(panel, 'Крупно').click()
    await button(panel, 'Скелет').click()
    assert.equal(await value(), at)
    await snapshot(page, 'part-bones-' + width)
    await button(panel, 'Снять всё').click()
    await part('Левая кисть').check()
    assert.equal(await value(), at)
    await button(panel, 'Скелет').click()
    await snapshot(page, 'part-hand-' + width)
    await button(panel, 'Снять всё').click()
    await part('Голова').check()
    assert.equal(await value(), at)
    await snapshot(page, 'part-head-' + width)
    await button(panel, 'Снять всё').click()
    await part('Правая рука').check()
    assert.equal(await value(), at)
    await button(panel, 'Крупно').click()
    await select(panel, 'Кривая перехода').selectOption('linear')
    await button(panel, 'Применить · 5').click()
    await panel.waitFor({ state: 'hidden' })
    const after = await saved(page)
    let moved = 0
    const frames = after.scenes[0].frames
    assert.equal(frames.length, before.scenes[0].frames.length)
    for (let i = 0; i < frames.length; i++) {
      const was = before.scenes[0].frames[i]
      const now = frames[i]
      if (i > 1 && i < 7) {
        const u = now.layers[0].rig.u,
          old = was.layers[0].rig.u
        if (u.ra.swing !== old.ra.swing) moved++
        u.ra = old.ra
      }
      assert.deepEqual(now, was)
    }
    assert.equal(moved, 5)
    await page.keyboard.press('Control+z')
    assert.deepEqual(await saved(page), before)
    await page.keyboard.press('Shift+t')
    await panel.waitFor()
    await part('Левая рука').check()
    await part('Левая кисть').check()
    await part('Голова').check()
    await panel.getByRole('button', { name: /Применить ·/ }).click()
    await panel.waitFor({ state: 'hidden' })
    const multi = await saved(page)
    let arms = 0
    for (const [i, f] of multi.scenes[0].frames.entries()) {
      const layer = f.layers[0],
        source = before.scenes[0].frames[i].layers[0]
      if (layer.rig.u.la.swing !== source.rig.u.la.swing) arms++
      assert.equal(f.id, before.scenes[0].frames[i].id)
      assert.equal(f.ticks, before.scenes[0].frames[i].ticks)
      for (const other of ['ra', 'rl', 'll']) assert.deepEqual(layer.rig.u[other], source.rig.u[other])
      assert.equal(layer.rig.q.mouth, source.rig.q.mouth)
      assert.equal(layer.rig.q.blinkL, source.rig.q.blinkL)
      assert.deepEqual(layer.rig.u.fingers?.ra, source.rig.u.fingers?.ra)
    }
    assert.ok(arms > 0)
    await page.keyboard.press('Control+z')
    assert.deepEqual(await saved(page), before)
    await page.close()
    console.log(width, 'part tween, 5 existing frames · preview, duration, other joints, undo OK')
  }
}

let server, browser
try {
  let url = process.env.SLONYATA_EDITOR_URL
  if (!url) {
    server = await createServer({
      server: { host: '127.0.0.1', port: 0, open: false, watch: null, hmr: false },
      logLevel: 'error',
    })
    await server.listen()
    url = 'http://127.0.0.1:' + server.httpServer.address().port
  }
  const address = new URL(url)
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(address.hostname))
    throw Error('Use a local editor URL')
  browser = await launch()
  await desktop(browser, url)
  await partTransitions(browser, url)
  await mobile(browser, url)
  await detailEditor(browser, url)
  await propMotions(browser, url)
  await figmaImport(browser, url)
  await legacyPoints(browser, url)
  await castEditor(browser, url)
  await restFilm(browser, url)
  await backgroundEditor(browser, url)
  await phoneProject(browser, url)
  assert.deepEqual(errors, [])
} finally {
  if (errors.length) console.error(errors)
  await browser?.close()
  await server?.close()
}
