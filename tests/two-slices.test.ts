import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { twoSlices } from '../src/core/twoSlices'
import { totalTicks, type Actor, type Frame } from '../src/core/model'
import { planAudio } from '../src/core/sceneAudio'
import { validate } from '../src/core/validation'
import { hand } from '../src/rig'
import { movementSpan, previewMotion } from '../src/rig/choreo/editMotion'

const files = ['question', 'answer', 'emil', 'steps-emil', 'steps-timer', 'steps-koresh']
const audio = Object.fromEntries(
  files.map((file) => {
    const data = readFileSync(new URL('../public/two-slices/' + file + '.mp3', import.meta.url))
    return [file, 'data:audio/mpeg;base64,' + data.toString('base64')]
  }),
)
const doc = validate(JSON.parse(JSON.stringify(twoSlices(audio))))
const [question, answer, entrance, pause, exit] = doc.scenes.map((s) => s.frames)
const actors = (f: Frame) => f.layers.filter((l): l is Actor => l.kind === 'actor')
const actor = (f: Frame, role: string) => actors(f).find((a) => a.character === role)!
const caption = (f: Frame) => f.layers.find((l) => l.kind === 'text')?.text

test('Two slices keeps the clean dialogue, counting gesture and pauses in sync with scene audio', () => {
  assert.equal(totalTicks(doc) / doc.fps, 12)
  assert.deepEqual(
    doc.scenes.map((_, i) => planAudio(doc, i).slices.length),
    [1, 1, 3, 0, 1],
  )
  assert.equal(new Set(doc.sounds.map((s) => s.media)).size, 6)
  assert.deepEqual(
    [...new Set(doc.scenes.flatMap((s) => s.frames.map(caption)).filter(Boolean))],
    ['А пиццу как делим?', 'Ну, нас четверо.', 'По два куска.', 'Нам тут левые челики не нужны!'],
  )
  for (const [i, role] of ['ilya', 'koresh', 'emil'].entries()) {
    const frames = doc.scenes[i].frames
    const speaker = actor(frames[0], role)
    const voice = planAudio(doc, i).slices.find((s) => s.clip.name.startsWith(speaker.name + ' · '))!
    assert.equal(
      voice.start * doc.fps,
      frames.findIndex((f) => caption(f)),
    )
    assert.equal(voice.length, voice.clip.length)
    assert.ok(new Set(frames.map((f) => actor(f, role).rig!.q.mouth)).size > 3)
    assert.ok(frames.filter((f) => !caption(f)).every((f) => actor(f, role).rig!.q.mouth === 0))
  }
  assert.equal(hand('koresh', actor(answer[8], 'koresh').rig!, 'ra').p, '4')
  assert.equal(hand('koresh', actor(answer[20], 'koresh').rig!, 'ra').p, '2')
  assert.ok(pause.every((f) => !caption(f)))
})

test('Emil enters first, Timer walks in mid-line and only Koresh walks off', () => {
  for (const f of [...question, ...answer, ...pause])
    assert.deepEqual(
      actors(f).map((a) => a.character),
      ['koresh', 'ilya'],
    )
  const first = entrance.findIndex((f) => actor(f, 'timur'))
  assert.equal(first, entrance.findIndex((f) => caption(f)) + 6)
  assert.equal(
    planAudio(doc, 2).slices.find((s) => s.clip.name === 'Шаги · Тимер')!.start * doc.fps,
    first,
  )
  for (const [role, frames] of [
    ['emil', entrance],
    ['timur', entrance.slice(first)],
    ['koresh', exit],
  ] as const) {
    const walking = frames.map((f) => actor(f, role)).filter((a) => a?.rig?.gait)
    assert.ok(walking.length >= 8)
    assert.ok(walking.every((a, i) => a.rig!.gait!.kind === 'walk' && (!i || a.x < walking[i - 1].x)))
    assert.ok(role === 'koresh' ? walking.at(-1)!.x < 0 : walking[0].x > 1920)
  }
  assert.deepEqual(
    actors(exit.at(-1)!).map((a) => a.character),
    ['ilya', 'emil', 'timur'],
  )
  for (const f of [...entrance, ...exit]) {
    const emil = actor(f, 'emil')
    assert.equal(emil.rig!.outfit, 'resort')
    assert.equal(emil.movement!.base.outfit, 'resort')
  }
})

test('Muting an arm after import preserves the gait, voice, outfit and other actors', () => {
  const emil = actor(entrance[30], 'emil')
  const tracks = emil.movement!.tracks.map((t) =>
    t.motion === 'speechChop' ? { ...t, muted: true } : t,
  )
  const span = movementSpan(entrance, 30, emil)
  const muted = previewMotion(entrance, {
    actor: emil,
    tracks,
    ...span,
    id: 'edit',
    fps: doc.fps,
    duration: 1,
  })
  assert.equal(muted.error, undefined)
  assert.equal(muted.frames.length, entrance.length)
  assert.ok(muted.changed > 0 && muted.changed < entrance.length)
  assert.notDeepEqual(actor(muted.frames[30], 'emil').rig!.u.la, emil.rig!.u.la)
  for (const [i, f] of muted.frames.entries()) {
    const updated = actor(f, 'emil').rig!
    const original = actor(entrance[i], 'emil').rig!
    assert.equal(updated.outfit, 'resort')
    assert.deepEqual(updated.gait, original.gait)
    assert.equal(updated.q.mouth, original.q.mouth)
    assert.deepEqual(actor(f, 'timur'), actor(entrance[i], 'timur'))
  }
})
