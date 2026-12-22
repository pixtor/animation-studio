// node tests/quick-actions.browser.mjs
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { Input, MP4, BufferSource } from 'mediabunny'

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
  // Each voiced example loads independently. A failed line can be retried
  // without closing the browser or replacing the user's current project.
  const questionAudio = '**/two-slices/question.mp3'
  await page.route(questionAudio, (route) => route.fulfill({ status: 503 }))
  await button('Примеры проектов').click()
  await button('Повторить загрузку').waitFor()
  await button('Смотреть пример «Общение на подкасте»').waitFor()
  await page.unroute(questionAudio)
  await button('Повторить загрузку').click()
  await button('Смотреть пример «По два куска»').click()
  await button('Приостановить пример').click()
  await button('К примерам').click()
  await button('Смотреть пример «Пробежка на закате»').click()
  await button('Приостановить пример').click()
  await button('К примерам').click()
  await button('Открыть пример «День отдыха»').waitFor()
  await page.keyboard.press('Escape')
  await scene.waitFor()
  assert.equal(await scene.getAttribute('title'), current)
  assert.deepEqual(errors, [])
  console.log('Scene shortcut, confirmation and undo passed')
  await button('Примеры проектов').click()
  await button('Смотреть пример «Общение на подкасте»').waitFor()
  if (shots) await page.screenshot({ path: shots + '/examples.png' })
  await button('Смотреть пример «Общение на подкасте»').click()
  await button('Приостановить пример').click()
  if (shots) await page.screenshot({ path: shots + '/watch.png' })
  await button('Открыть копию').click()
  await button('Меню проекта · Общение на подкасте').waitFor()
  await page.setViewportSize({ width: 1366, height: 800 })
  const leftArm = page.getByRole('combobox', { name: 'Левая рука поверх предмета' })
  const rightArm = page.getByRole('combobox', { name: 'Правая рука поверх предмета' })
  assert.equal(await leftArm.locator('option:checked').innerText(), 'Стол')
  assert.equal(await rightArm.inputValue(), '')
  await leftArm.selectOption('')
  assert.equal(await leftArm.inputValue(), '')
  await page.keyboard.press('Control+z')
  assert.equal(await leftArm.locator('option:checked').innerText(), 'Стол')
  await rightArm.selectOption({ label: 'Стол' })
  assert.equal(await leftArm.inputValue(), await rightArm.inputValue())
  await page.keyboard.press('Control+z')
  assert.equal(await rightArm.inputValue(), '')
  const download = async (kind, save = true) => {
    await button('Экспорт').click()
    const dialog = page.locator('.export-dialog')
    await dialog.getByRole('button', { name: kind, exact: true }).click()
    if (kind === 'MP4')
      await dialog.getByLabel('Разрешение', { exact: true }).selectOption(shots ? '1080' : '360')
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 90000 }),
      button(kind === 'Проект' ? 'Скачать проект' : 'Скачать MP4').click(),
    ])
    const data = await readFile(await download.path())
    if (save && shots) await writeFile(shots + '/' + download.suggestedFilename(), data)
    await dialog.getByRole('button', { name: 'Закрыть', exact: true }).click()
    return data
  }
  const packed = await download('Проект')
  const doc = JSON.parse(gunzipSync(packed).toString())
  assert.equal(doc.scenes.length, 5)
  assert.equal(doc.sounds.length, 5)
  const question = 'Тимер, а сколько подходов ты делаешь в день отдыха?'
  assert.equal(doc.sounds[0].name, 'Аскар · ' + question)
  const captions = doc.scenes[0].frames.flatMap((f) =>
    f.layers.filter((l) => l.kind === 'text').map((l) => l.text),
  )
  assert.equal([...new Set(captions)].join(' '), question)
  assert.equal(doc.scenes[3].name, 'Секрет Тимера')
  for (const s of doc.scenes) {
    const audio = doc.sounds.find((c) => c.sceneId === s.id)
    assert.ok(doc.media[audio.media].data.startsWith('data:audio/mpeg;base64,'))
    assert.ok(audio.length + audio.start <= s.frames.length / doc.fps)
    for (const frame of s.frames) {
      const actors = frame.layers.filter((l) => l.kind === 'actor')
      assert.deepEqual(
        actors.map((a) => a.character),
        ['timur', 'askar'],
      )
      assert.deepEqual(
        actors.map((a) => a.name),
        ['Тимер', 'Аскар'],
      )
      assert.ok(actors.every((a) => a.movement.actor === a.character && a.movement.tracks.length))
      const desk = frame.layers.find((l) => l.name === 'Стол')
      assert.ok(desk && !frame.layers.some((l) => l.name === 'Передний край стола'))
      assert.ok(actors.every((a) => frame.layers.indexOf(a) < frame.layers.indexOf(desk)))
      assert.deepEqual(actors[0].armsOver, { ra: desk.id })
      assert.deepEqual(actors[1].armsOver, { la: desk.id })
      assert.equal(actors[0].movement.base.u.fingers.ra.v, 8)
      assert.equal(actors[1].movement.base.u.fingers.la.v, 8)
    }
    const speaker = s.frames[0].layers.find((l) => l.movement?.spoken)
    assert.ok(audio.name.startsWith(speaker.name + ' · '))
    assert.equal(doc.media[audio.media].name, audio.name)
    assert.ok(
      new Set(s.frames.map((f) => f.layers.find((l) => l.id === speaker.id).rig.q.mouth)).size > 2,
    )
  }
  for (const [character, name] of [
    ['ilya', 'Илья'],
    ['koresh', 'Кореш'],
  ]) {
    await button('Заменить во всех сценах').click()
    await button(name).click()
    await page.getByText(name + ' · сцен 5, кадров 168', { exact: true }).waitFor()
    const recast = JSON.parse(gunzipSync(await download('Проект', false)).toString())
    assert.deepEqual(recast.sounds, doc.sounds)
    assert.deepEqual(recast.media, doc.media)
    for (const [i, shot] of recast.scenes.entries()) {
      for (const [j, frame] of shot.frames.entries()) {
        const before = doc.scenes[i].frames[j].layers
        const guest = frame.layers.find((l) => l.kind === 'actor' && l.character === character)
        assert.equal(guest.movement.actor, character)
        if (character === 'koresh') {
          assert.equal(guest.name, 'Кореш')
          assert.equal(guest.rig.outfit, 'classic')
          assert.equal(guest.movement.base.outfit, 'classic')
        }
        assert.deepEqual(guest.armsOver, before.find((l) => l.id === guest.id).armsOver)
        assert.deepEqual(guest.movement.tracks, before.find((l) => l.id === guest.id).movement.tracks)
        assert.deepEqual(
          frame.layers.filter((l) => l.id !== guest.id),
          before.filter((l) => l.id !== guest.id),
        )
      }
    }
    await page.keyboard.press('Control+z')
    const restored = JSON.parse(gunzipSync(await download('Проект', false)).toString())
    assert.deepEqual(restored.scenes, doc.scenes)
    assert.deepEqual(restored.sounds, doc.sounds)
  }
  console.log('Recast, export and single undo passed across all 168 frames and 5 audio tracks')
  await page
    .locator('[data-project-file]')
    .setInputFiles({ name: 'podcast.slon', mimeType: 'application/octet-stream', buffer: packed })
  await button('Дорожки движений').click()
  await page.locator('.mt-bar').first().waitFor()
  await page.locator('.mt-add').click()
  assert.equal(await page.locator('.mt-shelf button').count(), 200)
  assert.equal(await page.locator('.mt-tabs button').count(), 11)
  await page.keyboard.press('Escape')
  const data = await download('MP4')
  const input = new Input({ source: new BufferSource(data), formats: [MP4] })
  try {
    const duration = doc.scenes.flatMap((s) => s.frames).reduce((n, f) => n + f.ticks, 0) / doc.fps
    for (const track of [await input.getPrimaryAudioTrack(), await input.getPrimaryVideoTrack()]) {
      assert.ok(track)
      assert.ok(Math.abs((await track.computeDuration()) - duration) < 0.1)
    }
    console.log('Podcast, project round trip, editable tracks and MP4 with sound passed', duration)
  } finally {
    input.dispose()
  }
  await button('ИИ · Сценарий').click()
  const director = page.locator('.studio-director')
  await director.getByRole('button', { name: /Дай пять!/ }).click()
  await director.locator('.loop-stage canvas').waitFor()
  await director.getByRole('button', { name: /Добавить сцену ·/ }).click()
  await director.waitFor({ state: 'hidden' })
  const five = JSON.parse(gunzipSync(await download('Проект', false)).toString())
  const pair = five.scenes.find((s) => s.name === 'Дай пять!')
  assert.ok(pair)
  const actors = pair.frames[12].layers.filter((l) => l.kind === 'actor')
  assert.deepEqual(
    actors.map((a) => a.rig.view),
    [6, 2],
  )
  assert.ok(actors.every((a) => a.movement.tracks[0].motion === 'highFive'))
  console.log('200 catalog entries, 10 categories and a two-person greeting passed')
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server?.close()
}
