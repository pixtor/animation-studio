import test from 'node:test'
import assert from 'node:assert/strict'
import * as rig from '../src/rig'
import { compileMotion } from '../src/rig/choreo/playMotion'
import catalog from '../src/rig/choreo/legMotions.json'

const ids = Object.keys(catalog) as (keyof typeof catalog)[]
const legs = ['rl', 'll'] as const
const distance = (a: rig.RigPoint, b: rig.RigPoint) => Math.hypot(a[0] - b[0], a[1] - b[1])

test('17 leg motions stay in reach across the cast and all projections without rotating the upper body', () => {
  assert.equal(ids.length, 17)
  for (const { id: actor } of rig.characters)
    for (let v = 0; v < 8; v++) {
      const p = rig.neutral(actor, v)
      const base = rig.kinematics(actor, p).limbs
      const paths = new Set<string>()
      for (const motion of ids) {
        const play = compileMotion(actor, [{ motion, side: v % 2 ? 'left' : 'right', strength: 1.25 }])!
        assert.equal(play.sample(p, 0), p)
        assert.equal(play.sample(p, 1), p)
        const label = [actor, v, motion].join('/')
        const keys = []
        for (const t of [0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875]) {
          const pose = play.sample(p, t)
          assert.equal(pose.view, v)
          assert.equal(pose.u.ra, p.u.ra)
          assert.equal(pose.u.la, p.u.la)
          assert.equal(pose.u.waist, p.u.waist)
          assert.equal(pose.q, p.q)
          const skeleton = rig.kinematics(actor, pose)
          const contacts = []
          for (const k of legs) {
            const { s, e, w, drift } = skeleton.limbs[k]
            const rest = base[k]
            assert.ok(drift < 0.003, label)
            // Frontal IK rounds the projected knee, up to 0.05 px near full extension.
            assert.ok(distance(s, e) <= distance(rest.s, rest.e) + 0.1, label)
            assert.ok(distance(e, w) <= distance(rest.e, rest.w) + 0.1, label)
            assert.ok(w[1] <= rest.w[1] + 0.01, label)
            contacts.push(Math.abs(w[1] - rest.w[1]) < 0.01)
            keys.push(...s, ...w)
          }
          if (motion !== 'splitHop' && motion !== 'tuckJump') assert.ok(contacts.some(Boolean), label)
        }
        paths.add(JSON.stringify(keys.map(Math.round)))
      }
      assert.equal(paths.size, ids.length, actor + ' ' + v)
    }
})

test('a lunge plants the leading shoe before transferring weight and keeps the rear foot fixed', () => {
  for (const { id: actor } of rig.characters) {
    const p = rig.neutral(actor, 2)
    const base = rig.resolve(actor, p)
    const play = compileMotion(actor, [{ motion: 'lunge', side: 'left' }])!
    const land = rig.resolve(actor, play.sample(p, 0.35))
    const press = rig.resolve(actor, play.sample(p, 0.55))
    assert.ok(press.solution.body.hip[1] > land.solution.body.hip[1] + 20)
    for (const k of legs) {
      assert.ok(Math.abs(press.feet[k]!.low - base.feet[k]!.low) < 0.01)
      assert.ok(distance(land.feet[k]!.bones.A, press.feet[k]!.bones.A) < 0.01)
    }
    assert.ok(distance(press.feet.rl!.bones.A, base.feet.rl!.bones.A) < 0.01)
  }
})

test('both soles leave the ground in a tuck jump and return before the knees absorb the landing', () => {
  for (let v = 0; v < 8; v++) {
    const p = rig.neutral('emil', v)
    const base = rig.resolve('emil', p)
    const play = compileMotion('emil', [{ motion: 'tuckJump' }])!
    const at = (t: number) => rig.resolve('emil', play.sample(p, t))
    const high = at(0.5),
      land = at(0.74),
      bend = at(0.85)
    for (const k of legs) {
      assert.ok(high.feet[k]!.low < base.feet[k]!.low - 120)
      assert.ok(Math.abs(land.feet[k]!.low - base.feet[k]!.low) < 0.01)
      assert.ok(distance(bend.feet[k]!.bones.A, base.feet[k]!.bones.A) < 0.01)
    }
    assert.ok(bend.solution.body.hip[1] > land.solution.body.hip[1] + 50)
  }
})

test('pins protect the entire motion and allow lifting the opposite foot', () => {
  const p = rig.setPin('emil', rig.neutral('emil', 7), 'rl', true)
  const notes: string[] = []
  const blocked = compileMotion('emil', [{ motion: 'stomp' }], notes)!
  for (const t of [0.05, 0.35, 0.5, 0.85]) assert.equal(blocked.sample(p, t), p)
  assert.equal(notes.length, 1)
  const allowed = compileMotion('emil', [{ motion: 'kneeLift', side: 'left', hold: true }])!
  const out = allowed.sample(p, 1)
  assert.equal(out.u.rl, p.u.rl)
  assert.ok(distance(rig.kinematics('emil', out).limbs.rl.w, p.u.rl.aim!) < 0.01)
  assert.ok(rig.kinematics('emil', out).limbs.ll.w[1] < p.u.rl.aim![1] - 100)
})
