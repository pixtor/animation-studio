import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { parseDirection } from '../server/direction.mjs'
import { armPart } from '../src/art/depth'
import { motionFile } from '../src/core/validation'
import { changeView, characters, grip, neutral, presets, resolve, setHand, shoes } from '../src/rig'
import { knownPlan, mentioned } from '../src/rig/choreo/client'
import { compileMotion } from '../src/rig/choreo/playMotion'
import { localPlan } from '../src/rig/local-plan.mjs'

const id = 'askar'
const sides = ['ra', 'la'] as const
const pocket = () => presets(id).find((p) => p.id === 'pockets')!.pose

test('Askar is available in local scripts and an eight-role DeepSeek continuation', () => {
  for (const name of ['Аскар', 'Аскара', 'Аскару', 'Аскаром', 'Аскаре'])
    assert.deepEqual(mentioned(name), [id])
  assert.deepEqual(mentioned('Мадагаскар, маскарад и Тимур'), ['timur'])
  const prompt = 'Эмиль кивает. Аскар машет рукой.'
  const plan = localPlan({ prompt, cast: ['emil', id] })
  assert.deepEqual(
    plan.beats.map((b) => [b.actor, b.action]),
    [
      ['emil', 'nod'],
      [id, 'wave'],
    ],
  )
  assert.ok(knownPlan({ ...plan, cast: ['emil', id], provider: 'local' }))

  const cast = characters.map((c) => c.id)
  assert.equal(characters.find((c) => c.id === id)?.name, 'Аскар')
  const snapshot = cast.map((name, i) => ({
    id: name,
    pose: neutral(name, 0),
    x: (i + 1) / (cast.length + 1),
    y: 0.6,
    scale: 1,
    flip: false,
    angle: 0,
  }))
  const brief = parseDirection({ provider: 'deepseek', mode: 'continue', prompt, cast, snapshot })
  assert.deepEqual(
    brief.snapshot.map((s) => s.id),
    cast,
  )
})

test('Askar keeps his skin tone, watch on the left wrist and interchangeable trainers', () => {
  assert.ok(shoes('emil').some((shoe) => shoe.id === 'ak'))
  for (let view = 0; view < 8; view++) {
    const { layers, feet } = resolve(id, neutral(id, view))
    for (const k of sides) {
      const palm = layers.find((l) => l.handPart === k)!
      assert.equal(armPart(id, palm), k)
      assert.ok(palm.paths.some((p) => ['#FFC298', '#E8AA80'].includes(p.fill ?? '')))
    }
    const watch = layers.filter((l) => l.key.endsWith('Watch'))
    assert.equal(watch.length, 1)
    assert.equal(armPart(id, watch[0]), 'la')
    for (const k of ['ll', 'rl'] as const) {
      assert.equal(feet[k]?.model, 'ak')
      if (view === 1 || view === 7) {
        const shoe = layers.find((l) => l.key === k + 'Shoe')!
        assert.equal(shoe.paths.filter((p) => p.name?.startsWith('Белая полоса')).length, 3)
      }
    }
  }
})

test('A step moves both wrists with the hoodie pocket in every projection', () => {
  const motion = compileMotion(id, [{ motion: 'march' }])!
  const base = pocket()
  for (let view = 0; view < 8; view++) {
    const pose = changeView(id, base, view)
    const ref = resolve(id, pose).solution
    for (let phase = 0; phase < 8; phase++) {
      const step = motion.sample(pose, phase / 8)
      const { layers, solution } = resolve(id, step)
      assert.equal(step.opt.pockets, true)
      for (const k of sides) {
        assert.ok(layers.some((l) => l.handPart === k))
        for (const axis of [0, 1]) {
          const before = ref.limbs[k].w[axis] - ref.body.hip[axis]
          const after = solution.limbs[k].w[axis] - solution.body.hip[axis]
          assert.ok(Math.abs(after - before) < 0.001)
        }
      }
    }
  }
})

test('Opening one hand or picking up a phone leaves the other hand inside the pocket', () => {
  for (const side of sides) {
    const other = side === 'ra' ? 'la' : 'ra'
    for (const pose of [setHand(id, pocket(), side, '5'), grip(id, pocket(), side, 10)]) {
      const { layers } = resolve(id, pose)
      const pouch = layers.findIndex((l) => l.key === 'pocket')
      const inside = layers.findIndex((l) => l.handPart === other)
      assert.ok(inside >= 0 && inside < pouch)
      assert.ok(layers.findIndex((l) => l.handPart === side) > pouch)
    }
  }
})

test('A far-hand wave reaches past the hair without moving in front of the head', () => {
  for (const view of [2, 3, 5, 6]) {
    const side = view < 4 ? 'right' : 'left'
    const k = side === 'right' ? 'ra' : 'la'
    const motion = compileMotion(id, [
      { motion: 'wave', side },
      { motion: 'palm', side },
    ])!
    const base = changeView(id, pocket(), view)
    for (const t of [1 / 3, 5 / 12, 0.5, 7 / 12, 2 / 3]) {
      const { layers, solution } = resolve(id, motion.sample(base, t))
      const hand = layers.findIndex((l) => l.handPart === k)
      assert.ok(hand >= 0 && hand < layers.findIndex((l) => l.key === 'hairCap'))
      const outward = side === 'right' ? -1 : 1
      const reach = outward * (solution.limbs[k].w[0] - solution.body.head[0])
      assert.ok(reach > 100, `view ${view}, phase ${t}, wrist ${reach}`)
    }
  }
})

test('The Figma greeting is an editable clip with a wave and speech', () => {
  const path = new URL('../figma/rig/examples/hello-askar.motion.json', import.meta.url)
  const clip = motionFile.parse(JSON.parse(readFileSync(path, 'utf8')))
  assert.equal(clip.character, id)
  const wrists = clip.frames.map(({ pose }) => resolve(id, pose).solution.limbs.ra.w[1])
  assert.ok(Math.max(...wrists) - Math.min(...wrists) > 160)
  assert.ok(new Set(clip.frames.map(({ pose }) => pose.q.mouth)).size > 4)
  assert.ok(clip.frames.some(({ pose }) => pose.q.blinkL > 80 && pose.q.blinkR > 80))
})
