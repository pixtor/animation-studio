// A repeatable demonstration of the same selected-channel transition
// that the timeline commits on Shift+T. No API, audio or server writes.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { cycle, mixPose, resolve, setFace } from '../../src/rig'
import { poseAtKey } from '../../src/rig/choreo/pose'
import { castActor, frame, makeBackground, project } from '../../src/core/model'
import { validate } from '../../src/core/validation'
import { previewPart } from '../../src/core/partTween'
import type { Actor, Frame } from '../../src/core/model'
import type { BodyPart } from '../../src/core/partTween'

const doc = project('Эмиль · Приветствие на ходу', '16:9', 24, false)
doc.id = 'walk-and-wave'
const base = castActor(doc.format)
base.id = 'emil-walk'
const walk = cycle('emil', 'walk', 1)
const frames = Array.from({ length: 72 }, (_, i) => {
  const index = Math.floor(i / 3) % 8
  const right = walk[(index + 1) % 8]
  let rig = mixPose('emil', walk[index], right, (i % 3) / 3)
  const smile = Math.min(1, Math.max(0, Math.min((i - 6) / 14, (63 - i) / 17)))
  rig = setFace(rig, 'smile', 54 * smile)
  rig = setFace(rig, 'browL', 38 * smile)
  rig = setFace(rig, 'gazeX', Math.round(26 * smile - 14))
  const blink = Math.max(0, 1 - Math.min(Math.abs(i - 11), Math.abs(i - 48)) / 2.4)
  rig = setFace(setFace(rig, 'blinkL', blink * 100), 'blinkR', blink * 100)
  const actor: Actor = {
    ...base,
    x: 0,
    y: 548,
    scale: 0.86,
    rig,
    motion: { kind: 'walk', phase: index },
  }
  return { ...frame(makeBackground('arena-sunset'), [actor]), id: 'wave-' + (i + 1) }
})
function hero(list: Frame[], index: number) {
  return list[index].layers[0] as Actor
}
// Match the walk to the ground using the sole of the current support foot.
// At a step boundary the old foot stays down until the new one takes over.
const contacts = frames.map((_, i) => {
  const actor = hero(frames, i)
  const feet = resolve(actor.character, actor.rig!).feet
  const x = (k: 'll' | 'rl') => feet[k]!.contacts[1][0] * actor.scale
  return { ll: x('ll'), rl: x('rl') }
})
const travel = [0]
for (let i = 1; i < frames.length; i++) {
  const stance = Math.floor((i - 1) / 12) % 2 ? 'rl' : 'll'
  travel.push(travel[i - 1] + contacts[i - 1][stance] - contacts[i][stance])
}
const origin = (1920 - travel.at(-1)!) / 2
for (let i = 0; i < frames.length; i++) {
  const x = travel[i]
  // Smooth the tiny jumps in the contact point when the shoe drawing changes.
  const smooth = i && i + 1 < frames.length ? (travel[i - 1] + 2 * x + travel[i + 1]) / 4 : x
  assert.ok(Math.abs(smooth - x) < 3)
  hero(frames, i).x = origin + smooth
}

const cues = [
  [19, 26, -67, -148, 5, 0, -6, 69],
  [26, 16, -92, 171, 5, 0, -2, 84],
  [33, 26, -59, -135, 5, 0, -5, 68],
  [40, 18, -96, 168, 5, 0, 1, 79],
  [46, 31, -60, -148, 5, 1, -5, 60],
] as const
for (const [i, upper, lower, roll, view, turn, tilt, spread] of cues) {
  const a = hero(frames, i)
  a.rig = poseAtKey('emil', a.rig!, {
    at: 0,
    body: { la: { upper, lower, roll } },
    face: { turn, roll: tilt },
    hands: { left: { gesture: '5', view, spread } },
  })
  a.rig.u.la.layer = 'over'
}
const keys = [7, ...cues.map((c) => c[0]), 61]
const parts: BodyPart[] = ['la', 'lh', 'head']
for (let j = 1; j < keys.length; j++) {
  const start = keys[j - 1],
    end = keys[j]
  const plan = previewPart(frames, { actor: base.id, start, end, parts, mode: 'smooth' })
  assert.ifError(plan.error)
  for (let i = start + 1; i < end; i++) {
    const prev = hero(frames, i),
      next = hero(plan.frames, i - start)
    for (const name of ['ra', 'rl', 'll'] as const)
      assert.deepEqual(next.rig!.u[name], prev.rig!.u[name])
    assert.equal(next.rig!.q.blinkL, prev.rig!.q.blinkL)
    frames[i] = plan.frames[i - start]
  }
}
const dir = new URL('../../release/', import.meta.url)
await mkdir(dir, { recursive: true })
doc.scenes = [{ id: 'wave', name: 'Приветствие на ходу', frames }]
const data = validate(JSON.parse(JSON.stringify(doc)))
await writeFile(new URL('walk-and-wave.slon', dir), JSON.stringify(data))
console.log('walk-and-wave.slon', frames.length, 'drawings', keys.map((i) => i + 1).join(' → '))
