import assert from 'node:assert/strict'
import test from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { armPart, paintOrder, setArmDepth } from '../src/art/depth'
import { drawFrame, hitLayer, toWorld } from '../src/art/paint'
import type { Actor, Layer } from '../src/core/model'
import { castActor, frame, project, shape } from '../src/core/model'
import { replaceActor } from '../src/core/puppets'
import { moveArmOver, read, removeLayer, ui, undo } from '../src/core/store'
import { validate } from '../src/core/validation'
import { action, characters, kinematics, neutral, resolve } from '../src/rig'
import { compileMotion } from '../src/rig/choreo/playMotion'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })
const format = '16:9'
test('editor groups an arm change across a scene and restores its previous stack and links with undo', () => {
  const { actor, table } = setup()
  const doc = project('Перекрытия', format)
  doc.scenes[0].frames = [
    frame(undefined, [{ ...table, locked: true }, actor]),
    frame(undefined, [structuredClone(actor), table]),
    frame(undefined, [structuredClone(actor)]),
    frame(undefined, [{ ...actor, locked: true }, structuredClone(table)]),
  ]
  ui({ doc, i: 0, s: 0, layer: actor.id, scope: 'scene', past: [], future: [] })
  const stack = (i: number) => read().doc.scenes[0].frames[i].layers
  const arms = (i: number) => (stack(i).find((l) => l.kind === 'actor') as Actor).armsOver
  moveArmOver('ra', table.id)
  assert.equal(stack(0)[0].id, actor.id)
  assert.deepEqual(arms(0), { ra: table.id })
  assert.deepEqual(arms(1), arms(0))
  assert.equal(arms(2), undefined)
  assert.equal(arms(3), undefined)
  undo()
  assert.equal(stack(0)[0].id, table.id)
  assert.equal(arms(1), undefined)
  ui({ scope: 'scene' })
  moveArmOver('ra', table.id)
  ui({ i: 1, layer: table.id })
  removeLayer()
  assert.equal(arms(1), undefined)
  assert.equal(arms(0)?.ra, table.id)
  undo()
  assert.equal(arms(1)?.ra, table.id)
})
function setup() {
  const p = compileMotion('emil', [
    { motion: 'deskRest', side: 'left' },
    { motion: 'deskRest', side: 'right' },
    { motion: 'tableRest', side: 'left' },
    { motion: 'tableRest', side: 'right' },
  ])!.sample(action('emil', neutral('emil', 7), 'sit', 1), 0.5)
  const actor = castActor(format, 'emil', p)
  Object.assign(actor, { x: 448, y: 820, scale: 1.57, shadow: false })
  const table = {
    ...shape(format, 'box'),
    name: 'Стол',
    x: 960,
    y: 862,
    w: 1920,
    h: 436,
    round: 0,
    color: '#18fa54',
  }
  const mic = {
    ...shape(format, 'box'),
    name: 'Микрофон',
    x: 386,
    y: 676,
    h: 300,
    w: 24,
    color: '#7d28fa',
  }
  return { actor, table, mic }
}

test('arm links form drawing passes without cloning the actor, even with separate props', () => {
  const { actor, table, mic } = setup()
  const layers = [actor, table, mic]
  setArmDepth(actor, 'la', table.id)
  setArmDepth(actor, 'ra', mic.id)
  const passes = paintOrder(layers)
  assert.deepEqual(
    passes.map((p) => p.layer),
    [actor, table, actor, mic, actor],
  )
  assert.deepEqual(
    passes.map((p) => p.plane),
    [
      { body: true, la: false, ra: false },
      undefined,
      { body: false, la: true, ra: false },
      undefined,
      { body: false, la: false, ra: true },
    ],
  )
  setArmDepth(actor, 'ra', table.id)
  assert.equal(paintOrder(layers).length, 4)
  assert.equal(paintOrder(layers, { ...table, hidden: true }).length, 3)
  assert.equal(paintOrder([table, actor, mic]).length, 3)
  assert.equal(paintOrder([actor, mic]).length, 2)
  assert.equal(paintOrder([actor, { ...table, opacity: 0 }]).length, 2)
  const preview = { ...actor, x: 900 }
  assert.equal(paintOrder(layers, preview)[2].layer, preview)
  assert.equal(paintOrder(layers, { ...actor, hidden: true }).length, 3)
  setArmDepth(actor, 'ra')
  setArmDepth(actor, 'la')
  assert.equal(actor.armsOver, undefined)
  assert.equal(paintOrder(layers).length, 3)
})

test('each guest retains the foreground link, cuffs, wristwear and fingers through a project round trip', () => {
  for (const { id } of characters) {
    const { actor, table } = setup()
    actor.armsOver = { ra: table.id }
    replaceActor(actor, id)
    const doc = project('Стол', format)
    doc.scenes[0].frames = [frame(undefined, [actor, table])]
    const [guest] = validate(JSON.parse(JSON.stringify(doc))).scenes[0].frames[0].layers as Actor[]
    assert.deepEqual(guest.armsOver, { ra: table.id })
    const { layers } = resolve(id, guest.rig!)
    for (const k of ['ra', 'la'] as const) {
      const parts = layers.filter((l) => armPart(id, l) === k)
      assert.ok(
        parts.some((l) => l.key === k + 'Hand'),
        id,
      )
      assert.ok(
        parts.some((l) => /sleeve|arm|lower|B$/i.test(l.key)),
        id,
      )
      assert.ok(parts.every((l) => !/watch/i.test(l.key) || k === 'la'))
    }
    assert.equal(armPart(id, { key: 'jaw', paths: [] }), 'body')
    assert.equal(armPart(id, { key: 'customCup', handPart: 'la', paths: [] }), 'la')
  }
})

test('the tabletop covers the torso and far wrist while the near elbow and hand stay in front', () => {
  const { actor, table, mic } = setup()
  const cv = createCanvas(1920, 1080)
  const render = (...layers: Layer[]) => {
    drawFrame(cv as unknown as HTMLCanvasElement, frame(undefined, layers), [1920, 1080])
    return (x: number, y: number) => Array.from(cv.getContext('2d').getImageData(x, y, 1, 1).data)
  }
  const at = (layers: Layer[], x: number, y: number) =>
    hitLayer(frame(undefined, layers), { x, y }, 0)?.id
  const desk = [24, 250, 84, 255],
    stand = [125, 40, 250, 255]
  const near = [290, 710],
    wrist = [545, 710],
    far = [826, 671],
    torso = [449, 796]
  const points = [near, wrist, far, torso]
  const take = (layers: Layer[]) => {
    const pixel = render(...layers)
    return points.map(([x, y]) => pixel(x, y))
  }
  const original = take([actor])
  const stack = [actor, table, mic]
  assert.deepEqual(take(stack), [desk, desk, desk, desk])
  actor.armsOver = { ra: table.id }
  assert.deepEqual(take(stack), [original[0], original[1], desk, desk])
  assert.equal(at(stack, 545, 710), actor.id)
  assert.equal(at(stack, 826, 671), table.id)
  assert.equal(at(stack, 386, 710), mic.id)
  assert.deepEqual(render(...stack)(386, 710), stand)
  table.locked = true
  assert.equal(at(stack, 826, 671), undefined)
  assert.equal(at(stack, 449, 796), undefined)
  assert.equal(at(stack, 545, 710), actor.id)
  actor.armsOver.la = table.id
  assert.deepEqual(take(stack), [original[0], original[1], original[2], desk])
  assert.equal(at(stack, 826, 671), actor.id)
  table.hidden = true
  assert.deepEqual(take(stack), original)
  table.hidden = false
  actor.flip = true
  actor.x = 1100
  actor.scale = 1.2
  actor.angle = -8
  const [x, y] = kinematics(actor.character, actor.rig!).limbs.ra.e
  const q = toWorld(actor, { x: x - 427, y: y - 506 })
  const expected = render(actor)(q.x, q.y)
  assert.deepEqual(render(...stack)(q.x, q.y), expected)
  assert.equal(at(stack, q.x, q.y), actor.id)
})

test('a partly transparent guest is composited once per arm, and neither sleeve cuts a hole in the scene', () => {
  const { actor, table } = setup()
  const canvas = createCanvas(1920, 1080)
  const cv = canvas as unknown as HTMLCanvasElement
  const color = (x: number, y: number) =>
    Array.from(canvas.getContext('2d').getImageData(x, y, 1, 1).data)
  actor.armsOver = { ra: table.id, la: table.id }
  drawFrame(cv, frame(undefined, [actor, table]), [1920, 1080])
  const opaque = color(545, 710)
  actor.opacity = 0.5
  drawFrame(cv, frame(undefined, [actor, table]), [1920, 1080])
  const bg = color(449, 796)
  assert.deepEqual(bg, [24, 250, 84, 255])
  assert.ok(color(545, 710).every((n, i) => Math.abs(n - (opaque[i] + bg[i]) / 2) < 2))
  assert.equal(color(300, 505)[3], 255)
  table.shape = 'oval'
  assert.equal(hitLayer(frame(undefined, [actor, table]), { x: 449, y: 670 }, 0)?.id, actor.id)
})
