import test from 'node:test'
import assert from 'node:assert/strict'
import * as rig from '../src/rig'
import type { RigPoint } from '../src/rig'
import catalog from '../src/rig/choreo/armMotions.json'
import { facePoint } from '../src/rig/choreo/body.mjs'
import { compileMotion } from '../src/rig/choreo/playMotion'
import { lane, motionInfo } from '../src/rig/choreo/motions.mjs'

const ids = Object.keys(catalog) as (keyof typeof catalog)[]
const distance = (a: RigPoint, b: RigPoint) => Math.hypot(a[0] - b[0], a[1] - b[1])
const arms = [
  ['right', 'ra', 'la'],
  ['left', 'la', 'ra'],
] as const

test('28 arm tracks use distinct trajectories on both sides of the cast without moving other joints', () => {
  assert.equal(ids.length, 28)
  for (const { id } of rig.characters)
    for (let v = 0; v < 8; v++) {
      const p = rig.neutral(id, v)
      const before = structuredClone(p)
      for (const [side, k, other] of arms) {
        const positions = new Set<string>()
        const original = rig.kinematics(id, p).limbs[k]
        for (const motion of ids) {
          const label = [id, v, k, motion].join('/')
          assert.ok(motionInfo[motion].sided && !motionInfo[motion].digits, label)
          assert.equal(lane({ motion, side }), 'arm.' + side)
          const take = compileMotion(id, [{ motion, side }])!
          assert.equal(take.sample(p, 0), p)
          assert.equal(take.sample(p, 1), p)
          const path = [0.28, 0.5, 0.68].map((t) => {
            const a = take.sample(p, t)
            assert.equal(a.view, v)
            assert.equal(a.u[other], p.u[other])
            assert.equal(a.u.fingers, p.u.fingers)
            assert.equal(a.q, p.q)
            assert.equal(a.u.rl, p.u.rl)
            assert.equal(a.u.ll, p.u.ll)
            const b = rig.kinematics(id, a).limbs[k]
            assert.deepEqual(b.s, original.s)
            assert.ok(b.drift < 0.003, label)
            const upper = distance(b.s, b.e),
              lower = distance(b.e, b.w)
            assert.ok(
              upper <= distance(original.s, original.e) + 0.001 &&
                lower <= distance(original.e, original.w) + 0.001,
              label,
            )
            const cosine =
              ((b.e[0] - b.s[0]) * (b.w[0] - b.e[0]) + (b.e[1] - b.s[1]) * (b.w[1] - b.e[1])) /
              (upper * lower)
            assert.ok(cosine >= Math.cos((153 * Math.PI) / 180), label)
            if (t === 0.5)
              assert.ok(Math.max(distance(b.w, original.w), distance(b.e, original.e)) > 35, label)
            return [...b.e, ...b.w].map(Math.round)
          })
          positions.add(JSON.stringify(path))
        }
        assert.equal(positions.size, ids.length, id + ' ' + v + ' ' + k)
      }
      assert.deepEqual(p, before)
    }
})

test('the podcast elbow stays on the table through two beats, including the seam', () => {
  for (const { id } of rig.characters)
    for (const [side, k] of arms) {
      const p = rig.action(id, rig.neutral(id, k === 'ra' ? 7 : 1), 'sit', 1)
      const rest = compileMotion(id, [{ motion: 'deskRest', side, hold: true }])!.sample(p, 1)
      const base = rig.kinematics(id, rest).limbs[k]
      assert.ok(Math.abs(base.e[1] - base.w[1]) < 0.001)
      const take = compileMotion(id, [{ motion: 'tableBeat', side, repeat: 2 }])!
      for (let i = 0; i <= 24; i++) {
        const next = take.sample(rest, i / 24)
        const { e, w } = rig.kinematics(id, next).limbs[k]
        assert.ok(distance(e, base.e) < 0.001, id)
        if (i % 12 === 0) assert.ok(distance(w, base.w) < 0.001, id)
        if (i % 12 === 6) assert.ok(w[1] < base.w[1] - 50, id)
      }
    }
})

test('palms meet the moving head and the drawn sleeves still end at their wrists', () => {
  for (const { id } of rig.characters)
    for (const [side, k] of arms) {
      const p = rig.neutral(id, k === 'ra' ? 7 : 1)
      for (const [motion, tag] of [
        ['earCup', 'ear'],
        ['coverMouth', 'mouth'],
      ] as const) {
        const next = compileMotion(id, [
          { motion, side },
          { motion: 'tilt', side, strength: 0.4 },
        ])!.sample(p, 0.5)
        const { solution, hands, layers } = rig.resolve(id, next)
        const target = facePoint(id, next, solution.body.head, k === 'ra' ? -1 : 1, tag)
        const hand = hands[k]!
        assert.ok(distance(hand.socket, target) < 12, id + ' ' + motion)
        assert.ok(distance(hand.wrist, solution.limbs[k].w) < 0.01)
        assert.equal(hand.fingers.length, 5)
        assert.ok(layers.every((l) => l.paths.every((path) => !/(NaN|Infinity)/.test(path.d))))
      }
    }
})

test('a half-strength wipe crosses the shoulder angle seam continuously', () => {
  for (const [side, k] of arms) {
    const p = rig.neutral('vlad', k === 'ra' ? 7 : 1)
    const take = compileMotion('vlad', [{ motion: 'wipeBrow', side, strength: 0.55 }])!
    let prev = rig.kinematics('vlad', p).limbs[k].w
    for (let i = 1; i <= 80; i++) {
      const wrist = rig.kinematics('vlad', take.sample(p, i / 80)).limbs[k].w
      assert.ok(distance(prev, wrist) < 48, side + ' ' + i)
      prev = wrist
    }
  }
})
