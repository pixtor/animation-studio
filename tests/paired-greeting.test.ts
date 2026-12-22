import test from 'node:test'
import assert from 'node:assert/strict'
import { characters, resolve } from '../src/rig'
import type { CharacterId, RigPoint } from '../src/rig'
import { formats } from '../src/core/model'
import type { Actor, Format } from '../src/core/model'
import { buildScene } from '../src/rig/storyboard'
import type { StoryPlan } from '../src/rig/storyboard'
import { localPlan } from '../src/rig/local-plan.mjs'
import { pairedGreeting } from '../src/rig/choreo/localMotion.mjs'
import { knownPlan } from '../src/rig/choreo/client'
const greetings = ['highFive', 'fistBump', 'handshake'] as const
const sample = (cast: CharacterId[], motion: (typeof greetings)[number]): StoryPlan => ({
  cast,
  provider: 'local',
  ...pairedGreeting(cast, motion),
})
test('paired greetings in different formats align the palms, knuckles and handshake without sliding feet', () => {
  let formatsIndex = 0
  for (const motion of greetings)
    for (const { id: left } of characters)
      for (const { id: right } of characters) {
        if (left === right) continue
        const p = sample([left, right], motion)
        const valid = knownPlan(p)
        assert.ok(valid)
        const kinds = Object.keys(formats) as Format[],
          format = kinds[formatsIndex++ % kinds.length]
        const [width, height] = formats[format],
          notes: string[] = []
        const scene = buildScene(valid, { format, fps: 12, notes })
        const name = [motion, format, left, right].join('/')
        assert.deepEqual(notes, [], name)
        const midpoint = scene.frames[Math.floor(scene.frames.length / 2)]
        const contacts = (midpoint.layers as Actor[]).map((a, i) => {
          const k = i === 0 || motion === 'handshake' ? 'ra' : 'la'
          const draw = resolve(a.character, a.rig!),
            h = draw.hands[k]!
          const sign = i ? -1 : 1
          const x = (p: RigPoint) => ((a.x - width / 2) / a.scale + p[0] - 427) * sign
          const y = (p: RigPoint) => a.y / a.scale + p[1] - 506
          const top = Math.max(...h.fingers.slice(0, 4).flatMap((f) => f.points.map(x)))
          if (motion === 'fistBump') assert.ok(Math.abs(top + 7) < 3, name)
          if (motion === 'highFive') assert.ok(Math.abs(top) < 8, name)
          if (motion === 'handshake') assert.ok(Math.abs(x(h.socket)) < 2, name)
          const foot = (a.y / a.scale + Math.max(draw.feet.ll!.low, draw.feet.rl!.low) - 506) * a.scale
          assert.ok(foot > height * 0.55 && foot < height, name)
          for (const f of scene.frames) {
            const actor = f.layers[i] as Actor
            assert.deepEqual([actor.x, actor.y, actor.scale], [a.x, a.y, a.scale], name)
            assert.deepEqual(actor.rig!.u.ll, a.rig!.u.ll, name)
            assert.deepEqual(actor.rig!.u.rl, a.rig!.u.rl, name)
          }
          return { foot, hand: y(h.socket) }
        })
        assert.ok(Math.abs(contacts[0].foot - contacts[1].foot) < 0.01, name)
        assert.ok(Math.abs(contacts[0].hand - contacts[1].hand) < 5, name)
      }
})
test('paired greetings honor manual marks, continuation and muted or differently timed tracks', () => {
  const cast: CharacterId[] = ['emil', 'ilya']
  const stage = { format: '16:9', fps: 12 } as const
  for (const variant of ['position', 'timing', 'mute', 'continue']) {
    const plan = sample(cast, 'highFive')
    const lead = plan.beats[0],
      track = lead.tracks![0]
    if (variant === 'position') lead.keys = [{ at: 0, place: { x: 23 } }]
    if (variant === 'timing') track.start = 0.2
    if (variant === 'mute') track.muted = true
    const first = buildScene(
      { ...plan, beats: [{ action: 'pose', actor: 'emil', seconds: 0.7 }] },
      stage,
    ).frames[0]
    if (variant === 'continue') first.layers[0].x = 545
    const scene = buildScene(plan, { ...stage, start: variant === 'continue' ? first : undefined })
    assert.equal(scene.frames[0].layers[0].x, variant === 'position' ? 1920 * 0.23 : first.layers[0].x)
    assert.equal(scene.frames[0].layers[1].x, first.layers[1].x)
  }
})
test('the offline director understands three two-person greetings and skips names inside dialogue', () => {
  const cast: CharacterId[] = ['emil', 'ilya']
  const step = (prompt: string) => localPlan({ cast, prompt }).beats[0]
  for (const [text, motion] of [
    ['дают друг другу пять', 'highFive'],
    ['стукаются кулаками', 'fistBump'],
    ['пожимают руки', 'handshake'],
  ]) {
    const lead = step('Эмиль и Илья ' + text)
    assert.equal(lead.tracks?.[0].motion, motion)
    assert.equal(lead.parallel?.[0].tracks?.[0].motion, motion)
  }
  for (const prompt of [
    'Эмиль говорит «Дай пять!»',
    'Эмиль и Илья не дают пять',
    'Они дают пять минут на ответ',
  ]) {
    assert.equal(step(prompt).tracks, undefined)
  }
})
