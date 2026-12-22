import test from 'node:test'
import assert from 'node:assert/strict'
import { frame, newScene, project, uid } from '../src/core/model'
import type { Project, Sound } from '../src/core/model'
import { projectFile, readProject } from '../src/core/persistence'
import { audible, envelope, planAudio, removeSounds } from '../src/core/sceneAudio'
import { themes, musicClips, musicSample, suggestTheme, unscoredScenes } from '../src/core/soundPalette'
import { validate } from '../src/core/validation'
import {
  copyScene,
  changeSound,
  goScene,
  load,
  read,
  removeScene,
  reorderScene,
  undo,
} from '../src/core/store'

function film(...ticks: number[]) {
  const doc = project('Звук', '16:9', 24, false)
  doc.scenes = ticks.map((t, i) => {
    const scene = newScene(doc.format, i + 1, false)
    scene.frames = t ? [{ ...frame(), ticks: t }] : []
    return scene
  })
  return doc
}
function track(doc: Project, n?: number, patch: Partial<Sound> = {}) {
  const media = patch.media ?? uid()
  doc.media[media] ??= {
    id: media,
    name: 'Музыка',
    kind: 'audio',
    duration: 12,
    data: 'data:audio/wav;base64,UklGRg==',
  }
  const clip: Sound = {
    id: uid(),
    media,
    name: 'Звук',
    ...(n !== undefined ? { sceneId: doc.scenes[n].id } : {}),
    start: 0,
    length: 10,
    trim: 0,
    gain: 1,
    muted: false,
    fadeIn: 0,
    fadeOut: 0,
    ...patch,
  }
  doc.sounds.push(clip)
  return clip
}
function cuts(doc: Project, n: number | null = null) {
  return planAudio(doc, n).slices.map(({ clip, start, length, elapsed, duration }) => [
    clip.id,
    start,
    length,
    elapsed,
    duration,
  ])
}

test('scene-relative clips follow the current order, while legacy clips stay on the film clock', () => {
  const d = film(24, 48, 36)
  const all = track(d, undefined, { start: 0.75, length: 3 })
  const local = track(d, 1, { start: 0.25 })
  const last = track(d, 2, { start: 0.5, length: 0.25 })
  assert.deepEqual(cuts(d), [
    [all.id, 0.75, 3, 0, 3],
    [local.id, 1.25, 1.75, 0, 1.75],
    [last.id, 3.5, 0.25, 0, 0.25],
  ])
  assert.deepEqual(cuts(d, 0), [[all.id, 0.75, 0.25, 0, 3]])
  assert.deepEqual(cuts(d, 1), [
    [all.id, 0, 2, 0.25, 3],
    [local.id, 0.25, 1.75, 0, 1.75],
  ])
  assert.deepEqual(cuts(d, 2), [
    [all.id, 0, 0.75, 2.25, 3],
    [last.id, 0.5, 0.25, 0, 0.25],
  ])
  load(d)
  goScene(1)
  reorderScene(1, 0)
  assert.equal(read().s, 0)
  assert.deepEqual(cuts(read().doc), [
    [all.id, 0.75, 3, 0, 3],
    [local.id, 0.25, 1.75, 0, 1.75],
    [last.id, 3.5, 0.25, 0, 0.25],
  ])
  undo()
  assert.deepEqual(cuts(read().doc), cuts(d))
})

test('shortening the scene or changing FPS only changes what is audible, never trims the source', () => {
  const d = film(12, 48, 24)
  const local = track(d, 1, { start: 0.25, trim: 11.5, length: 5 })
  assert.deepEqual(cuts(d), [[local.id, 0.75, 0.5, 0, 0.5]])
  d.scenes[1].frames[0].ticks = 9
  assert.equal(planAudio(d).slices[0].length, 0.125)
  d.fps = 48
  assert.deepEqual(cuts(d), [])
  d.fps = 12
  d.scenes[1].frames[0].ticks = 24
  assert.deepEqual(cuts(d), [[local.id, 1.25, 0.5, 0, 0.5]])
  assert.equal(local.length, 5)
  local.loop = true
  const loop = planAudio(d, 1).slices[0]
  assert.equal(loop.period, 0.5)
  assert.equal(loop.length, 1.75)
  assert.deepEqual(cuts(d, 2), [])
})

test('a looping global soundtrack retains phase and fades across scene changes and export', () => {
  const d = film(24, 24, 24, 24)
  const global = track(d, undefined, {
    start: 0.25,
    trim: 0.125,
    length: 0.5,
    gain: 0.5,
    fadeIn: 1.5,
    fadeOut: 1.5,
    loop: true,
  })
  const second = planAudio(d, 1).slices[0]
  assert.equal(second.elapsed % second.period, 0.25)
  assert.deepEqual(envelope(second, second.elapsed, second.elapsed + second.length), [
    { time: 0, gain: 0.25 },
    { time: 0.75, gain: 0.5 },
    { time: 1, gain: 0.5 },
  ])
  const final = planAudio(d, 3).slices[0]
  assert.deepEqual(envelope(final, final.elapsed, final.elapsed + final.length), [
    { time: 0, gain: 1 / 3 },
    { time: 1, gain: 0 },
  ])
  assert.equal(audible(final), true)
  global.muted = true
  assert.equal(audible(final), false)
  global.muted = false
  global.gain = 0
  assert.equal(audible(final), false)
})

test('a cut that falls exactly between clips has no leakage or false channel', () => {
  const d = film(1, 2, 1)
  const first = track(d, undefined, { length: 1 / d.fps })
  const second = track(d, undefined, { start: 1 / d.fps, length: 2 / d.fps })
  const last = track(d, 2, { start: 1 / d.fps - 1 / 48000, fadeIn: 0.05, fadeOut: 0.05 })
  track(d, 0, { start: 1 / d.fps })
  assert.deepEqual(
    cuts(d, 0).map((x) => x[0]),
    [first.id],
  )
  assert.deepEqual(
    cuts(d, 1).map((x) => x[0]),
    [second.id],
  )
  const tail = planAudio(d, 2)
  assert.equal(tail.slices.length, 1)
  const sample = tail.slices[0]
  assert.equal(sample.clip, last)
  assert.equal(Math.round(sample.length * 48000), 1)
  assert.equal(Math.round((sample.start + sample.length) * 48000), 2000)
  assert.deepEqual(
    envelope(sample, 0, sample.length).map((x) => x.gain),
    [0, 1, 0],
  )
})

test('empty film, empty scenes, invalid scene indices, trimmed silence and removed scene IDs are silent', () => {
  const d = film(0, 0, 1)
  track(d, 0, { loop: true })
  track(d, 1)
  const unknown = track(d, 2, { sceneId: 'missing' })
  track(d, 2, { trim: 12 })
  assert.deepEqual(cuts(d), [])
  assert.deepEqual(cuts(d, 0), [])
  assert.deepEqual(cuts(d, -1), [])
  assert.deepEqual(cuts(d, 4), [])
  d.scenes = []
  assert.deepEqual(planAudio(d), { start: 0, duration: 0, slices: [] })
  assert.equal(d.sounds.includes(unknown), true)
})

test('scene duplication and deletion are atomic and preserve shared media until the last reference', () => {
  const d = film(24, 24)
  const a = track(d, 1, { start: 0.5, loop: true, length: 0.2 })
  const b = track(d, 1, { trim: 2 })
  const global = track(d, undefined, { media: b.media })
  load(d)
  goScene(1)
  copyScene()
  const dup = read().doc,
    scope = dup.scenes[2].id
  const copied = dup.sounds.filter((c) => c.sceneId === scope)
  assert.equal(copied.length, 2)
  assert.equal(dup.sounds.length, 5)
  assert.notEqual(copied[0].id, a.id)
  assert.deepEqual(copied[0], { ...a, sceneId: scope, id: copied[0].id })
  assert.equal(dup.sounds.filter((c) => !c.sceneId).length, 1)
  assert.equal(Object.keys(dup.media).length, 2)
  changeSound(copied[0].id, (c) => {
    c.gain = 0.12
    c.muted = true
  })
  assert.equal(read().doc.sounds.find((c) => c.id === a.id)?.gain, 1)
  removeScene()
  assert.deepEqual(read().doc.sounds, [a, b, global])
  undo()
  assert.equal(read().doc.sounds.length, 5)
  undo(true)
  assert.deepEqual(read().doc.sounds, [a, b, global])
  goScene(1)
  removeScene()
  assert.deepEqual(read().doc.sounds, [global])
  assert.deepEqual(Object.keys(read().doc.media), [global.media])
  undo()
  assert.deepEqual(read().doc.sounds, [a, b, global])
  assert.doesNotThrow(() => validate(read().doc))
})

test('compressed project copy and legacy JSON preserve audio references, timing, fades and mute', async () => {
  const d = film(6, 18)
  const g = track(d, undefined, { muted: true })
  assert.deepEqual((await readProject(new Blob([JSON.stringify(d)]))).sounds, [g])
  const c = track(d, 1, { media: g.media, start: 0.175, fadeOut: 0.1, loop: true })
  const copy = await readProject(projectFile(d))
  copy.id = uid()
  assert.deepEqual(copy.sounds, d.sounds)
  assert.deepEqual(cuts(copy), cuts(d))
  removeSounds(copy, (x) => x.id === g.id)
  assert.ok(copy.media[g.media])
  removeSounds(copy, (x) => x.id === c.id)
  assert.deepEqual(copy.media, {})
  assert.equal(d.sounds.length, 2)
  c.sceneId = 'missing'
  assert.throws(() => validate(d), /не найдена сцена/)
})

test('opt-in score suggests original loops only for scenes without local tracks and reuses WAV media', async () => {
  const d = film(24, 48, 1, 24, 0)
  d.scenes[0].name = 'Парк'
  d.scenes[1].name = 'Тренажёрный зал'
  d.scenes[2].name = 'Лифт'
  d.scenes[3].name = 'Парк'
  assert.deepEqual(d.scenes.slice(0, 4).map(suggestTheme), ['stroll', 'drive', 'comic', 'stroll'])
  assert.equal(d.sounds.length, 0)
  track(d, undefined)
  track(d, 1, { muted: true })
  const picks = unscoredScenes(d)
  assert.deepEqual(
    picks.map((x) => x.theme),
    ['stroll', 'comic', 'stroll'],
  )
  const { media, sounds } = musicClips(d, picks)
  assert.equal(media.length, 2)
  assert.ok(sounds.every((c) => c.loop))
  assert.equal(sounds[0].media, sounds[2].media)
  assert.equal(d.sounds.length, 2)
  for (const m of media) d.media[m.id] = m
  d.sounds.push(...sounds)
  assert.deepEqual(unscoredScenes(d), [])
  assert.equal(musicClips(d, picks).sounds[0].media, sounds[0].media)
  d.scenes.pop() // A draft with no frames is silent but not a serializable scene.
  assert.deepEqual((await readProject(projectFile(d))).sounds, d.sounds)
})

test('all generated themes are distinct valid PCM loops with headroom', () => {
  const recordings = new Set<string>()
  for (const key of Object.keys(themes) as (keyof typeof themes)[]) {
    const { media } = musicSample(key)
    recordings.add(media.data)
    const pcm = Buffer.from(media.data.split(',')[1], 'base64')
    assert.equal(pcm.toString('ascii', 0, 4), 'RIFF')
    assert.equal(pcm.toString('ascii', 8, 12), 'WAVE')
    assert.equal(pcm.readUInt16LE(22), 1)
    assert.equal(pcm.readUInt32LE(24), 24000)
    assert.equal(pcm.readUInt32LE(40), pcm.length - 44)
    assert.equal((pcm.length - 44) / 48000, media.duration)
    let peak = 0
    for (let i = 44; i < pcm.length; i += 2) peak = Math.max(peak, Math.abs(pcm.readInt16LE(i)))
    assert.equal(peak, 28600)
  }
  assert.equal(recordings.size, 4)
})
