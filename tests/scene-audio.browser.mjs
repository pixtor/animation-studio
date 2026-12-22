// node tests/scene-audio.browser.mjs
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { BufferSource, Input, MP4, WEBM } from 'mediabunny'

const errors = []
const button = (page, name) => page.getByRole('button', { name, exact: true })
const shots = process.env.SLONYATA_SCREENSHOTS
async function snap(page, name) {
  if (!shots) return
  await mkdir(shots, { recursive: true })
  await page.screenshot({ path: join(shots, 'audio-' + name + '.png') })
}

function signal() {
  const rate = 48000,
    wav = Buffer.alloc(44 + rate * 2)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(rate, 24)
  wav.writeUInt32LE(rate * 2, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(wav.length - 44, 40)
  // A distinct plateau for each quarter of the signal lets us verify source
  // trim and loop phase independently of the output container and codec.
  for (let i = 0; i < rate; i++) wav.writeInt16LE(4096 * (1 + Math.floor(i / (rate / 4))), 44 + 2 * i)
  return { name: 'measures.wav', mimeType: 'audio/wav', buffer: wav }
}
async function open(page, url) {
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.route('**/api/**', (r) => r.fulfill({ status: 200, json: { projects: [] } }))
  await page.addInitScript(() => localStorage.setItem('slonyata.first-tour.v1', 'done'))
  await page.goto(url)
  await button(page, 'Звук').waitFor()
  await page.evaluate(async () => {
    const { project, newScene, frame } = await import('/src/core/model.ts')
    const { load, goScene, go } = await import('/src/core/store.ts')
    const d = project('Короткий монтаж', '16:9', 24, false)
    d.scenes = [24, 12, 1].map((ticks, i) => {
      const s = newScene(d.format, i + 1, false)
      s.frames[0].ticks = ticks
      return s
    })
    d.scenes[1].frames.push({ ...frame(), ticks: 12 })
    d.scenes[1].name = 'Разминка в зале'
    load(d)
    goScene(1)
    go(1)
  })
  await button(page, 'Звук').click()
  const pane = page.locator('.pane-audio')
  await button(pane, 'Загрузить звук').waitFor()
  return pane
}

async function edit(panel, label, value) {
  const field = panel.getByRole('spinbutton', { name: label, exact: true })
  await field.fill(String(value))
  await field.press('Enter')
}
async function ui(page, pane, width) {
  const upload = () => pane.locator('input[type=file]').setInputFiles(signal())
  await upload()
  await button(pane, 'Сцена · 1').waitFor()
  const info = () =>
    page.evaluate(async () => {
      const s = (await import('/src/core/store.ts')).read()
      return { clips: s.doc.sounds, sceneId: s.doc.scenes[s.s].id }
    })
  const { clips, sceneId } = await info()
  assert.equal(clips[0].sceneId, sceneId)
  assert.equal(clips[0].start, 0.5)
  await edit(pane, 'Обрезать', 0.25)
  await edit(pane, 'Длина', 0.125)
  await edit(pane, 'Громкость', 75)
  await pane.getByRole('switch', { name: 'Повторять до конца' }).click()
  const clip = (await info()).clips[0]
  assert.equal(clip.loop, true)
  assert.equal(clip.gain, 0.75)
  assert.equal(clip.trim, 0.25)
  assert.equal(clip.length, 0.125)
  assert.equal(await page.locator('.audio-region.scene-track').count(), 1)
  await snap(page, width + '-settings')
  await button(pane, 'Выключить звук').click()
  assert.equal((await info()).clips[0].muted, true)
  await button(pane, 'Включить звук').click()
  await button(pane, 'Перенести в проект').click()
  const global = (await info()).clips[0]
  assert.equal(global.sceneId, undefined)
  assert.equal(global.start, 1.5)
  await button(pane, 'В сцену с этого кадра').click()
  assert.equal((await info()).clips[0].start, 0.5)
  await button(pane, 'Проект · 0').click()
  await upload()
  await button(pane, 'Проект · 1').waitFor()
  assert.equal((await info()).clips[1].start, 1.5)
  await button(pane, 'Сцена · 1').click()
  await button(pane, 'Прослушать сцену').click()
  await button(pane, 'Остановить звук сцены').click()
  await button(pane, 'Послушать музыку').click()
  await button(pane, 'Остановить музыку').click()
  assert.equal((await info()).clips.length, 2)
  await button(pane, 'Подобрать для сцен без дорожек · 2').click()
  const scored = (await info()).clips
  assert.equal(scored.length, 4)
  assert.equal(scored.filter((c) => c.sceneId === sceneId).length, 1)
  await pane.getByRole('combobox', { name: 'Музыкальный фон' }).selectOption('comic')
  await button(pane, 'Добавить музыку').click()
  await button(pane, 'Сцена · 2').waitFor()
  assert.equal((await info()).clips.at(-1).name, 'На цыпочках')
  await button(pane, 'Удалить звук').click()
  await button(pane, 'Сцена · 1').waitFor()
  await pane.locator('.scroll-content').evaluate((el) => (el.scrollTop = 0))
  await snap(page, width + '-panel')
  const metrics = await pane
    .locator('.scroll-content')
    .evaluate((n) => ({ client: n.clientWidth, scroll: n.scrollWidth }))
  assert.ok(metrics.scroll <= metrics.client + 1, JSON.stringify({ width, ...metrics }))
  await button(pane, 'Скрыть панель').click()
  await button(page, 'Проект · measures.wav').click()
  await button(pane, 'Проект · 1').waitFor()
  assert.equal(await button(pane, 'Проект · 1').getAttribute('aria-pressed'), 'true')
  await button(pane, 'Скрыть панель').click()
  await page.evaluate(async () => {
    ;(await import('/src/core/store.ts')).goScene(2)
  })
  await page.locator('.audio-region.scene-track').waitFor()
  assert.equal(await page.locator('.audio-region').count(), 2) // the global and the last scene
  assert.equal(errors.length, 0, errors.join('\n'))
}

async function microphone(page) {
  // Feed a generated tone through MediaRecorder. No permission prompts, live
  // microphone access or OS audio recording are involved in this test.
  await page.evaluate(async () => {
    const { goScene, go } = await import('/src/core/store.ts')
    goScene(1)
    go(1)
    const ctx = new AudioContext()
    await ctx.resume()
    const stream = ctx.createMediaStreamDestination()
    const osc = ctx.createOscillator()
    osc.frequency.value = 220
    osc.connect(stream)
    osc.start()
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      configurable: true,
      value: async () => {
        window.testMic = { ctx, stream: stream.stream, start: ctx.currentTime }
        return stream.stream
      },
    })
  })
  await button(page, 'Звук').click()
  const pane = page.locator('.pane-audio')
  await button(pane, 'Записать голос').click()
  await page.waitForFunction(
    () => window.testMic && window.testMic.ctx.currentTime - window.testMic.start > 0.6,
  )
  await button(pane, 'Остановить запись').click()
  await button(pane, 'Сцена · 2').waitFor()
  const recording = await page.evaluate(async () => {
    const { read } = await import('/src/core/store.ts')
    const { projectFile, readProject } = await import('/src/core/persistence.ts')
    const d = await readProject(projectFile(read().doc))
    const last = d.sounds.at(-1)
    const ended = window.testMic.stream.getTracks().every((t) => t.readyState === 'ended')
    await window.testMic.ctx.close()
    delete navigator.mediaDevices.getUserMedia
    return { ended, start: last.start, length: last.length, local: last.sceneId === d.scenes[1].id }
  })
  assert.ok(recording.local && recording.ended && recording.length > 0)
  assert.equal(recording.start, 0.5)
  await button(pane, 'Удалить звук').click()
  await button(pane, 'Скрыть панель').click()
  console.log('Microphone', recording)
}

async function transport(page) {
  const result = await page.evaluate(async () => {
    const { read, goScene, play, ui, useEditor } = await import('/src/core/store.ts')
    goScene(0)
    ui({ loop: false })
    const seen = new Set(),
      lengths = []
    const original = AudioBufferSourceNode.prototype.stop
    const starts = AudioBufferSourceNode.prototype.start
    const cues = new WeakMap()
    AudioBufferSourceNode.prototype.start = function (at, ...args) {
      cues.set(this, at)
      return starts.call(this, at, ...args)
    }
    AudioBufferSourceNode.prototype.stop = function (at) {
      if (at != null && cues.has(this)) lengths.push(at - cues.get(this))
      return at == null ? original.call(this) : original.call(this, at)
    }
    let unsub
    try {
      await new Promise((ok, fail) => {
        const timer = setTimeout(() => fail(Error('Timed out while playing')), 8000)
        unsub = useEditor.subscribe((s) => {
          seen.add(s.s)
          if (!s.playing) {
            clearTimeout(timer)
            ok()
          }
        })
        play()
      })
      return { seen: [...seen], lengths: lengths.sort((a, b) => a - b), last: read().playTick }
    } finally {
      unsub?.()
      AudioBufferSourceNode.prototype.start = starts
      AudioBufferSourceNode.prototype.stop = original
    }
  })
  assert.deepEqual(result.seen, [0, 1, 2])
  assert.equal(result.last, 48)
  assert.equal(result.lengths.length, 4)
  const wanted = [1 / 24, 0.5, 0.5 + 1 / 24, 1]
  result.lengths.forEach((v, i) =>
    assert.ok(Math.abs(v - wanted[i]) < 1 / 48000, JSON.stringify(result)),
  )
  console.log('Transport', result)
}

async function audio(page) {
  const stats = await page.evaluate(async () => {
    const { mixdown, startSound } = await import('/src/core/audio.ts')
    const { read } = await import('/src/core/store.ts')
    const doc = structuredClone(read().doc)
    const [a, b, c] = doc.scenes
    const base = doc.sounds[0]
    doc.sounds = [
      { ...base, sceneId: a.id, start: 0, trim: 0.75, length: 0.25, gain: 1, loop: true },
      { ...base, sceneId: b.id, start: 0.125, trim: 0.25, length: 0.5, gain: 1, loop: true },
      { ...base, sceneId: c.id, start: 0, trim: 0, length: 1, gain: 1, loop: false },
    ]
    const all = await mixdown(doc)
    const middle = await mixdown(doc, 1)
    const tail = await mixdown(doc, 2)
    const pcm = all.getChannelData(0)
    const check = (mx, at) => mx.getChannelData(0)[at]
    const points = [
      check(all, 1000),
      pcm[48000],
      pcm[53999],
      pcm[55000],
      pcm[68500],
      pcm[83500],
      pcm[96010],
    ]
    // Make a global loop start before the scene, then compare the excerpt with
    // the corresponding section of the whole-project render.
    doc.sounds = [
      {
        ...base,
        sceneId: undefined,
        start: 0.125,
        trim: 0.25,
        length: 0.5,
        fadeIn: 1,
        fadeOut: 0.5,
        gain: 1,
        loop: true,
      },
    ]
    const continuous = await mixdown(doc)
    const excerpt = await mixdown(doc, 1)
    const indices = [1000, 13000, 24400, 42000]
    const difference = Math.max(
      ...indices.map((i) => Math.abs(check(continuous, i + 48000) - check(excerpt, i))),
    )
    // A single final sample must neither disappear nor spill into the next scene.
    doc.sounds = [
      { ...base, sceneId: b.id, start: 1 - 1 / 48000, trim: 0.25, length: 0.25, gain: 1, loop: false },
    ]
    const tiny = await mixdown(doc)
    const sample = [95998, 95999, 96000].map((i) => check(tiny, i))
    doc.sounds[0].muted = true
    const muted = await mixdown(doc, 1)
    doc.sounds[0].muted = false
    let resumed = false
    const stop = startSound(doc, 1.9, () => {
      resumed = true
    })
    stop()
    await new Promise((resolve) => setTimeout(resolve, 0))
    return {
      lengths: [all.length, middle.length, tail.length],
      points,
      difference,
      sample,
      muted: !muted,
      resumed,
    }
  })
  console.log('Offline PCM', stats)
  assert.deepEqual(stats.lengths, [98000, 48000, 2000])
  const expected = [0.5, 0, 0, 0.25, 0.375, 0.25, 0.125]
  stats.points.forEach((v, i) => assert.ok(Math.abs(v - expected[i]) < 0.002, 'sample ' + i + '=' + v))
  assert.ok(stats.difference < 0.001)
  assert.equal(stats.sample[0], 0)
  assert.ok(stats.sample[1] > 0.1)
  assert.equal(stats.sample[2], 0)
  assert.equal(stats.muted, true)
  assert.equal(stats.resumed, false)
}
async function video(page, index, sound, expectedSeconds, kind = 'mp4') {
  const data = await page.evaluate(
    async ({ index, sound, kind }) => {
      const { read } = await import('/src/core/store.ts')
      const { renderFile } = await import('/src/core/export.ts')
      const d = structuredClone(read().doc)
      // Only keep the score in the last scene. Other scenes must export silently.
      d.sounds = d.sounds.filter((c) => c.sceneId === d.scenes[2].id)
      const req = {
        kind,
        size: 360,
        quality: 'share',
        scene: index,
        frame: d.scenes[index ?? 0].frames[0],
        audio: sound,
      }
      const out = await renderFile(d, req, new AbortController().signal, () => {})
      return Array.from(new Uint8Array(await out.file.arrayBuffer()))
    },
    { index, sound, kind },
  )
  const input = new Input({ source: new BufferSource(new Uint8Array(data)), formats: [MP4, WEBM] })
  try {
    const v = await input.getPrimaryVideoTrack()
    const a = await input.getPrimaryAudioTrack()
    assert.ok(v)
    const duration = await v.computeDuration()
    console.log(kind, index ?? 'full', duration, a ? 'with sound' : 'silent', data.length, 'bytes')
    assert.ok(Math.abs(duration - expectedSeconds) < 0.08)
    assert.equal(!!a, sound && index !== 1)
    if (a) assert.ok(Math.abs((await a.computeDuration()) - expectedSeconds) < 0.08)
  } finally {
    input.dispose()
  }
}

let server, browser
try {
  server = await createServer({
    server: { host: '127.0.0.1', port: 0, open: false, watch: null, hmr: false },
    logLevel: 'error',
  })
  await server.listen()
  const url = 'http://127.0.0.1:' + server.httpServer.address().port
  browser = await chromium.launch(
    process.env.CHROME_PATH
      ? { headless: true, executablePath: process.env.CHROME_PATH }
      : { channel: 'chrome', headless: true },
  )
  for (const [width, height] of [
    [1366, 800],
    [390, 844],
    [320, 640],
    [980, 700],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 800 })
    try {
      const pane = await open(page, url)
      await ui(page, pane, width)
      console.log('Audio panel', width, height)
      if (width === 1366) {
        await microphone(page)
        await transport(page)
        await audio(page)
        await video(page, 2, true, 1 / 24)
        await video(page, 1, true, 1)
        await video(page, 2, false, 1 / 24)
        await video(page, null, true, 2 + 1 / 24)
        await video(page, 2, true, 1 / 24, 'webm')
      }
    } catch (e) {
      await snap(page, 'error')
      throw e
    } finally {
      await page.close()
    }
  }
  assert.deepEqual(errors, [])
} finally {
  if (errors.length) console.error(errors)
  await browser?.close()
  await server?.close()
}
