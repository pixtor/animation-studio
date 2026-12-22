import assert from 'node:assert/strict'
import { test } from 'node:test'
import { castActor, frame, project } from '../src/core/model'
import { readMotionScene } from '../src/core/motionFile'
import { replaceActor } from '../src/core/puppets'
import { recoverSavedPoints, validate } from '../src/core/validation'
import { characters, neutral, resolve } from '../src/rig'
import { mentioned } from '../src/rig/choreo/client'
import { localPlan } from '../src/rig/local-plan.mjs'
import { buildScene } from '../src/rig/storyboard'

test('Timer and Koresh have independent roles, distinct heads and fixed clothing', () => {
  const cast = ['timur', 'koresh'] as const
  assert.deepEqual(
    cast.map((id) => characters.find((c) => c.id === id)?.name),
    ['Тимер', 'Кореш'],
  )
  for (let view = 0; view < 8; view++) {
    const a = castActor('16:9', 'timur', neutral('timur', view))
    const b = castActor('16:9', 'koresh', neutral('koresh', view))
    const x = resolve(a.character, { ...a.rig!, outfit: 'classic' })
    const y = resolve(b.character, { ...b.rig!, outfit: 'resort' })
    assert.deepEqual(x.solution.body, y.solution.body)
    assert.ok(x.layers.some((l) => l.key === 'shirt'))
    assert.ok(!x.layers.some((l) => l.key === 'hoodie'))
    assert.ok(y.layers.some((l) => l.key === 'hoodie'))
    assert.ok(!y.layers.some((l) => l.key === 'shirt'))
    assert.notDeepEqual(
      x.layers.find((l) => l.key === 'hair'),
      y.layers.find((l) => l.key === 'hair'),
    )
    assert.equal(x.feet.ll.model, 'tm-resort')
    assert.equal(y.feet.ll.model, 'tm')
    replaceActor(a, 'koresh')
    assert.equal(a.name, 'Кореш')
    assert.ok(resolve(a.character, a.rig!).layers.some((l) => l.key === 'hoodie'))
    replaceActor(a, 'timur')
    assert.equal(a.name, 'Тимер')
    assert.equal(a.rig!.outfit, 'resort')
  }
})

test('both names work in scripts, including declensions and the old spelling', () => {
  const prompt = 'Тимер кивает. Кореш машет рукой.'
  const cast = mentioned(prompt)
  assert.deepEqual(cast, ['timur', 'koresh'])
  assert.deepEqual(mentioned('К Тимуру с Корешем, от Тимера к Корешу'), cast)
  assert.deepEqual(mentioned('корешок, тимуровец'), [])
  const plan = localPlan({ prompt, cast })
  assert.deepEqual(
    plan.beats.map((b) => b.actor),
    cast,
  )
  const scene = buildScene({ ...plan, cast, provider: 'local' }, { fps: 12, format: '9:16' })
  for (const f of scene.frames)
    assert.deepEqual(
      f.layers.filter((a) => a.kind === 'actor').map((a) => a.character),
      cast,
    )
})

test('older projects and Figma keys keep the hoodie, layer identity and custom names', async () => {
  const doc = project()
  const actor = castActor('16:9', 'timur')
  actor.name = 'Ведущий'
  actor.rig!.outfit = 'classic'
  const guest = castActor('16:9', 'timur')
  guest.name = 'Тимур'
  doc.scenes[0].frames = [frame(undefined, [actor, guest])]
  const restored = validate(JSON.parse(JSON.stringify(doc)))
  const expected = [
    [actor.id, 'koresh', 'Ведущий'],
    [guest.id, 'timur', 'Тимер'],
  ]
  const roles = (p: typeof doc) =>
    p.scenes[0].frames[0].layers
      .filter((a) => a.kind === 'actor')
      .map((a) => [a.id, a.character, a.name])
  assert.deepEqual(roles(restored), expected)
  assert.equal(recoverSavedPoints(doc), true)
  assert.deepEqual(roles(doc), expected)
  assert.equal(recoverSavedPoints(doc), false)
  const pose = { ...actor.rig, outfit: undefined }
  const motion = {
    type: 'slonyata-motion',
    version: 1,
    title: 'Проба',
    character: 'timur',
    fps: 24,
    frames: [{ pose, ticks: 3 }],
  }
  const s = await readMotionScene(new Blob([JSON.stringify(motion)]), doc, doc.scenes[0].frames[0].bg)
  assert.equal(s.frames[0].layers.find((a) => a.kind === 'actor')?.character, 'koresh')
})
