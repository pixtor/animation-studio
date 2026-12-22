import assert from 'node:assert/strict'
import test from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { express } from '../src/core/examples/express'
import { totalTicks, type Actor, type Frame, type Project } from '../src/core/model'
import { validate } from '../src/core/validation'
import { hand } from '../src/rig'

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
