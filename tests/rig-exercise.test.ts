import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Body } from '../src/core/model'
import { motionFile } from '../src/core/validation'
import { characters, hand, neutral, resolve } from '../src/rig'
import type { CharacterId, RigPoint } from '../src/rig'
import { exercise } from '../src/rig/choreo/exercise'

const cast = characters.map((c) => c.id)
const near = (a: number, b: number, tolerance = 0.01) => assert.ok(Math.abs(a - b) < tolerance, a + ' ≠ ' + b)
const draw = (id: CharacterId, n: number, set: Body = 'rest') => resolve(id, exercise(id, set, n)!)
const dist = (a: RigPoint, b: RigPoint) => Math.hypot(a[0] - b[0], a[1] - b[1])
const sides = ['ra', 'la'] as const
const legs = ['rl', 'll'] as const

test('exercise phases survive the motion-file round trip for every actor', () => {
  const sizes: [Body, number][] = [
    ['rest', 90],
    ['curls', 13],
    ['curlProfile', 3],
    ['sport', 9],
  ]
  for (const id of cast) {
    let count = 0
    for (const [set, length] of sizes) {
      assert.equal(exercise(id, set, -1), undefined)
      assert.equal(exercise(id, set, length), undefined)
      for (let index = 0; index < length; index++) {
        const skip =
          (set === 'rest' && index >= 15 && index <= 19) || (set === 'sport' && index >= 3 && index <= 5)
        const p = exercise(id, set, index)
        if (skip) {
          assert.equal(p, undefined)
          continue
        }
        assert.ok(p)
        const clip = {
          type: 'slonyata-motion',
          version: 1,
          title: p.label,
          character: id,
          fps: 24,
          frames: [{ pose: p, ticks: 1 }],
        }
        const next = motionFile.parse(JSON.parse(JSON.stringify(clip))).frames[0].pose
        assert.equal(next.view, next.u.view)
        const scene = resolve(id, next)
        assert.ok(scene.layers.length > 0)
        if (!scene.pair) near(Math.max(scene.feet.ll!.low, scene.feet.rl!.low), 972)
        for (const k of [...sides, ...legs]) {
          const limb = scene.solution.limbs[k]
          assert.ok([...limb.s, ...limb.e, ...limb.w, limb.drift].every(Number.isFinite))
          assert.ok(limb.drift < 0.01)
        }
        count++
      }
    }
    assert.equal(count, 107)
  }
  for (const set of ['walk', 'press', 'poses', 'toasts', 'actions'] as const)
    assert.equal(exercise('emil', set, 0), undefined)
  const moved = exercise('emil', 'rest', 30)!
  moved.u.ra.swing = 123
  moved.u.fingers!.ra!.b[0] = 100
  const fresh = exercise('emil', 'rest', 30)!
  assert.notEqual(fresh.u.ra.swing, 123)
  assert.notEqual(fresh.u.fingers!.ra!.b[0], 100)
})

test('the pickup meets the loose weight, closes four fingers and thumb, then raises it from the same point', () => {
  for (const id of cast) {
    const floor = draw(id, 0)
    let previous = floor.hands.ra!.socket[1]
    for (let i = 1; i <= 4; i++) {
      const d = draw(id, i)
      assert.equal(d.hands.ra!.q.prop, 0)
      assert.ok(d.hands.ra!.socket[1] > previous)
      previous = d.hands.ra!.socket[1]
      for (const k of legs) near(dist(d.solution.limbs[k].w, floor.solution.limbs[k].w), 0)
    }
    const before = [0, 0, 0, 0, 0]
    for (let i = 30; i <= 34; i++) {
      const d = draw(id, i),
        h = d.hands.ra!
      near(dist(h.socket, [217, 928]), 0)
      assert.equal(h.q.prop, 2)
      const keys = d.layers.map((l) => l.key)
      const at = keys.indexOf('raItemfar')
      assert.ok(at > keys.indexOf('raHand') && at < keys.indexOf('raTips'))
      for (let j = 0; j < 5; j++) {
        assert.ok(h.q.b[j] > before[j])
        before[j] = h.q.b[j]
      }
    }
    previous = 929
    for (let i = 5; i <= 9; i++) {
      const d = draw(id, i)
      const h = d.hands.ra!
      assert.equal(h.q.prop, 2)
      if (i === 5) near(dist(h.socket, [217, 928]), 0)
      assert.ok(h.socket[1] < previous)
      previous = h.socket[1]
    }
    near(dist(draw(id, 9).hands.ra!.socket, draw(id, 0, 'curls').hands.ra!.socket), 0)
  }
})

test('frontal and profile curls show distinct projections and an ascending path', () => {
  for (const id of cast) {
    let last = Infinity
    for (let i = 0; i < 13; i++) {
      const d = draw(id, i, 'curls')
      const h = d.hands.ra!
      assert.equal(h.q.prop, 2)
      assert.equal(h.q.side, 'Правая')
      assert.ok(h.socket[1] < last)
      if (i === 7) assert.equal(h.q.v, 9)
      last = h.socket[1]
    }
    last = Infinity
    for (let i = 0; i < 3; i++) {
      const p = exercise(id, 'curlProfile', i)!
      const h = resolve(id, p).hands.la!
      assert.equal(p.view, 2)
      assert.equal(h.q.v, 3)
      assert.equal(h.q.prop, 2)
      assert.ok(h.socket[1] < last)
      last = h.socket[1]
    }
  }
})

test('the rail stays between both hands with eyes clear and chin over the bar', () => {
  for (const id of cast) {
    let y = Infinity
    for (let i = 20; i <= 24; i++) {
      const d = draw(id, i)
      const pair = d.pair!
      assert.equal(pair.kind, 'rail')
      assert.deepEqual(pair.center, [427, 36])
      assert.ok(d.solution.body.head[1] < y)
      y = d.solution.body.head[1]
      for (const [side, k] of sides.entries()) near(dist(d.hands[k]!.socket, pair.targets[side]), 0)
      const eyes = d.layers.filter((z) => /eye|глаз/i.test(z.key + z.name)).flatMap((l) => l.paths)
      const ys = eyes.flatMap((p) =>
        (p.d.match(/-?\d+(?:\.\d+)?/g) ?? []).filter((_, j) => j % 2).map(Number),
      )
      if (ys.length) assert.ok(Math.min(...ys) > 44 || Math.max(...ys) < 28)
    }
    assert.ok(y < 12)
  }
})

test('bench, watch and grocery movements keep their different hand contacts', () => {
  for (const id of cast) {
    const seated = draw(id, 69)
    assert.ok(draw(id, 65).solution.body.hip[1] + 90 < seated.solution.body.hip[1])
    let previous = Infinity
    for (let i = 70; i <= 74; i++) {
      const p = exercise(id, 'rest', i)!
      const d = resolve(id, p)
      assert.ok(d.hands.la!.socket[1] < previous)
      previous = d.hands.la!.socket[1]
      near(dist(d.hands.ra!.socket, seated.hands.ra!.socket), 0)
      for (const k of legs) near(dist(d.solution.limbs[k].w, seated.solution.limbs[k].w), 0)
      assert.ok(d.layers.some((l) => /watch/i.test(l.key)))
    }
    const atRest = draw(id, 80)
    for (let i = 75; i <= 89; i++) {
      const p = exercise(id, 'rest', i)!
      for (const k of sides) assert.equal(hand(id, p, k).p, 'Гриф')
    }
    const one = draw(id, 84),
      both = draw(id, 89)
    assert.ok(atRest.hands.ra!.socket[1] - one.hands.ra!.socket[1] > 240)
    assert.ok(dist(atRest.hands.la!.socket, one.hands.la!.socket) < 16)
    for (let i = 82; i <= 84; i++) assert.ok(draw(id, i).hands.ra!.socket[0] >= 185)
    assert.ok(one.solution.limbs.ra.e[0] - one.hands.ra!.socket[0] > 78)
    for (const k of sides) {
      assert.ok(atRest.hands[k]!.socket[1] - both.hands[k]!.socket[1] > 240)
      const outward = k === 'ra' ? -1 : 1
      assert.ok(outward * (both.hands[k]!.socket[0] - both.solution.limbs[k].e[0]) > 78)
    }
  }
})

test('Ivan’s removable watch tracks the left wrist without modifying ordinary artwork', () => {
  const regular = neutral('ivan', 0)
  assert.ok(!resolve('ivan', regular).layers.some((l) => l.key === 'watch'))
  for (const i of [1, 20, 30, 39, 45, 59, 69, 72, 74, 89]) {
    const p = exercise('ivan', 'rest', i)!
    const d = resolve('ivan', p)
    const clean = resolve('ivan', { ...p, opt: { ...p.opt, clock: false } })
    assert.equal(d.layers.filter((l) => l.key === 'watch').length, 1)
    near(dist(d.pins.watch, d.hands.la!.wrist), 0)
    assert.deepEqual(
      d.layers.filter((l) => l.key !== 'watch'),
      clean.layers,
    )
  }
})
