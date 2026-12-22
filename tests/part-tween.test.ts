import test from 'node:test'
import assert from 'node:assert/strict'
import { actor, castActor, frame, layerText, makeBackground, project } from '../src/core/model'
import type { Actor, Frame } from '../src/core/model'
import { previewPart, partRange, allParts } from '../src/core/partTween'
import type { PartTween } from '../src/core/partTween'
import { betweenPart, load, read, undo, go } from '../src/core/store'
import { validate } from '../src/core/validation'
import {
  characters,
  neutral,
  cycle,
  kinematics,
  hand,
  setHand,
  setFace,
  grip,
  resolve,
  setFoot,
  foot,
  moveJoint,
  pair,
  shoes,
} from '../src/rig'
import type { CharacterId, RigPose } from '../src/rig'
import { motionSequence } from '../src/core/animation'
import { partCloseup } from '../src/core/partCloseup'

function sequence(count = 5, id: CharacterId = 'emil', view = 0) {
  const a = castActor('16:9', id),
    other = castActor('16:9', 'ilya')
  const frames = Array.from({ length: count }, (_, i) => {
    const caption = { ...layerText('16:9', 'subtitle'), text: 'Строка ' + i }
    const hero = {
      ...a,
      x: 90 + i * 37,
      angle: 2 * i,
      opacity: 1 - i / (2 * count),
      rig: neutral(id, view),
    }
    return frame({ ...makeBackground(), x: i / count }, [
      hero,
      { ...other, rig: cycle('ilya', 'walk', 2)[i % 8] },
      caption,
    ])
  })
  const opts: PartTween = { start: 0, end: count - 1, actor: a.id, parts: ['ra'], mode: 'linear' }
  return { frames, opts }
}
function at(frames: Frame[], i: number) {
  return frames[i].layers[0] as Actor & { rig: RigPose }
}
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)
test('partial tween uses existing hold durations, never inserts frames, and changes only the chosen arm', () => {
  const { frames, opts } = sequence(6)
  const doc = project()
  doc.scenes[0].frames = frames
  for (const [i, ticks] of [2, 3, 1, 1, 3, 121].entries()) {
    const a = at(frames, i)
    frames[i].ticks = ticks
    a.rig.u.ra.swing = i === 5 ? 90 : i
    a.rig.u.la.fold = 15 * i
    a.rig.u.rl.swing = -6 * i
    a.rig.u.ll.roll = 3 * i
    a.rig.q.jaw = i * 18
    a.rig.q.gazeY = 20 * i
    a.rig = setHand(a.character, a.rig, 'ra', i % 2 ? 'Кулак' : '5')
  }
  const before = structuredClone(doc)
  const plan = previewPart(frames, opts)
  assert.equal(plan.changed, 4)
  assert.equal(plan.error, undefined)
  assert.deepEqual(doc, before)
  assert.equal(plan.frames.length, 6)
  assert.equal(plan.frames[0], frames[0])
  assert.equal(plan.frames[5], frames[5])
  for (const [i, x] of [0, 18, 45, 54, 63, 90].entries()) {
    const f = plan.frames[i],
      p = at(plan.frames, i)
    close(p.rig.u.ra.swing, x)
    assert.equal(f.bg, frames[i].bg)
    assert.equal(f.layers[1], frames[i].layers[1])
    assert.equal(f.layers[2], frames[i].layers[2])
    assert.deepEqual(
      { ...p, rig: { ...p.rig, u: { ...p.rig.u, ra: at(frames, i).rig.u.ra } } },
      at(frames, i),
    )
    assert.equal(f.ticks, frames[i].ticks)
    assert.equal(f.id, frames[i].id)
  }
  const eased = previewPart(frames, { ...opts, mode: 'in' })
  close(at(eased.frames, 1).rig.u.ra.swing, 3.6)
  doc.scenes[0].frames = plan.frames
  validate(JSON.parse(JSON.stringify(doc)))
})

test('in-place edit preserves sound timing, outside frames and reverse selection through undo and redo', () => {
  const { frames, opts } = sequence(8)
  const doc = project()
  doc.scenes[0].frames = frames
  doc.sounds = [
    {
      id: 'speech',
      start: 2,
      media: 'line',
      name: 'Фраза',
      length: 3,
      trim: 0,
      gain: 0.6,
      muted: false,
      fadeIn: 0,
      fadeOut: 0,
    },
  ]
  at(frames, 6).rig.u.ra.fold = 72
  load(doc)
  go(6)
  go(1, true)
  assert.deepEqual(partRange(read().i, read().anchor, 8), [1, 6])
  betweenPart({ ...opts, start: 1, end: 6 })
  const out = read().doc
  assert.equal(out.scenes[0].frames.length, 8)
  assert.equal(read().past.length, 1)
  assert.equal(out.sounds, doc.sounds)
  for (const i of [0, 1, 6, 7]) assert.equal(out.scenes[0].frames[i], frames[i])
  close(at(out.scenes[0].frames, 3).rig.u.ra.fold, 28.8)
  undo()
  assert.equal(read().doc, doc)
  assert.equal(read().i, 1)
  assert.equal(read().anchor, 6)
  undo(true)
  assert.equal(read().doc, out)
  assert.deepEqual(partRange(7, null, 8), [1, 7])
  assert.deepEqual(partRange(0, null, 2), [0, 1])
})

test('hand-only and combined controls interpolate phalanges separately, preserving an object and the other hand', () => {
  const { frames, opts } = sequence(5, 'ivan')
  for (const [i] of frames.entries()) {
    const a = at(frames, i)
    let p = grip(a.character, a.rig, 'ra', 1)
    p = setHand(a.character, p, 'ra', {
      b: [i === 4 ? 95 : 15, 10, 20, 30, 40],
      j: [[i === 4 ? 40 : 0, 10, 0]],
    })
    p.u.ra.swing = i === 4 ? 45 : i * 2
    a.rig = p
  }
  const plan = previewPart(frames, { ...opts, parts: ['rh'] })
  assert.equal(plan.error, undefined)
  const a = at(plan.frames, 2),
    shape = hand(a.character, a.rig, 'ra')
  close(shape.b[0], 55)
  close(shape.j[0][0], 20)
  assert.equal(shape.prop, 1)
  assert.deepEqual(a.rig.u.ra, at(frames, 2).rig.u.ra)
  assert.deepEqual(a.rig.u.fingers?.la, at(frames, 2).rig.u.fingers?.la)
  const arm = at(previewPart(frames, opts).frames, 2)
  close(arm.rig.u.ra.swing, 22.5)
  assert.deepEqual(arm.rig.u.fingers, at(frames, 2).rig.u.fingers)
  const full = at(previewPart(frames, { ...opts, parts: ['ra', 'rh'] }).frames, 2)
  close(full.rig.u.ra.swing, 22.5)
  assert.deepEqual(hand(a.character, full.rig, 'ra'), shape)
  assert.ok(resolve(a.character, full.rig).layers.length)
  at(frames, 3).rig = neutral('ivan', 0)
  assert.match(previewPart(frames, { ...opts, parts: ['rh'] }).error!, /Кадр 4.*предмет/)
  assert.equal(previewPart(frames, opts).error, undefined)
})

test('two fixed end targets interpolate in rig coordinates without copying a key torso onto the middle drawing', () => {
  const { frames, opts } = sequence()
  const start = at(frames, 0),
    last = at(frames, 4)
  const [x, y] = kinematics('emil', start.rig).limbs.ra.s
  start.rig = moveJoint('emil', start.rig, 'ra', [x - 64, y + 112])
  last.rig = moveJoint('emil', last.rig, 'ra', [x - 72, y + 44])
  at(frames, 2).rig.u.waist = 4
  const p = at(previewPart(frames, opts).frames, 2).rig
  assert.equal(p.u.waist, 4)
  assert.equal(p.u.ra.pin, true)
  close(p.u.ra.aim![0], x - 68)
  close(p.u.ra.aim![1], y + 78)
  const joints = kinematics('emil', p)
  close(joints.limbs.ra.drift, 0)
  assert.deepEqual(joints.limbs.la, kinematics('emil', at(frames, 2).rig).limbs.la)
})

test('shoe flex, head, eyes, brows and speech are separate channels', () => {
  const { frames, opts } = sequence(3, 'timur', 2)
  const mid = at(frames, 1)
  const model = shoes('timur').find((s) => s.id !== 'native')!.id
  mid.rig = setFoot('timur', mid.rig, 'rl', { model })
  const to = at(frames, 2)
  to.rig = setFoot('timur', to.rig, 'rl', { flex: 20, tip: 10 })
  for (const [name, n] of Object.entries({ roll: 18, gazeX: 82, browR: 76, smile: -40, jaw: 78 }))
    to.rig = setFace(to.rig, name, n)
  const get = (part: PartTween['parts'][number]) =>
    at(previewPart(frames, { ...opts, parts: [part] }).frames, 1).rig
  const rf = get('rf')
  assert.equal(foot('timur', rf, 'rl').model, model)
  close(foot('timur', rf, 'rl').flex, 10)
  assert.deepEqual(rf.u.rl, mid.rig.u.rl)
  const head = get('head')
  assert.equal(head.u.head, head.q.roll)
  close(head.q.roll, 9)
  assert.equal(head.q.gazeX, mid.rig.q.gazeX)
  const eyes = get('eyes')
  close(eyes.q.gazeX, 41)
  assert.deepEqual(eyes.u, mid.rig.u)
  assert.equal(eyes.q.jaw, mid.rig.q.jaw)
  assert.equal(eyes.q.browR, mid.rig.q.browR)
  close(get('brows').q.browR, 38)
  close(get('mouth').q.jaw, 39)
  close(at(previewPart(frames, { ...opts, parts: allParts }).frames, 1).rig.q.smile, -20)
})

test('ambiguous cast, locked, unsupported, missing and coupled poses are atomic failures', () => {
  for (const issue of [
    'locked',
    'hidden',
    'missing',
    'ambiguous',
    'legacy',
    'pair',
    'recast',
  ] as const) {
    const { frames, opts } = sequence()
    const a = at(frames, 2)
    if (issue === 'locked' || issue === 'hidden') a[issue] = true
    if (issue === 'missing') frames[2].layers.shift()
    if (issue === 'ambiguous') {
      a.id = 'different'
      frames[2].layers.push(castActor('16:9', 'emil'))
    }
    if (issue === 'legacy') frames[2].layers[0] = { ...actor('16:9'), id: a.id }
    if (issue === 'pair') a.rig = pair('emil', a.rig, 'bar', 30, true)
    if (issue === 'recast') a.character = 'ilya'
    const snapshot = structuredClone(frames)
    const out = previewPart(frames, { ...opts, link: true })
    assert.match(out.error!, /Кадр 3/, issue)
    assert.equal(out.changed, 0)
    assert.deepEqual(out.frames, snapshot)
    assert.deepEqual(frames, snapshot)
  }
  const { frames, opts } = sequence()
  at(frames, 4).rig.u.ra.swing = 55
  at(frames, 2).id = 'new'
  assert.equal(previewPart(frames, opts).canLink, true)
  assert.equal(previewPart(frames, opts).changed, 0)
  const linked = previewPart(frames, { ...opts, link: true })
  assert.equal(at(linked.frames, 2).id, 'new')
  close(at(linked.frames, 2).rig.u.ra.swing, 27.5)
  assert.ok(previewPart(frames, { ...opts, end: 1 }).error)
})

test('each channel round-trips on every cast member, retaining a changing body view and gait', () => {
  for (const { id } of characters) {
    const { frames, opts } = sequence(3, id)
    for (const [i, v] of [1, 2, 7].entries()) {
      const a = at(frames, i)
      a.motion = { kind: 'walk', phase: i }
      a.rig = cycle(id, 'walk', v)[i]
    }
    const doc = project()
    for (const part of allParts) {
      const out = previewPart(frames, { ...opts, parts: [part] })
      assert.equal(out.error, undefined, id + ' ' + part)
      doc.scenes[0].frames = out.frames
      validate(JSON.parse(JSON.stringify(doc)))
      const a = at(out.frames, 1)
      if (part !== 'view') assert.equal(a.rig.view, 2)
      assert.equal(a.motion, at(frames, 1).motion)
      if (part !== 'view') assert.equal(a.rig.gait, at(frames, 1).rig.gait)
      const { limbs } = kinematics(id, a.rig)
      for (const joint of Object.values(limbs))
        assert.ok([...joint.e, ...joint.w].every(Number.isFinite))
    }
  }
})

test('neutral keys with no movement do not write materialized defaults', () => {
  const { frames, opts } = sequence(3)
  for (const part of allParts) {
    const plan = previewPart(frames, { ...opts, parts: [part] })
    assert.equal(plan.error, undefined)
    assert.equal(plan.changed, 0, part)
    assert.equal(plan.frames[1], frames[1])
  }
})

test('contact frames split only their own leg track and never break the opposite swing', () => {
  const { frames, opts } = sequence(7, 'ivan', 2)
  const key = at(frames, 3)
  key.rig = cycle('ivan', 'walk', 2)[1]
  assert.equal(key.rig.u.ll.pin, true)
  assert.equal(key.rig.u.rl.pin, false)
  at(frames, 6).rig.u.rl.swing = 54
  const keep = previewPart(frames, { ...opts, parts: ['rl', 'll'] })
  assert.equal(keep.error, undefined)
  assert.equal(keep.contacts, 1)
  const middle = at(keep.frames, 3)
  assert.deepEqual(middle.rig.u.ll, key.rig.u.ll)
  close(middle.rig.u.rl.swing, 27)
  const actual = kinematics('ivan', middle.rig).limbs.ll.support
  const expected = kinematics('ivan', key.rig).limbs.ll.support
  close(actual[0], expected[0])
  close(actual[1], expected[1])
  const release = previewPart(frames, { ...opts, parts: ['rl', 'll'], keepContacts: false })
  assert.equal(release.error, undefined)
  assert.equal(at(release.frames, 3).rig.u.ll.pin, false)
  assert.equal(at(frames, 3).rig.u.ll.pin, true)
})

test('close-up follows the selected mirrored wrist and cannot move either actor in the project', () => {
  const { frames, opts } = sequence(4)
  for (const [i] of frames.entries()) {
    const a = at(frames, i)
    a.x = -300 * i
    a.angle = i * 45
    a.flip = true
    a.rig.u.ra.swing = i === 3 ? 60 : 3 * i
  }
  const plan = previewPart(frames, opts)
  const snapshot = structuredClone([frames, plan.frames])
  const closeup = partCloseup(frames, plan.frames, { ...opts, parts: ['rh'] })!
  for (const list of [closeup.before, closeup.after]) {
    for (const [i, f] of list.entries()) {
      assert.equal(f.layers.length, 1)
      const a = at(list, i)
      const [x, y] = kinematics(a.character, a.rig).limbs.ra.w
      const c = Math.cos((a.angle * Math.PI) / 180),
        s = Math.sin((a.angle * Math.PI) / 180)
      close(a.x + ((427 - x) * c - (y - 506) * s) * a.scale, 720)
      close(a.y + ((427 - x) * s + (y - 506) * c) * a.scale, 540)
      assert.equal(a.id, opts.actor)
    }
  }
  assert.deepEqual([frames, plan.frames], snapshot)
})

test('two instances of the same role can be edited independently even when the layer order changes', () => {
  const { frames, opts } = sequence()
  for (const [i, f] of frames.entries()) {
    const duplicate = { ...castActor('16:9', 'emil'), id: 'second' }
    duplicate.rig!.u.la.fold = i === 4 ? 104 : 0
    f.layers.splice(i % 2 ? 0 : 1, 0, duplicate)
  }
  const prev = previewPart(frames, { ...opts, parts: ['la'], actor: 'second' })
  assert.equal(prev.changed, 3)
  for (let i = 1; i <= 3; i++) {
    const out = prev.frames[i].layers
    const d = out.find((l) => l.id === 'second') as Actor
    close(d.rig!.u.la.fold, i * 26)
    for (const l of frames[i].layers)
      if (l.id !== 'second')
        assert.equal(
          out.find((x) => x.id === l.id),
          l,
        )
  }
})

test('left sleeve, left fingers and head share one curve while other motion and mouth keys survive', () => {
  const { frames, opts } = sequence(7)
  const last = frames.length - 1
  for (const [i] of frames.entries()) {
    const a = at(frames, i)
    a.rig.u.ra.swing = i * 7
    a.rig.u.la.swing = i === last ? 84 : 0
    a.rig.u.rl.swing = i * 4
    a.rig.u.ll.fold = 99 - i
    a.rig.u.waist = 5 - i
    a.rig = setHand('emil', a.rig, 'la', { p: 'Ладонь', b: [i === last ? 78 : 18, 40, 0, 10, 20] })
    a.rig = setFace(a.rig, 'roll', i === last ? 18 : 0)
    a.rig = setFace(a.rig, 'jaw', i % 2 ? 70 : 25)
    a.rig = setFace(a.rig, 'blinkL', i === 3 ? 100 : 10)
  }
  const parts: PartTween['parts'] = ['la', 'lh', 'head']
  const plan = previewPart(frames, { ...opts, parts })
  assert.equal(plan.changed, 5)
  assert.equal(plan.error, undefined)
  const mid = at(plan.frames, 3).rig
  close(mid.u.la.swing, 42)
  close(hand('emil', mid, 'la').b[0], 48)
  close(mid.q.roll, 9)
  for (const i of [1, 2, 3, 4, 5]) {
    const a = at(plan.frames, i),
      b = at(frames, i)
    for (const name of ['ra', 'rl', 'll', 'waist'] as const)
      assert.deepEqual(a.rig.u[name], b.rig.u[name])
    assert.equal(a.rig.q.jaw, b.rig.q.jaw)
    assert.equal(a.rig.q.blinkL, b.rig.q.blinkL)
    assert.deepEqual(hand('emil', a.rig, 'ra'), hand('emil', b.rig, 'ra'))
    assert.equal(plan.frames[i].layers[1], frames[i].layers[1])
  }
  const reordered = previewPart(frames, { ...opts, parts: ['head', 'lh', 'la', 'lh'] })
  assert.deepEqual(plan.frames, reordered.frames)
  assert.ok(previewPart(frames, { ...opts, parts: [] }).error)
  const onlyFingers = previewPart(frames, { ...opts, parts: ['lh', 'ra'] })
  assert.equal(at(onlyFingers.frames, 3).rig.u.la, at(frames, 3).rig.u.la)
  close(hand('emil', at(onlyFingers.frames, 3).rig, 'la').b[0], 48)
})

test('all except mouth is an in-place body turn with the original lip sync, outfit and layer transforms', () => {
  const { frames, opts } = sequence(5, 'emil')
  const end = at(frames, 4)
  end.rig = neutral('emil', 2)
  end.rig.u.hip = 20
  end.rig.u.chest = 14
  end.rig.q.jaw = 96
  end.rig.q.gazeY = 60
  const before = at(frames, 2)
  before.rig.outfit = 'resort'
  before.rig.q.jaw = 81
  before.rig.q.smile = 94
  before.rig.q.voice = true
  before.rig.q.mouth = 3
  const except = previewPart(frames, { ...opts, parts: allParts.filter((k) => k !== 'mouth') })
  assert.equal(except.error, undefined)
  const updated = at(except.frames, 2)
  assert.equal(updated.rig.view, 1)
  close(updated.rig.u.hip, 10)
  close(updated.rig.u.chest, 7)
  assert.equal(updated.rig.outfit, 'resort')
  assert.deepEqual({ ...updated, rig: before.rig }, before)
  for (const k of ['jaw', 'mouth', 'smile', 'voice'] as const)
    assert.equal(updated.rig.q[k], before.rig.q[k])
  close(updated.rig.q.gazeY, 30)
  const all = previewPart(frames, { ...opts, parts: allParts })
  close(at(all.frames, 2).rig.q.jaw, 48)
  const mixed = previewPart(frames, { ...opts, parts: ['head', 'ra'] })
  const head = previewPart(frames, { ...opts, parts: ['head'] })
  for (let i = 1; i < 4; i++) {
    assert.equal(at(mixed.frames, i).rig.view, 0)
    assert.equal(at(mixed.frames, i).rig.q.turn, at(head.frames, i).rig.q.turn)
  }
})

test('all parts support grips and floor exercises on every actor without dropping the bar', () => {
  for (const { id } of characters)
    for (const name of ['Отжимание', 'Подъём штанги', 'Подтягивание'] as const) {
      const hero = castActor('16:9', id)
      const frames = motionSequence(hero, name)
        .slice(0, 9)
        .map((a) => frame(undefined, [a]))
      const opts: PartTween = { parts: allParts, actor: hero.id, start: 0, end: 8, mode: 'smooth' }
      const plan = previewPart(frames, opts)
      assert.equal(plan.error, undefined, id + ' ' + name)
      assert.ok(plan.changed > 0)
      const doc = project()
      doc.scenes[0].frames = plan.frames
      validate(JSON.parse(JSON.stringify(doc)))
      for (const i of [1, 3, 4, 6, 7]) {
        const pose = at(plan.frames, i).rig
        const art = resolve(id, pose)
        assert.ok(art.layers.every((l) => l.paths.every((p) => !/(NaN|undefined|Infinity)/.test(p.d))))
        if (name === 'Отжимание') {
          assert.equal(pose.u.pushup, true)
          for (const k of ['ra', 'la', 'rl', 'll'] as const) {
            const from = kinematics(id, at(frames, 0).rig).limbs[k].support
            const now = art.solution.limbs[k].support
            assert.ok(Math.hypot(now[0] - from[0], now[1] - from[1]) < 0.05, id + ' ' + name + ' ' + k)
          }
        } else {
          assert.ok(art.pair)
          assert.ok(Math.max(...art.pair.errors) < 0.01)
        }
      }
      assert.match(previewPart(frames, { ...opts, parts: ['ra'] }).error!, /упражнения/)
    }
})
