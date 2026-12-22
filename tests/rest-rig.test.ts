import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { test } from 'node:test'
import { setLibrary } from '../src/art/vector'
import { jointMotions, motionSequence } from '../src/core/animation'
import { actor, castActor, frame, project, totalTicks } from '../src/core/model'
import type { Actor, Frame, Project } from '../src/core/model'
import { projectFile, readProject } from '../src/core/persistence'
import { enableJoints, replaceActor, replaceRole, restRole } from '../src/core/puppets'
import { classicRestDay, restDay } from '../src/core/restDay'
import { change, load, read, undo } from '../src/core/store'
import { validate } from '../src/core/validation'
import { characters, neutral, resolve, setFace, setHand } from '../src/rig'
import { pushup } from '../src/rig/choreo/pushup'

setLibrary(
  JSON.parse(
    gunzipSync(readFileSync(new URL('../public/actors/emil.v1.bin', import.meta.url))).toString(),
  ),
)

const frames = (d: Project) => d.scenes.flatMap((s) => s.frames)
const actorIn = (f: Frame) => f.layers.find((l): l is Actor => l.kind === 'actor' && l.id === 'emil')
const cast = (d: Project) =>
  frames(d)
    .map(actorIn)
    .filter((a): a is Actor => !!a)
const first = (d: Project, set: Actor['set'], index: number) =>
  cast(d).find((a) => a.set === set && a.index === index)!
const same = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.001, `${a} vs ${b}`)
const plain = (v: unknown) => JSON.parse(JSON.stringify(v))

test('Rest Day keeps every cut, duration, background and editable Figma phase', () => {
  const old = classicRestDay(),
    doc = restDay()
  assert.equal(doc.scenes.length, 9)
  assert.equal(doc.fps, 12)
  assert.equal(totalTicks(doc), 720)
  assert.equal(frames(doc).length, 564)
  assert.equal(cast(doc).length, 502)
  assert.deepEqual(doc.sounds, [])
  assert.deepEqual(doc.media, {})
  assert.deepEqual(
    doc.scenes.map((s) => s.name),
    old.scenes.map((s) => s.name),
  )
  const cuts = (d: Project) =>
    frames(d).map((f) => [
      f.ticks,
      f.bg,
      f.layers.map((l) => [l.kind, l.id, 'set' in l ? l.set : null, 'index' in l ? l.index : null]),
    ])
  assert.deepEqual(cuts(doc), cuts(old))
  assert.ok(cast(old).every((a) => !a.rig))
  assert.ok(cast(doc).every((a) => a.rig))
  for (const a of cast(doc).filter((a) => a.set === 'walk')) {
    assert.equal(a.rig!.view, Math.trunc(a.index / 8))
    assert.equal(a.motion?.kind, 'run')
    assert.equal(a.motion?.phase, a.index % 8)
  }
  const titles = frames(doc)
    .flatMap((f) => f.layers)
    .filter((l) => l.id === 'title' && l.kind === 'text')
  assert.ok(titles.length)
  const watch = doc.scenes[0].frames[0].layers.find((l) => l.id === 'wrist')
  assert.ok(watch?.kind === 'decor' && watch.performer === 'emil')
})

test('All seven actors can play the whole film and return to the exact original motion', () => {
  const doc = restDay(),
    baseline = structuredClone(doc),
    before = cast(baseline)
  for (const { id, name } of [...characters.slice(1), characters[0]]) {
    assert.equal(replaceRole(doc, restRole(doc)!, id), 502)
    validate(doc)
    const all = cast(doc)
    assert.ok(all.every((a) => a.character === id && a.rig && a.id === 'emil'))
    if (id === 'ivan') assert.ok(all.every((a) => a.rig?.opt.clock === true))
    assert.ok(
      frames(doc).some((f) => f.layers.some((l) => l.kind === 'text' && l.text === name.toUpperCase())),
    )
    assert.ok(
      frames(doc).some((f) =>
        f.layers.some((l) => l.kind === 'text' && l.text === 'Меня ' + name + ' зовут.'),
      ),
    )
    for (const a of all) {
      if (a.set === 'press') same(a.rig!.opt.pushupDepth as number, a.index / 8)
      if (a.set === 'curls') assert.equal(a.rig!.u.fingers?.ra?.prop, 2)
      if (a.set === 'rest' && a.index >= 20 && a.index <= 24) assert.equal(a.rig!.u.pair?.kind, 'rail')
    }
    for (const index of [20, 21, 22, 23, 24]) {
      const f = frames(doc).find((f) => actorIn(f)?.set === 'rest' && actorIn(f)?.index === index)!
      const a = actorIn(f)!,
        rack = f.layers.find((l) => l.id === 'gym-rack')!
      const { pair } = resolve(id, a.rig!)
      assert.ok(pair)
      const [k, , x] = pair.camera[0]
      const y = pair.camera[1][2]
      same(a.x + a.scale * (pair.center[0] * k + x - 427), rack.x)
      same(a.y + a.scale * (pair.center[1] * k + y - 506), rack.y + (109 - 610) * rack.scale)
      same(a.scale * 686 * k, 620 * rack.scale)
    }
    for (const index of [82, 83, 84, 87, 88, 89]) {
      const a = first(doc, 'rest', index),
        stage = resolve(id, a.rig!)
      for (const side of ['ra', 'la'] as const) {
        const hand = stage.hands[side]!,
          arm = stage.solution.limbs[side]
        const x = a.x + a.scale * (hand.socket[0] - 427)
        assert.ok(x > 80 && x < 1000)
        if (index === 89) assert.ok(Math.abs(arm.w[0] - arm.e[0]) > 58)
      }
    }
  }
  cast(doc).forEach((a, i) => {
    const prior = before[i]
    same(a.x, prior.x)
    same(a.y, prior.y)
    same(a.scale, prior.scale)
    // The .slon JSON representation treats -0 and 0 as the same angle.
    assert.deepEqual(plain(a.rig), plain(prior.rig))
  })
})

test('Legacy .slon files change on command, preserve edits and round-trip without rebuilding the timeline', async () => {
  const original = classicRestDay()
  const actions = cast(original)
  const featured = first(original, 'rest', 59)
  featured.name = 'Ведущий'
  featured.x += 27
  featured.changes.rightHand = {
    values: { Жест: 'Лайк', Ракурс: '02 · Тыл ¾ · большой палец' },
    angle: 13,
  }
  featured.changes.rightArm = { angle: 17, bend: 12 }
  featured.changes.eyes = { values: { Взгляд: 'Вниз влево' } }
  featured.changes.watch = { hidden: true }
  const locked = actions[1]
  locked.locked = true
  const existing = actions[3]
  replaceActor(existing, 'vlad')
  const opening = frames(original).find((f) =>
    f.layers.some((l) => l.id === 'line' && l.kind === 'text'),
  )!
  const line = opening.layers.find((l) => l.id === 'line')!
  if (line.kind === 'text') line.text = 'Мой текст'
  const extra = castActor('9:16', 'emil')
  extra.name = 'Другой персонаж'
  opening.layers.push(extra)
  const newKey = {
    ...castActor('9:16', 'emil', setFace(neutral('emil', 7), 'emo', 7)),
    id: 'emil',
    x: 234,
    y: 567,
  }
  original.scenes[4].frames.push(frame(undefined, [newKey]))
  const saved = await readProject(projectFile(original))
  assert.deepEqual(saved, plain(original))
  assert.equal(first(saved, 'press', 0).rig, undefined)
  const role = restRole(saved)!
  load(saved)
  change((d) => {
    replaceRole(d, role, 'timur')
  })
  const d = read().doc
  assert.equal(frames(d).length, 565)
  const primary = cast(d)
  assert.deepEqual(primary[1], locked)
  assert.deepEqual(primary[3], plain(existing))
  const shot = frames(d).find((f) => f.id === opening.id)!
  assert.deepEqual(
    shot.layers.find((l) => l.id === extra.id),
    plain(extra),
  )
  assert.deepEqual(
    shot.layers.find((l) => l.id === 'line'),
    line,
  )
  const lead = first(d, 'rest', 59)
  assert.equal(lead.name, 'Ведущий')
  assert.equal(lead.x, featured.x)
  assert.equal(lead.rig?.q.look, 16)
  assert.deepEqual(lead.changes, featured.changes)
  const custom = actorIn(d.scenes[4].frames.at(-1)!)!
  assert.equal(custom.character, 'timur')
  assert.equal(custom.rig?.q.emo, 7)
  assert.deepEqual([custom.x, custom.y], [234, 567])
  assert.deepEqual(await readProject(projectFile(d)), plain(d))
  undo()
  assert.strictEqual(read().doc, saved)
  undo(true)
  assert.strictEqual(read().doc, d)
})

test('Explicit rig edits win over templates when the target needs different geometry', () => {
  const a = first(restDay(), 'rest', 55)
  const target = actor('9:16', 'rest', 55)
  replaceActor(target, 'ivan')
  a.rig = setHand('emil', a.rig!, 'ra', { p: 'Ладонь', b: [0, 20, 40, 60, 80], v: 1 })
  a.rig = setFace(a.rig, 'roll', 19)
  a.rig = setFace(a.rig, 'mouth', 4)
  a.rig.u.ra.swing += 18
  a.rig.u.ra.pin = false
  a.rig.u.ra.aim = null
  const old = structuredClone(a)
  replaceActor(a, 'ivan')
  assert.equal(a.rig.u.ra.swing, old.rig!.u.ra.swing)
  assert.deepEqual(a.rig.u.fingers?.ra?.b, old.rig!.u.fingers?.ra?.b)
  assert.equal(a.rig.q.roll, old.rig?.q.roll)
  assert.equal(a.rig.q.mouth, 4)
  assert.deepEqual(a.rig.u.ll, target.rig?.u.ll)
  assert.ok(resolve('ivan', a.rig).layers.length > 0)
})

test('Every exercise phase imports with valid joints and push-ups can be inserted or left behind', () => {
  assert.ok(jointMotions.includes('Отжимание'))
  const doc = project()
  for (const { id } of characters) {
    const a = castActor('9:16', id)
    const press = motionSequence(a, 'Отжимание')
    assert.deepEqual(
      press.map((p) => p.index),
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1],
    )
    assert.ok(press.every((p) => p.character === id && p.set === 'press' && p.rig && !p.shadow))
    const changed = motionSequence(press[3], 'Бег')
    assert.ok(
      changed.every(
        (p) => p.set === 'poses' && p.motion?.kind === 'run' && p.rig?.opt.pushupDepth === undefined,
      ),
    )
    const poses: Actor[] = []
    for (const [set, length] of [
      ['press', 9],
      ['rest', 90],
      ['sport', 9],
      ['curls', 13],
      ['curlProfile', 3],
    ] as const) {
      for (let i = 0; i < length; i++) {
        const item = actor('9:16', set, i)
        replaceActor(item, id)
        assert.equal(item.set, set)
        assert.equal(item.index, i)
        assert.ok(item.rig)
        poses.push(item)
      }
    }
    doc.scenes[0].frames = poses.map((l) => frame(undefined, [l]))
    validate(doc)
  }
  const custom = { ...castActor('9:16', 'emil', pushup('emil', 0.396)), set: 'press' as const, index: 3 }
  replaceActor(custom, 'andrey')
  assert.deepEqual(custom.rig!.u, pushup('andrey', 0.396).u)
  const f = doc.scenes[0].frames[0]
  f.layers = [{ ...custom, index: 9 }]
  assert.throws(() => validate(doc))
  f.layers = [custom]
  custom.rig!.opt.pushupDepth = 5
  assert.throws(() => validate(doc))
  const scene = actor('9:16', 'press', 8)
  scene.changes.mat = { hidden: true }
  enableJoints(scene)
  assert.equal(scene.rig?.opt.pushupDepth, 1)
  assert.equal(scene.changes.mat?.hidden, true)
})
