import test from 'node:test'
import assert from 'node:assert/strict'
import * as rig from '../src/rig'
import { compileMotion } from '../src/rig/choreo/playMotion'
import catalog from '../src/rig/choreo/handMotions.json'
import { motionInfo } from '../src/rig/choreo/motions.mjs'

const ids = Object.keys(catalog) as (keyof typeof catalog)[]
test('27 extra gestures are distinct on both hands of each actor and leave the arm intact', () => {
  assert.equal(ids.length, 27)
  for (const { id } of rig.characters)
    for (const side of ['left', 'right'] as const) {
      const k = side === 'right' ? 'ra' : 'la'
      const other = k === 'ra' ? 'la' : 'ra'
      const pose = rig.neutral(id, k === 'ra' ? 7 : 1)
      const signatures = new Set<string>()
      for (const motion of ids) {
        const info = motionInfo[motion]
        assert.ok(info.sided && info.digits)
        const play = compileMotion(id, [{ motion, side }])!
        assert.equal(play.sample(pose, 0), pose)
        assert.equal(play.sample(pose, 1), pose)
        const signature = [0.24, 0.32, 0.5, 0.68, 0.78].map((t) => {
          const next = play.sample(pose, t)
          assert.equal(next.u[k], pose.u[k])
          assert.equal(next.u.fingers?.[other], pose.u.fingers?.[other])
          assert.equal(next.q, pose.q)
          assert.equal(next.opt, pose.opt)
          const h = rig.hand(id, next, k)
          assert.equal(h.prop, 0)
          assert.equal(h.b.length, 5)
          assert.ok(h.b.every((x) => Number.isFinite(x) && x >= 0 && x <= 100))
          return [h.b, h.a, h.j, h.s, h.v]
        })
        signatures.add(JSON.stringify(signature))
      }
      assert.equal(signatures.size, ids.length, id + ' ' + side)
    }
})

test('five visible digit chains render different trajectories across all gesture clips', () => {
  const p = rig.neutral('emil', 0)
  const rendered = new Set<string>()
  for (const motion of ids) {
    const play = compileMotion('emil', [{ motion }])!
    const trajectory = [0.32, 0.5, 0.68].map((t) => {
      const scene = rig.resolve('emil', play.sample(p, t))
      const h = scene.hands.ra!
      assert.equal(h.fingers.length, 5)
      assert.ok(h.fingers.every((f) => f.points.flat().every(Number.isFinite)))
      const paths = scene.layers.find((l) => l.key === 'raHand')!.paths
      assert.ok(paths.length && paths.every((path) => !/(NaN|Infinity)/.test(path.d)))
      return paths.map((path) => path.d)
    })
    rendered.add(JSON.stringify(trajectory))
  }
  assert.equal(rendered.size, ids.length)
})

test('desk gestures keep the back of each hand visible through taps and rolls on both sides', () => {
  for (const { id } of rig.characters) {
    for (const view of [1, 7]) {
      for (const side of ['left', 'right'] as const) {
        const k = side === 'left' ? 'la' : 'ra'
        const p = rig.action(id, rig.neutral(id, view), 'sit', 1)
        const rest = compileMotion(id, [
          { motion: 'deskRest', side },
          { motion: 'tableRest', side },
        ])!.sample(p, 0.5)
        const h = rig.hand(id, rest, k)
        assert.equal(h.v, (view === 7) === (k === 'ra') ? 8 : 2)
        const base = rig.resolve(id, rest).hands[k]!
        const tips = base.fingers.map((f) => f.points.at(-1)!)
        const spread = tips.slice(0, 4).map((pt) => pt[1])
        assert.ok(Math.max(...spread) - Math.min(...spread) > 20, id + ' ' + k)
        for (const motion of ['tableTap', 'fingerDrum'] as const) {
          const track = compileMotion(id, [{ motion, side }])!
          for (let i = 0; i < (motion === 'tableTap' ? 1 : 4); i++) {
            const raised = track.sample(rest, motion === 'tableTap' ? 0.32 : 0.65 - i * 0.13)
            const tap = rig.resolve(id, raised).hands[k]!
            assert.equal(tap.q.v, h.v)
            assert.deepEqual(tap.wrist, base.wrist)
            const next = tap.fingers.map((f) => f.points.at(-1)!)
            assert.ok(next[i][1] < tips[i][1] - 6, id + ' ' + motion + ' ' + i)
            assert.deepEqual(
              next.filter((_, n) => n !== i),
              tips.filter((_, n) => n !== i),
            )
          }
        }
      }
    }
  }
})

test('a seated speaker points without switching to a profile and rolls through the offer and return', () => {
  for (const [id, side, k, v] of [
    ['emil', 'right', 'ra', 7],
    ['ilya', 'left', 'la', 1],
  ] as const) {
    const clip = compileMotion(id, [
      { motion: 'deskRest', side },
      { motion: 'tableRest', side },
    ])!
    const rest = clip.sample(rig.action(id, rig.neutral(id, v), 'sit', 1), 0.5)
    rest.details = { ...rest.details, support: 'desk' }
    for (const motion of ['point', 'thumbsUp', 'offerPalm'] as const) {
      const play = compileMotion(id, [{ motion, side }])!
      const views = Array.from({ length: 18 }, (_, i) => rig.hand(id, play.sample(rest, i / 17), k).v)
      const changes = views.filter((n, i) => n !== views[i - 1])
      assert.deepEqual(changes, motion === 'offerPalm' ? [8, 1, 2, 3, 4, 3, 2, 1, 8] : [8])
    }
  }
})

test('two index taps lift away from a horizontal surface on either side of the elbow', () => {
  for (const side of ['left', 'right'] as const)
    for (const angle of [0, 180]) {
      const k = side === 'left' ? 'la' : 'ra'
      const p = rig.projectBone('emil', rig.neutral('emil', 0), k, 90, angle, angle - 90)
      const play = compileMotion('emil', [{ motion: 'tableTap', side }])!
      const points = (t: number) =>
        rig.resolve('emil', play.sample(p, t)).hands[k]!.fingers.map((f) => f.points.at(-1)![1])
      const contact = points(0.5)
      for (const t of [0.32, 0.62]) {
        const raised = points(t)
        assert.ok(raised[0] < contact[0] - 10)
        assert.deepEqual(raised.slice(1), contact.slice(1))
      }
    }
})

test('a held pinch transitions to an open hand and respects occupied fingers', () => {
  const pose = rig.neutral('emil', 0)
  const play = compileMotion('emil', [
    { motion: 'paperPinch', hold: true, end: 0.4 },
    { motion: 'paperRelease', start: 0.6, hold: true },
  ])!
  const pinch = rig.hand('emil', play.sample(pose, 0.5), 'ra')
  assert.equal(pinch.p, 'Щепоть')
  assert.deepEqual(rig.hand('emil', play.sample(pose, 0.7), 'ra'), pinch)
  const end = rig.hand('emil', play.sample(pose, 1), 'ra')
  assert.ok(end.b[0] < pinch.b[0] && end.b[4] < pinch.b[4])
  const held = rig.grip('emil', pose, 'ra', 4)
  assert.equal(play.sample(held, 0.5), held)
})

test('thumb meets the index for paper and the middle finger before a snap in all projections', () => {
  for (const side of ['left', 'right'] as const) {
    const k = side === 'left' ? 'la' : 'ra'
    for (const motion of ['paperPinch', 'fingerSnap'] as const) {
      const paper = motion === 'paperPinch'
      const play = compileMotion('emil', [{ motion, side }])!
      for (let view = 0; view < 8; view++) {
        const pose = play.sample(rig.neutral('emil', view), paper ? 0.6 : 0.4)
        const tips = rig.resolve('emil', pose).hands[k]!.fingers.map((f) => f.points.at(-1)!)
        const [x, y] = tips[paper ? 0 : 1]
        assert.ok(Math.hypot(x - tips[4][0], y - tips[4][1]) < 15)
      }
    }
  }
})
