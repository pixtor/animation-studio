import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as R from '../src/rig'
import { handsPrompt, handsSchema, poseHands } from '../src/rig/choreo/hands.mjs'
import type { HandsCue } from '../src/rig/choreo/hands.mjs'

const sides = ['ra', 'la'] as const
const apply = (id: string, p: R.RigPose, cue: HandsCue, notes: string[] = []) =>
  poseHands(R, id, p, cue, notes)

function assertFixed(id: string, p: R.RigPose, k: 'ra' | 'la') {
  const { aim, anchor, pin } = p.u[k]
  const at = R.resolve(id, p).hands[k]?.socket
  assert.ok(pin && aim && at)
  assert.equal(anchor, 2)
  assert.ok(Math.hypot(aim[0] - at[0], aim[1] - at[1]) < 0.45, id + ' ' + k)
}

test('hands JSON is strict at every level and numbers stay finite', () => {
  assert.ok(handsPrompt.length <= 1500)
  assert.ok(handsSchema.safeParse({}).success)
  for (const bad of [
    { ra: {} },
    { right: { joint: 5 } },
    { left: { fingers: { little: 0 } } },
    { right: { fingers: { thumb: { length: 1 } } } },
    { pair: { arms: [] } },
    { right: { gesture: 'wave' } },
    { left: { view: 0 } },
    { right: { view: 19 } },
    { right: { prop: 40 } },
    { right: { prop: 2.5 } },
    { left: { pin: [0] } },
    { right: { pin: [0, 0, 0] } },
    { left: { pin: [1, -0.21] } },
    { right: { spread: NaN } },
    { right: { fingers: { ring: Infinity } } },
    { left: { fingers: { pinky: { mid: 55 } } } },
    { right: { fingers: { thumb: { splay: -25 } } } },
    { pair: { type: 'dummy' } },
    { pair: { gap: -Infinity } },
    { pair: { level: 101 } },
  ])
    assert.equal(handsSchema.safeParse(bad).success, false, JSON.stringify(bad))
  const notes: string[] = []
  const p = R.neutral('emil', 3)
  const safe = apply('emil', p, { right: { fingers: { thumb: NaN } } }, notes)
  assert.notEqual(safe, p)
  assert.deepEqual(safe, p)
  assert.ok(notes.length)
})

test('all shared gestures and views retain anatomical sides and respect actor presets', () => {
  for (const { id } of R.characters) {
    const start = R.neutral(id, 0)
    const snapshot = structuredClone(start)
    for (const { id: gesture } of R.gestures(id)) handsSchema.parse({ left: { gesture } })
    for (const gesture of R.poseGestures) {
      for (let view = 1; view <= R.handViews.length; view++) {
        const one = { gesture, view }
        const out = apply(id, start, handsSchema.parse({ left: one, right: one }))
        for (const k of sides) {
          const h = R.hand(id, out, k)
          assert.equal(h.side, k === 'ra' ? 'Правая' : 'Левая')
          assert.equal(h.p, gesture)
          assert.equal(h.v, view)
          assert.equal(h.b.length, 5)
          assert.equal(h.prop, 0)
        }
      }
    }
    assert.deepEqual(start, snapshot)
  }
  const t = apply('timur', R.neutral('timur'), { left: { gesture: 'cup' } })
  assert.equal(t.opt.hands.la, 'cup')
  const empty = apply('timur', t, { left: { prop: 0 } })
  assert.equal(empty.opt.hands.la, 'free')
  assert.equal(R.hand('timur', empty, 'la').p, 'Свободная кисть')
  const gesture = apply('timur', empty, { left: { gesture: 'quiet', pin: true } })
  const repeated = apply('timur', gesture, { left: { prop: 0, fingers: { thumb: 77 } } })
  assert.equal(repeated.opt.hands.la, 'quiet')
  assert.deepEqual(repeated.u.la.aim, gesture.u.la.aim)
  assertFixed('timur', repeated, 'la')
})

test('all catalog objects resolve on either hand, with usable projections and five fingers', () => {
  for (const { id } of R.characters) {
    const start = R.neutral(id)
    for (let prop = 1; prop < R.props.length; prop++) {
      const notes: string[] = []
      const out = apply(id, start, { left: { prop, view: 9 }, right: { prop, view: 5 } }, notes)
      const scene = R.resolve(id, out)
      for (const k of sides) {
        const hand = scene.hands[k]
        const message = [id, prop, k].join(' ')
        assert.ok(hand, message)
        assert.equal(hand.q.prop, prop, message)
        assert.ok(R.handAllowed(prop).includes(hand.q.v), message)
        assert.equal(hand.fingers.length, 5)
        assert.ok(hand.socket.every(Number.isFinite), message)
        assert.ok(
          hand.fingers.every((f) => f.points.flat().every(Number.isFinite)),
          message,
        )
      }
      if (!R.handAllowed(prop).includes(9)) assert.ok(notes.length)
    }
  }
})

test('incremental digit edits, explicit zeros and repeated auto grip preserve unaffected joints', () => {
  for (const { id } of R.characters) {
    const start = R.neutral(id, 0)
    const held = apply(id, start, {
      left: {
        prop: 4,
        spread: 17,
        fingers: {
          index: { bend: 72, splay: 12, base: 24, mid: 7, tip: -15 },
          middle: 61,
          ring: 62,
          pinky: 17,
          thumb: { splay: -8, tip: -11 },
        },
      },
    })
    const before = R.hand(id, held, 'la')
    assert.deepEqual(before.b.slice(0, 4), [72, 61, 62, 17])
    const next = apply(id, held, {
      left: { prop: 4, auto: true, fingers: { index: { bend: 0, splay: 0, tip: 0 } } },
    })
    const after = R.hand(id, next, 'la')
    assert.equal(after.prop, 4)
    assert.equal(after.s, 17)
    assert.deepEqual(after.a, [0, ...before.a.slice(1)])
    assert.deepEqual(after.b, [0, ...before.b.slice(1)])
    assert.deepEqual(after.j, [[24, 7, 0], ...before.j.slice(1)])
    assert.deepEqual(R.hand(id, held, 'la'), before)
    assert.deepEqual(R.hand(id, next, 'ra'), R.hand(id, start, 'ra'))
    const conflict = apply(id, next, { left: { gesture: 'Лайк', fingers: { thumb: 0 } } })
    assert.equal(R.hand(id, conflict, 'la').prop, 4)
    assert.equal(R.hand(id, conflict, 'la').b[4], 0)
    const released = apply(id, conflict, { left: { prop: 0, gesture: 'Лайк' } })
    assert.equal(R.hand(id, released, 'la').prop, 0)
    assert.equal(R.hand(id, released, 'la').p, 'Лайк')
  }
})

test('explicit arm posing, palm support, reachable contacts and release stay independent', () => {
  for (const { id } of R.characters) {
    const notes: string[] = []
    const profile = R.neutral(id, 2)
    const keep = apply(id, profile, { right: { prop: 4, auto: false }, left: { flat: true, view: 5 } }, notes)
    assert.equal(keep.view, 2)
    assert.equal(keep.u.ra.swing, profile.u.ra.swing)
    assert.equal(keep.u.ra.fold, profile.u.ra.fold)
    const palm = R.hand(id, keep, 'la')
    assert.equal(palm.p, 'Ладонь')
    assert.ok(palm.flat && [2, 3, 7, 8].includes(palm.v))
    assert.ok(notes.length)
    const fixed = apply(id, R.neutral(id, 0), { right: { prop: 4, pin: [0.28, 0.32] }, left: { pin: true } })
    assertFixed(id, fixed, 'ra')
    assertFixed(id, fixed, 'la')
    assert.deepEqual(fixed.u.ra.aim, [0.28 * 854, 0.32 * 1012])
    const adjust = apply(id, fixed, { right: { prop: 4, auto: true, fingers: { middle: 76 } } })
    assert.deepEqual(adjust.u.ra.aim, fixed.u.ra.aim)
    assertFixed(id, adjust, 'ra')
    const far = apply(id, adjust, { right: { pin: [1.2, 1.2] } }, notes)
    assertFixed(id, far, 'ra')
    assert.ok(notes.some((s) => s.includes('досягаемости')))
    const free = apply(id, far, { right: { prop: 0 }, left: { pin: false } })
    assert.ok(!free.u.ra.pin && !free.u.la.pin)
    assert.equal(R.hand(id, free, 'ra').prop, 0)
  }
})

test('profile grips use the correct projection, forearm and depth on both sides', () => {
  for (const { id } of R.characters) {
    for (const view of [2, 6]) {
      const near = view === 2 ? 'la' : 'ra'
      const far = near === 'ra' ? 'la' : 'ra'
      const start = R.neutral(id, view)
      const held = apply(id, start, { left: { prop: 4 }, right: { prop: 5 } })
      const scene = R.resolve(id, held)
      assert.equal(held.view, view)
      assert.equal(held.u[far].layer, 'far')
      assert.equal(held.u[near].layer, 'over')
      assert.equal(scene.hands[near]?.q.v, 2)
      assert.equal(scene.hands[far]?.q.v, 6)
      const direction = view === 2 ? 1 : -1
      for (const k of sides) {
        const h = scene.hands[k]!
        assert.equal(h.q.prop, k === 'la' ? 4 : 5)
        assert.ok(Math.abs(scene.solution.limbs[k].thetaEnd - 90 * direction) < 14)
        assert.ok((h.wrist[0] - h.socket[0]) * direction > 0)
      }
      const lift = apply(id, start, { left: { prop: 2 }, right: { prop: 2 } })
      assert.equal(R.hand(id, lift, near).v, 3)
      assert.equal(R.hand(id, lift, far).v, 7)
      const turn = apply(id, held, { left: { view: view === 2 ? 5 : 2 } })
      assert.ok(Math.abs(R.resolve(id, turn).solution.limbs.la.thetaEnd + 90 * direction) < 14)
      const manual = apply(id, held, { left: { auto: false, view: view === 2 ? 5 : 2 } })
      assert.deepEqual(manual.u.la, held.u.la)
    }
  }
})

test('bar and rail constrain both hands over a transition and restore one-handed grips', () => {
  for (const { id } of R.characters) {
    for (const type of ['bar', 'rail'] as const) {
      const notes: string[] = []
      const held = apply(id, R.neutral(id, 1), { left: { prop: 4, auto: false } })
      const a = apply(
        id,
        held,
        {
          pair: { type, level: 0, gap: 12, show: true },
          right: { prop: 5, view: 15, fingers: { pinky: 37 } },
        },
        notes,
      )
      assert.equal(a.view, 0)
      assert.ok(notes.length)
      const b = apply(id, a, { pair: { level: 100 } })
      assert.equal(b.u.pair?.kind, type)
      assert.equal(b.u.pair?.gap, 12)
      assert.equal(b.u.pair?.show, true)
      assert.equal(R.hand(id, b, 'ra').b[3], 37)
      for (const p of [a, R.mixPose(id, a, b, 0.5), b]) {
        const scene = R.resolve(id, p)
        assert.ok(scene.pair?.errors.length === 2)
        assert.ok(scene.pair.errors.every((e) => e < 0.01))
        for (const k of sides) {
          assert.equal(scene.hands[k]?.q.p, 'Гриф')
          assert.equal(scene.hands[k]?.q.prop, 0)
          assert.equal(scene.hands[k]?.q.v, 1)
        }
      }
      const clear = apply(id, b, { pair: null, right: { gesture: 'Кулак' } })
      assert.ok(!clear.u.pair)
      assert.equal(R.hand(id, clear, 'ra').p, 'Кулак')
      assert.equal(R.hand(id, clear, 'la').prop, 4)
    }
    const running = R.cycle(id, 'run', 1)[2]
    const stopped = apply(id, running, { pair: { type: 'rail', level: 60 } })
    assert.ok(!stopped.gait && running.gait)
    assert.equal(stopped.u.pair?.kind, 'rail')
    assert.deepEqual(stopped.q, running.q)
  }
})
