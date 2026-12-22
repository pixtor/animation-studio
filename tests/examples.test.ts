import assert from 'node:assert/strict'
import test from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { oneTouch } from '../src/core/examples/oneTouch'
import { express } from '../src/core/examples/express'
import { totalTicks, type Actor, type Frame, type Picture, type Project } from '../src/core/model'
import { validate } from '../src/core/validation'
import { hand, resolve } from '../src/rig'
import { nightWatch } from '../src/core/examples/nightWatch'
import { pivot } from '../src/art/puppet'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

function silent(copy: Project, seconds: number, captions: string[]) {
  const doc = validate(JSON.parse(JSON.stringify(copy)))
  assert.deepEqual(doc.sounds, [])
  assert.ok(Object.values(doc.media).every((m) => m.kind === 'image'))
  assert.equal(totalTicks(doc) / doc.fps, seconds)
  const frames = doc.scenes.flatMap((s) => s.frames)
  const words = frames.flatMap((f) =>
    f.layers
      .filter((l) => l.kind === 'text' && l.style === 'subtitle')
      .map((l) => l.kind === 'text' && l.text),
  )
  assert.deepEqual([...new Set(words)], captions)
  for (const f of frames) {
    for (const l of f.layers) {
      if (l.kind !== 'actor') continue
      assert.equal(l.movement?.actor, l.character)
      assert.ok(l.movement!.tracks.length)
      assert.ok(l.rig)
    }
  }
  return doc.scenes.map((s) => s.frames)
}

function actor(f: Frame, id: string) {
  const found = f.layers.find((l): l is Actor => l.kind === 'actor' && l.character === id)
  assert.ok(found)
  return found
}

test('Express keeps both passengers behind the doors and holds floor three through the entire loop', () => {
  const [intro, talk, ride, floor, joke] = silent(express(), 11, [
    'Вам на какой?',
    'На третий, пожалуйста.',
    'Мы уже на третьем.',
    'Вот это скорость!',
  ])
  const door = (f: Frame) => f.layers.find((l) => l.id === 'doors')
  const plate = (f: Frame) => f.layers.find((l) => l.name === 'Табло · третий этаж')
  const group = [...intro, ...talk, ...ride, ...floor, ...joke]
  for (const f of group) {
    assert.ok(plate(f))
    assert.equal(plate(f)!.id, plate(intro[0])!.id)
    const panel = door(f)
    if (panel) {
      for (const role of ['ivan', 'vlad'])
        assert.ok(f.layers.indexOf(actor(f, role)) < f.layers.indexOf(panel))
    }
  }
  assert.deepEqual(door(intro[0]), door(joke.at(-1)!))
  assert.ok(!door(ride[0]) && door(ride[12]) && !door(ride.at(-1)!))
  const raised = actor(talk[28], 'vlad')
  assert.equal(hand('vlad', raised.rig!, 'la').p, '3')
  assert.ok(actor(floor[12], 'ivan').rig!.q.gazeY < 0)
})

test('The flashlight follows the grip through the pan, turn and reaction', () => {
  const [intro, dark, reveal, question, finale] = silent(nightWatch(), 12, [
    'Кто здесь?',
    'Мяу?',
    'Фух… Котёнок.',
    'Ты один?',
    'Ладно. Беру всех.',
  ])
  const eyes = dark.map((f) => f.layers.find((l) => l.id === 'kittenEyes')!)
  assert.ok(eyes.every((l) => l.kind === 'image'))
  assert.ok(!dark.some((f) => f.layers.some((l) => l.kind === 'actor')))
  for (const f of [...intro, ...reveal, ...question, ...finale]) {
    const a = actor(f, 'askar')
    const flash = resolve(a.character, a.rig!)
    const palm = flash.hands.ra!
    const light = f.layers.find((l) => l.name === 'Свет фонарика')!
    const beam = f.layers.find((l) => l.name === 'Луч фонарика')!
    assert.equal(palm.q.prop, 14)
    assert.equal(beam.angle, flash.solution.limbs.ra.thetaEnd)
    const x = (light.x - a.x) / a.scale + pivot[0],
      y = (light.y - a.y) / a.scale + pivot[1]
    assert.ok(Math.abs(Math.hypot(x - palm.socket[0], y - palm.socket[1]) - 80) < 1)
    const angle = (beam.angle * Math.PI) / 180
    assert.equal(beam.kind, 'image')
    if (beam.kind === 'image') {
      assert.ok(Math.abs(light.x - (beam.x - ((beam.w * beam.scale) / 2) * Math.cos(angle))) < 0.01)
      assert.ok(Math.abs(light.y - (beam.y - ((beam.w * beam.scale) / 2) * Math.sin(angle))) < 0.01)
    }
  }
  const count = (f: Frame) => f.layers.filter((l) => l.id.startsWith('visitor') && l.opacity > 0).length
  assert.equal(count(question.at(-1)!), 0)
  assert.equal(count(finale[8]), 4)
  assert.equal(count(finale.at(-1)!), 8)
})

test('The beach ball travels from hand to toe to the lens, with no reset of the outfits', () => {
  const [intro, pass, bounce, last] = silent(oneTouch(), 12, [
    'В одно касание?',
    'Давай!',
    'Ты как?',
    'А я с каких пор вратарь?',
  ])
  const ball = (f: Frame) =>
    f.layers.find((l): l is Picture => l.kind === 'image' && l.name === 'Пляжный мяч')!
  const radius = (b: Picture) => (b.w * b.scale) / 2
  for (const f of [...intro, ...pass, ...bounce, ...last]) {
    for (const id of ['timur', 'emil']) {
      const a = actor(f, id)
      assert.equal(a.rig!.outfit, 'resort')
      assert.equal(a.movement!.base.outfit, 'resort')
    }
  }
  const release = pass[7],
    timur = actor(release, 'timur')
  const fingers = resolve('timur', timur.rig!).hands.ra!
  const socket = timur.y + (fingers.socket[1] - pivot[1]) * timur.scale
  assert.ok(Math.abs(ball(release).y + radius(ball(release)) - socket) < 5)
  const path = pass.slice(7, 25).map(ball)
  for (let i = 1; i < path.length - 1; i++) {
    assert.ok(path[i].x > path[i - 1].x)
    assert.ok(path[i + 1].y - 2 * path[i].y + path[i - 1].y > 0)
  }
  const contact = pass[24],
    emil = actor(contact, 'emil')
  const toe = resolve('emil', emil.rig!).feet.ll!.bones.E
  const x = emil.x + (toe[0] - pivot[0]) * emil.scale
  const y = emil.y + (toe[1] - pivot[1]) * emil.scale
  assert.ok(
    Math.abs(Math.hypot(ball(contact).x - x, ball(contact).y - y) - radius(ball(contact))) < 0.01,
  )
  const hit = ball(pass.at(-1)!)
  assert.ok(radius(hit) > Math.hypot(960, 540))
  assert.ok(Math.abs(radius(hit) - radius(ball(bounce[0]))) < 0.01)
  assert.ok(!ball(last[0]))
})
