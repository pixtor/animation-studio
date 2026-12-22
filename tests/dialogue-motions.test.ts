import test from 'node:test'
import assert from 'node:assert/strict'
import { characters, hand, kinematics, neutral, resolve, setHand, setPin } from '../src/rig'
import { compileMotion } from '../src/rig/choreo/playMotion'
import { motionInfo, motions, tracks, lanes } from '../src/rig/choreo/motions.mjs'
import { facePoint } from '../src/rig/choreo/body.mjs'

const clips = motions.filter((m) => m.group === 'dialogue')
test('15 dialogue gestures have independent trajectories on both sides of each rig', () => {
  assert.equal(clips.length, 15)
  for (const { id: actor } of characters)
    for (let v = 0; v < 8; v++)
      for (const side of ['left', 'right'] as const) {
        const k = side === 'right' ? 'ra' : 'la',
          other = k === 'ra' ? 'la' : 'ra'
        const original = setHand(actor, neutral(actor, v), other, { v: 2, prop: 10 })
        const saved = structuredClone(original)
        const paths = new Set()
        for (const { id: motion } of clips) {
          const sample = compileMotion(actor, [{ motion, side }])!
          const path = []
          for (const at of [0.19, 0.32, 0.5, 0.61, 0.8]) {
            const p = sample.sample(original, at)
            const h = hand(actor, p, k),
              arm = kinematics(actor, p).limbs[k]
            assert.equal(p.view, v)
            assert.equal(p.u[other], original.u[other])
            assert.equal(p.u.fingers![other], original.u.fingers![other])
            assert.equal(p.u.ll, original.u.ll)
            assert.equal(p.u.rl, original.u.rl)
            assert.equal(p.q, original.q)
            assert.equal(h.b.length, 5)
            assert.equal(h.prop, 0)
            assert.ok([...arm.e, ...arm.w, arm.thetaEnd].every(Number.isFinite))
            assert.ok(arm.drift < 0.003)
            path.push([...arm.e, ...arm.w, arm.thetaEnd, ...h.b].map(Math.round))
          }
          assert.ok(new Set(path.map((row) => row.join('/'))).size > 1, motion)
          paths.add(JSON.stringify(path))
        }
        assert.equal(paths.size, 15, [actor, v, side].join('/'))
        assert.deepEqual(original, saved)
      }
})
test('dialogue motions keep manual grips, pinned hands and independent controls intact', () => {
  for (const { id: motion } of clips) {
    assert.deepEqual(lanes({ motion }), ['arm.right', 'hand.right'])
    for (const other of ['wave', 'point', 'micSpeak'] as const) {
      assert.ok(!tracks.safeParse([{ motion }, { motion: other }]).success)
      assert.ok(tracks.safeParse([{ motion }, { motion: other, side: 'left' }]).success)
    }
    const p = neutral('emil', 7)
    const prop = setHand('emil', p, 'ra', { v: 4, prop: 10 })
    const pinned = setPin('emil', p, 'ra', true)
    const notes: string[] = []
    const clip = compileMotion('emil', [{ motion }], notes)!
    assert.equal(clip.sample(prop, 0.5), prop)
    assert.equal(clip.sample(pinned, 0.5), pinned)
    assert.equal(notes.length, 2)
    assert.equal(clip.sample(p, 0), p)
    assert.equal(clip.sample(p, 1), p)
    const loop = compileMotion('emil', [{ motion, repeat: 2 }])!
    assert.deepEqual(loop.sample(p, 0.25), loop.sample(p, 0.75))
    if (!motionInfo[motion].cyclic) {
      const stay = compileMotion('emil', [
        { motion, hold: true, end: 0.6 },
        { motion: 'peace', start: 0.8 },
      ])!
      assert.deepEqual(stay.sample(p, 0.7), stay.sample(p, 0.75))
      assert.deepEqual(stay.sample(p, 0.8), p)
      assert.equal(hand('emil', stay.sample(p, 0.9), 'ra').p, '2')
    }
  }
})
test('the raised index finger follows the lips in a front or three-quarter view', () => {
  for (const { id } of characters)
    for (const view of [0, 1, 7]) {
      const side = view === 1 ? 'left' : 'right',
        k = side === 'left' ? 'la' : 'ra'
      const motion = compileMotion(id, [
        { motion: 'hush', side },
        { motion: 'tilt', side, strength: 0.4 },
      ])!
      const p = motion.sample(neutral(id, view), 0.5)
      const d = resolve(id, p),
        lip = facePoint(id, p, d.solution.body.head, side === 'left' ? 1 : -1, 'mouth')
      const tip = d.hands[k]!.fingers[0].points.at(-1)!
      assert.ok(Math.hypot(lip[0] - tip[0], lip[1] - tip[1]) < 18, [id, view, lip, tip].join('/'))
    }
})
