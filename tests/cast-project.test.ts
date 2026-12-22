import test from 'node:test'
import assert from 'node:assert/strict'
import { castActor, frame, newScene, project } from '../src/core/model'
import { action, characters, kinematics, neutral } from '../src/rig'
import { facePoint } from '../src/rig/choreo/body.mjs'
import type { CharacterId } from '../src/rig'
import type { Actor, Frame } from '../src/core/model'
import { castReport, replaceActor, replaceRole } from '../src/core/puppets'
import { load, change, undo, read } from '../src/core/store'
import { buildScene } from '../src/rig/storyboard'
import { validate } from '../src/core/validation'
import { compileMotion } from '../src/rig/choreo/playMotion'

const actor = (frame: Frame, who: string) =>
  frame.layers.find((l): l is Actor => l.kind === 'actor' && l.character === who)!

test('a guest stays seated at the same tabletop between wide shots, close-ups and hand accents', () => {
  for (const guest of ['emil', 'ilya'] as const) {
    const view = guest === 'emil' ? 7 : 1
    const k = view === 7 ? 'ra' : 'la'
    const rest = compileMotion(guest, [
      { motion: 'deskRest' },
      { motion: 'deskRest', side: 'left' },
      { motion: 'tableRest' },
      { motion: 'tableRest', side: 'left' },
    ])!.sample(action(guest, neutral(guest, view), 'sit', 1), 0.5)
    const tracks = [
      { motion: 'tableBeat' as const, side: view === 7 ? ('right' as const) : ('left' as const) },
    ]
    const clip = compileMotion(guest, tracks)!
    function seat(gain: number, at: number, tagged: boolean) {
      const base = structuredClone(rest)
      if (tagged) base.details = { ...base.details, support: 'desk' }
      const a = castActor('16:9', guest, clip.sample(base, at))
      a.x = 517
      a.y = 815 * gain
      a.scale = 1.5 * gain
      a.id = guest
      a.shadow = false
      a.movement = { id: 'clip', at, tracks, base, actor: guest }
      return a
    }
    function height(a: Actor) {
      const base = a.movement!.base
      const { body, limbs } = kinematics(a.character, base)
      const crown = facePoint(a.character, base, body.head, k === 'ra' ? -1 : 1, 'crown')
      const y = (n: number) => a.y + (n - 506) * a.scale
      return [y(limbs[k].w[1]), y(crown[1])]
    }
    function transfer(id: CharacterId, gain: number, at: number, tagged: boolean) {
      const a = seat(gain, at, tagged)
      const initial = height(a)
      replaceActor(a, id)
      assert.equal(a.movement?.actor, id)
      for (const [i, y] of height(a).entries())
        assert.ok(Math.abs(y - initial[i]) < 0.001, [guest, id, gain, at, i, y, initial[i]].join('/'))
      return a
    }
    for (const { id } of characters)
      for (const gain of [1, 1.82]) {
        const wide = transfer(id, gain, 0, false)
        const raised = transfer(id, gain, 0.45, true)
        assert.equal(wide.y, raised.y)
        assert.equal(wide.scale, raised.scale)
        assert.notDeepEqual(wide.rig!.u[k], raised.rig!.u[k])
        replaceActor(raised, guest)
        assert.ok(Math.abs(raised.y - 815 * gain) < 0.001)
        assert.ok(Math.abs(raised.scale - 1.5 * gain) < 0.00001)
      }
  }
})
const scripted = () =>
  buildScene(
    {
      title: 'Подкаст',
      provider: 'local',
      location: 'park-walk',
      cast: ['ilya', 'emil'],
      beats: [
        {
          action: 'idle',
          actor: 'ilya',
          seconds: 1,
          parallel: [{ actor: 'emil', action: 'pose', view: 0, tracks: [{ motion: 'salute' }] }],
        },
      ],
    },
    { format: '16:9', fps: 12, summer: ['emil'] },
  )

test('all scenes find newly created roles, keep manual edits, recalculate tracks, update scenario and undo once', () => {
  const doc = project()
  const role = actor(doc.scenes[0].frames[0], 'emil')
  const duplicate = castActor(doc.format)
  doc.scenes[0].frames[0].layers.push(duplicate)
  const other = newScene(doc.format, 2)
  const locked = castActor(doc.format)
  locked.locked = true
  other.frames.push(frame(undefined, [locked]))
  const shot = scripted()
  const focus = shot.frames[6],
    hero = actor(focus, 'emil'),
    partner = actor(focus, 'ilya')
  hero.name = 'Ведущий'
  hero.rig!.q.smile = 53
  doc.scenes.push(other, shot)
  doc.media.sound = {
    kind: 'audio',
    id: 'sound',
    name: 'Эфир',
    data: 'data:audio/wav;base64,AAAA',
    duration: 1,
  }
  doc.sounds.push({
    id: 's',
    name: 'Эфир',
    sceneId: shot.id,
    media: 'sound',
    length: 1,
    start: 0,
    trim: 0,
    gain: 1,
    muted: false,
    fadeIn: 0,
    fadeOut: 0,
  })
  load(doc)
  const report = castReport()
  change((d) => {
    assert.equal(replaceRole(d, role, 'timur', report), shot.frames.length + 2)
  })
  const edited = read().doc
  assert.deepEqual(report, { scenes: 3, locked: 1, ambiguous: 0, occupied: 0 })
  assert.equal(read().past.length, 1)
  assert.equal(edited.scenes[0].frames[0].layers[1], duplicate)
  assert.equal(edited.scenes[1].frames[1].layers[0], locked)
  assert.equal(actor(edited.scenes[1].frames[0], 'timur').name, 'Тимур')
  assert.equal(edited.sounds, doc.sounds)
  assert.equal(edited.media, doc.media)
  const current = edited.scenes[2],
    next = actor(current.frames[6], 'timur')
  assert.equal(actor(current.frames[6], 'ilya'), partner)
  assert.equal(current.frames[6].bg, focus.bg)
  assert.equal(next.name, 'Ведущий')
  assert.equal(next.rig!.q.smile, 53)
  assert.equal(next.movement?.actor, 'timur')
  assert.deepEqual(next.movement?.tracks, hero.movement?.tracks)
  const source = next.movement!
  const solved = compileMotion('timur', source.tracks)!.sample(source.base, source.at)
  assert.deepEqual(next.rig!.u.ra, solved.u.ra)
  assert.deepEqual(current.story?.plan.cast, ['ilya', 'timur'])
  assert.deepEqual(current.story?.summer, ['timur'])
  assert.equal(current.story?.plan.beats[0].parallel?.[0].actor, 'timur')
  assert.deepEqual(current.story?.plan.beats[0].parallel?.[0].tracks, source.tracks)
  assert.equal(validate(JSON.parse(JSON.stringify(edited))).scenes[2].story?.plan.cast[1], 'timur')
  undo()
  assert.equal(read().doc, doc)
  undo(true)
  assert.equal(read().doc, edited)
})

test('all scenes report ambiguous doubles and an occupied scripted role without swapping the partner', () => {
  const doc = project(),
    other = newScene(doc.format, 2)
  const role = actor(doc.scenes[0].frames[0], 'emil')
  other.frames[0].layers.push(castActor(doc.format))
  doc.scenes.push(other, scripted())
  const report = castReport()
  load(doc)
  change((d) => {
    assert.equal(replaceRole(d, role, 'ilya', report), 1)
  })
  assert.equal(read().doc.scenes[1], other)
  assert.equal(read().doc.scenes[2], doc.scenes[2])
  assert.deepEqual(report, { scenes: 1, locked: 0, ambiguous: 1, occupied: 1 })
})
