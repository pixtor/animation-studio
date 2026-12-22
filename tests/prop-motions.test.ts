import test from 'node:test'
import assert from 'node:assert/strict'
import * as rig from '../src/rig'
import type { RigPoint, RigPose, CharacterId } from '../src/rig'
import type { Arm, Memo } from '../src/rig/choreo/motionMath'
import { smooth } from '../src/rig/choreo/motionMath'
import { prepareProp, propMotion } from '../src/rig/choreo/propMotion'
import catalog from '../src/rig/choreo/propMotions.json'
import dict from '../src/rig/plan.json'

type Id = keyof typeof catalog
const ids = Object.keys(catalog) as Id[]
const distance = (a: RigPoint, b: RigPoint) => Math.hypot(a[0] - b[0], a[1] - b[1])
function take(actor: CharacterId, p: RigPose, k: Arm, id: Id) {
  const memo: Memo = new Map()
  const source = prepareProp(actor, p, k, id)
  return {
    source,
    at: (t: number) =>
      propMotion(
        actor,
        source,
        k,
        {
          id,
          clip: { motion: id, side: k === 'ra' ? 'right' : 'left' },
          notes: [],
          power: 1,
          weight: smooth(t / 0.31) * smooth((1 - t) / 0.26),
          phase: t,
          t,
          direction: k === 'ra' ? 1 : -1,
        },
        memo,
      ),
  }
}

test('automatic grips keep drinks and the ball upright, preserve the opposite hand and never mutate the original pose', () => {
  for (const { id: actor } of rig.characters)
    for (let v = 0; v < 8; v++)
      for (const k of ['ra', 'la'] as const) {
        const other = k === 'la' ? 'ra' : 'la'
        const p = rig.setHand(actor, rig.neutral(actor, v), other, { prop: 16, v: 4 })
        const original = structuredClone(p)
        for (const id of ids) {
          const prepared = prepareProp(actor, p, k, id)
          const { prop } = catalog[id]
          assert.equal(rig.hand(actor, prepared, k).prop, prop)
          assert.equal(prepared.u[other], p.u[other])
          assert.equal(prepared.u.fingers![other], p.u.fingers![other])
          assert.equal(prepared.q, p.q)
          assert.equal(prepared.view, v)
          if ([3, 4, 24].includes(prop)) {
            const { thetaEnd } = rig.kinematics(actor, prepared).limbs[k]
            const sign = rig.hand(actor, prepared, k).v === 2 ? 1 : -1
            assert.ok(
              Math.abs(Math.sin((thetaEnd * Math.PI) / 180) - sign * (k === 'la' ? 1 : -1)) < 0.001,
              [actor, v, k, id, thetaEnd].join('/'),
            )
          } else assert.equal(prepared.u[k], p.u[k])
        }
        assert.deepEqual(p, original)
      }
})

test('20 distinct prop paths for seven actors, eight body views and both arms keep the opposite grip', () => {
  assert.equal(ids.length, 20)
  for (const { id: actor } of rig.characters)
    for (let v = 0; v < 8; v++)
      for (const k of ['ra', 'la'] as const) {
        const other = k === 'ra' ? 'la' : 'ra'
        const p = rig.setHand(actor, rig.neutral(actor, v), other, { prop: 16, v: 2 })
        const base = rig.kinematics(actor, p).limbs[k]
        const paths = new Set<string>()
        for (const id of ids) {
          const tag = [actor, v, k, id].join('/')
          const { prop } = catalog[id]
          assert.ok(prop > 0 && dict.objects[prop], tag)
          const { source, at } = take(actor, p, k, id)
          const saved = structuredClone(source)
          assert.equal(at(0), source)
          assert.equal(at(1), source)
          const path = [0.28, 0.5, 0.68].map((t) => {
            const pose = at(t)
            assert.equal(pose.q, source.q)
            assert.equal(pose.view, v)
            assert.equal(pose.u[other], source.u[other])
            assert.equal(pose.u.rl, source.u.rl)
            assert.equal(pose.u.ll, source.u.ll)
            assert.equal(pose.u.fingers![other], source.u.fingers![other])
            const grip = rig.hand(actor, pose, k)
            assert.equal(grip.prop, prop, tag)
            assert.ok(rig.handAllowed(prop).includes(grip.v), tag)
            const link = rig.kinematics(actor, pose).limbs[k]
            assert.deepEqual(link.s, base.s)
            assert.ok(link.drift < 0.003, tag)
            assert.ok(distance(link.s, link.e) <= distance(base.s, base.e) + 0.001, tag)
            assert.ok(distance(link.e, link.w) <= distance(base.e, base.w) + 0.001, tag)
            return [...link.e, ...link.w].map(Math.round)
          })
          paths.add(JSON.stringify(path))
          assert.deepEqual(source, saved, tag)
        }
        assert.equal(paths.size, ids.length, [actor, v, k].join('/'))
      }
})

test('bottle rim stays at visible lips while the bottom rises and falls', () => {
  for (const { id: actor } of rig.characters)
    for (const v of [0, 1, 2, 6, 7])
      for (const k of ['la', 'ra'] as const) {
        const { at } = take(actor, rig.neutral(actor, v), k, 'bottleSip')
        const angles = [0.39, 0.51, 0.61].map((t) => {
          const p = at(t)
          const { mouth, offset } = rig.drinkAnchors(actor, p, k)
          const { thetaEnd, w } = rig.kinematics(actor, p).limbs[k]
          const theta = (thetaEnd * Math.PI) / 180
          const c = Math.cos(theta),
            s = Math.sin(theta)
          const lip: RigPoint = [
            w[0] + c * offset[0] - s * offset[1],
            w[1] + s * offset[0] + c * offset[1],
          ]
          assert.ok(mouth && distance(lip, mouth) < 0.05, [actor, v, k, t, lip, mouth].join('/'))
          return theta
        })
        assert.ok(Math.cos(angles[1] - angles[0]) < 0.999 && Math.cos(angles[1] - angles[2]) < 0.999)
      }
})

test('the phone shows the screen to the partner, thumb types without releasing the other four fingers', () => {
  for (const { id: actor } of rig.characters)
    for (const k of ['ra', 'la'] as const) {
      const p = rig.neutral(actor, 0)
      const pose = take(actor, p, k, 'showScreen').at(0.58)
      const image = rig.resolve(actor, pose)
      assert.ok(
        image.layers.some(
          (layer) => layer.key === k + 'Itemfar' && layer.paths.some((path) => path.name === 'Экран'),
        ),
      )
      const type = take(actor, p, k, 'phoneType')
      const a = rig.hand(actor, type.at(0.35), k),
        b = rig.hand(actor, type.at(0.43), k)
      assert.notEqual(a.b[4], b.b[4])
      assert.deepEqual(a.b.slice(0, 4), b.b.slice(0, 4))
      assert.equal(a.prop, 10)
      assert.equal(b.prop, 10)
    }
})

test('the rendered item and the hand are both present on the same anatomical arm', () => {
  for (const { id: actor } of rig.characters)
    for (const id of ids) {
      const k = 'ra'
      const image = rig.resolve(actor, take(actor, rig.neutral(actor, 0), k, id).at(0.5))
      assert.ok(
        image.layers.some((l) => l.key === k + 'Itemfar' && l.paths.length),
        actor + ' ' + id,
      )
      const wrist = image.hands[k]!
      assert.ok(distance(wrist.wrist, image.solution.limbs[k].w) < 0.01, actor + ' ' + id)
    }
})
