import test from 'node:test'
import assert from 'node:assert/strict'
import * as rig from '../src/rig'
import type { RigPoint } from '../src/rig'
import catalog from '../src/rig/choreo/torsoMotions.json'
import { compileMotion } from '../src/rig/choreo/playMotion'
import { lane, motionInfo } from '../src/rig/choreo/motions.mjs'

const ids = Object.keys(catalog) as (keyof typeof catalog)[]
const distance = (a: RigPoint, b: RigPoint) => Math.hypot(a[0] - b[0], a[1] - b[1])

test('12 torso tracks move the shoulders and head independently of the pelvis in every view', () => {
  assert.equal(ids.length, 12)
  for (const { id } of rig.characters)
    for (let view = 0; view < 8; view++) {
      const p = rig.neutral(id, view)
      const original = structuredClone(p)
      const home = rig.kinematics(id, p)
      const paths = new Set<string>()
      for (const motion of ids) {
        const label = [id, view, motion].join('/')
        assert.equal(lane({ motion }), 'torso')
        const take = compileMotion(id, [{ motion }])!
        assert.equal(take.sample(p, 0), p)
        assert.equal(take.sample(p, 1), p)
        let peak = 0
        const trace = [0.18, 0.34, 0.5, 0.68, 0.78].map((t) => {
          const next = take.sample(p, t)
          assert.equal(next.q, p.q)
          assert.equal(next.opt, p.opt)
          assert.equal(next.u.ra, p.u.ra)
          assert.equal(next.u.la, p.u.la)
          const { body, limbs } = rig.kinematics(id, next)
          assert.deepEqual(body.hip, home.body.hip)
          for (const k of ['rl', 'll'] as const) {
            assert.deepEqual(limbs[k], home.limbs[k], label)
          }
          peak = Math.max(
            peak,
            distance(home.body.head, body.head),
            distance(home.limbs.ra.s, limbs.ra.s),
            distance(home.limbs.la.s, limbs.la.s),
          )
          return [...body.head, ...limbs.ra.s, ...limbs.la.s].map(Math.round)
        })
        assert.ok(peak > 8, label + ' ' + peak)
        paths.add(JSON.stringify(trace))
      }
      assert.equal(paths.size, ids.length, id + ' ' + view)
      assert.deepEqual(p, original)
    }
})

test('held bows preserve the rendered soles and locked arm supports veto the entire torso track', () => {
  for (const { id } of rig.characters)
    for (let view = 0; view < 8; view++) {
      const p = rig.setPin(id, rig.setPin(id, rig.neutral(id, view), 'rl', true), 'll', true)
      const before = rig.resolve(id, p)
      const after = rig.resolve(id, compileMotion(id, [{ motion: 'bow', hold: true }])!.sample(p, 1))
      assert.deepEqual(after.feet, before.feet)
      assert.deepEqual(after.solution.limbs.ll, before.solution.limbs.ll)
      assert.deepEqual(after.solution.limbs.rl, before.solution.limbs.rl)
      for (const k of ['ra', 'la'] as const) {
        const locked = rig.setPin(id, p, k, true)
        for (const motion of ids) {
          const notices: string[] = []
          const next = compileMotion(id, [{ motion }], notices)!.sample(locked, 0.5)
          assert.equal(next, locked)
          assert.match(notices.join(' '), /опору рук/)
        }
      }
    }
})

test('a conversational lean keeps the face level, a shoulder lift raises the requested side', () => {
  for (const { id } of rig.characters)
    for (const side of ['left', 'right'] as const) {
      const p = rig.neutral(id, 0)
      const home = rig.kinematics(id, p)
      const n = side === 'right' ? 1 : -1
      const near = compileMotion(id, [{ motion: 'leanIn', side }])!.sample(p, 0.5)
      assert.ok(n * (rig.kinematics(id, near).body.head[0] - home.body.head[0]) > 45)
      assert.ok(Math.abs(near.u.waist + near.u.chest + near.u.neck) < 0.001)
      const raised = compileMotion(id, [{ motion: 'shoulderLift', side }])!.sample(p, 0.34)
      const k = side === 'right' ? 'la' : 'ra'
      assert.ok(rig.kinematics(id, raised).limbs[k].s[1] < home.limbs[k].s[1] - 8)
    }
})

test('torso cycles return cleanly at each repetition and retain pre-existing manual angles', () => {
  const p = rig.neutral('emil', 7)
  Object.assign(p.u, { waist: 44, chest: 27, neck: -44 })
  for (const motion of ids) {
    const take = compileMotion('emil', [{ motion, repeat: 2 }])!
    const left = take.sample(p, 0.5 - 1e-6)
    const right = take.sample(p, 0.5 + 1e-6)
    for (const k of ['waist', 'chest', 'neck'] as const) {
      assert.ok(Math.abs(p.u[k] - left.u[k]) < 0.001, motion + ' ' + k)
      assert.ok(Math.abs(p.u[k] - right.u[k]) < 0.001, motion + ' ' + k)
    }
    if (motionInfo[motion].cyclic) assert.deepEqual(take.sample(p, 0.25), take.sample(p, 0.75))
  }
})
