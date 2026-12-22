import test from 'node:test'
import assert from 'node:assert/strict'
import { characters, neutral, resolve } from '../src/rig'
import type { RigPose, CharacterId } from '../src/rig'
import { faceMotion } from '../src/rig/choreo/faceMotion'
import faces from '../src/rig/choreo/faceMotions.json'
import { smooth } from '../src/rig/choreo/motionMath'

type Id = keyof typeof faces
const ids = Object.keys(faces) as Id[]
function sample(p: RigPose, id: Id, t = 0.5, direction: 1 | -1 = 1, power = 1) {
  return faceMotion(p, {
    id,
    t,
    phase: t,
    direction,
    power,
    notes: [],
    clip: { motion: id, side: direction === 1 ? 'right' : 'left' },
    weight: power * smooth(t / 0.31) * smooth((1 - t) / 0.26),
  })
}

function paths(actor: CharacterId, p: RigPose) {
  const { layers } = resolve(actor, p)
  return layers
    .filter((l) => /eye|mouth|brow|head/i.test(l.key))
    .flatMap((l) => l.paths.map((x) => x.d))
    .join('|')
}

test('51 facial clips produce different rendered curves on every front-facing character', () => {
  assert.equal(ids.length, 51)
  assert.equal(ids.filter((id) => faces[id].channel === 'head').length, 16)
  for (const { id: actor } of characters) {
    const base = neutral(actor, 0)
    const before = structuredClone(base)
    const seen = new Map([[paths(actor, base), 'neutral']])
    for (const id of ids) {
      const clip = sample(base, id)
      const drawing = paths(actor, clip)
      const label = actor + ' / ' + id
      assert.ok(drawing && !/NaN|Infinity/.test(drawing), label)
      assert.ok(!seen.has(drawing), label + ' coincides with ' + seen.get(drawing))
      seen.set(drawing, id)
      assert.equal(sample(base, id, 0), base)
      assert.equal(sample(base, id, 1), base)
      if (id === 'tongueOut') {
        assert.ok(
          resolve(actor, clip).layers.some((l) => l.paths.some((x) => x.name === 'Язык')),
          label,
        )
      }
    }
    assert.deepEqual(base, before)
  }
})

test('neck offsets preserve the limbs and facial channels remain independent across all views', () => {
  const fields: Record<string, string[]> = {
    head: ['turn', 'roll', 'pitch'],
    blink: ['blinkL', 'blinkR', 'look'],
    glance: ['gazeX', 'gazeY', 'converge', 'pupil'],
    brows: ['brow', 'browL', 'browR', 'tiltL', 'tiltR', 'arch'],
    mouth: ['mouth', 'jaw', 'teeth', 'tongue', 'smile', 'smirk', 'wide', 'cheeks'],
  }
  for (let view = 0; view < 8; view++) {
    const base = neutral('emil', view)
    for (const id of ids) {
      const entry = faces[id]
      const lane = 'lane' in entry ? entry.lane : entry.channel
      for (const direction of [1, -1] as const)
        for (const t of [0.18, 0.33, 0.51, 0.72, 0.88]) {
          const { q, u } = sample(base, id, t, direction, 1.25)
          for (const key of Object.keys(q) as (keyof RigPose['q'])[]) {
            if (!fields[lane].includes(key)) assert.equal(q[key], base.q[key], id + ' / ' + key)
          }
          if (lane !== 'head') assert.equal(u, base.u)
          else {
            assert.equal(u.head, q.roll)
            for (const limb of ['la', 'ra', 'll', 'rl'] as const) assert.equal(u[limb], base.u[limb])
            assert.ok(Math.abs(u.neck) <= 55 && Math.abs(q.roll) <= 35)
            assert.ok(Number.isInteger(q.turn) && q.turn >= 0 && q.turn < 12)
          }
          assert.ok(
            q.jaw >= 0 && q.jaw <= 100 && q.pupil >= -65 && q.pupil <= 80 && Math.abs(q.converge) <= 80,
          )
          for (const v of Object.values(q)) if (typeof v === 'number') assert.ok(Math.abs(v) <= 100, id)
        }
    }
  }
})

test('podcast reaction combines a phone reread, wink, eyebrow and smile on the requested side', () => {
  const base = neutral('emil', 0)
  const turn = sample(base, 'micLean')
  assert.ok(turn.u.neck > 0 && turn.q.pitch > 0)
  const read = (t: number) => sample(turn, 'phoneRead', t)
  assert.ok(read(0.41).q.gazeX > read(0.52).q.gazeX && read(0.52).q.gazeX < read(0.8).q.gazeX)
  for (const d of [1, -1] as const) {
    const react = (p: RigPose, id: Id) => sample(p, id, 0.5, d)
    const a = (['wink', 'oneBrow', 'smirk'] as Id[]).reduce(react, read(0.5))
    const b = (['smirk', 'oneBrow', 'wink', 'phoneRead'] as Id[]).reduce(react, turn)
    assert.deepEqual(a, b)
    assert.equal(a.q.gazeY, read(0.5).q.gazeY)
    assert.ok(d * (a.q.blinkR - a.q.blinkL) > 0 && d * (a.q.browR - a.q.browL) > 0)
    assert.ok(d * a.q.smirk < 0)
  }
})
