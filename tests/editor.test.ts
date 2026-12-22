import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { test } from 'node:test'
import { setLibrary } from '../src/art/vector'
import { groundShadows } from '../src/art/shadow'
import { buildFrames, interpolate, matchesForTween, motionSequence } from '../src/core/animation'
import {
  actor,
  castActor,
  classicExample,
  example,
  frame,
  project,
  reformat,
  tickCount,
} from '../src/core/model'
import type { Actor, Frame } from '../src/core/model'
import { readMotionScene } from '../src/core/motionFile'
import { projectFile, readProject } from '../src/core/persistence'
import { poseOf, turnBody, changePhase, enableJoints, replaceActor } from '../src/core/puppets'
import { poseMatches, shelf, selectPose } from '../src/core/poseShelf'
import { restDay } from '../src/core/restDay'
import { faceValues, speechFrames } from '../src/core/speech'
import {
  addPoseKey,
  change,
  editActor,
  editLayer,
  go,
  load,
  read,
  selectedActor,
  undo,
} from '../src/core/store'
import { validate } from '../src/core/validation'
import {
  action,
  characters,
  cycle,
  props,
  gestures,
  shoes,
  directions,
  foot,
  grip,
  gripPin,
  hand,
  moveJoint,
  neutral,
  pair,
  resolve,
  setFace,
  setFoot,
  setGesture,
  setHand,
} from '../src/rig'
import type { RigPose } from '../src/rig'
import { cameraBox, snap } from '../src/rig/places'

setLibrary(
  JSON.parse(
    gunzipSync(readFileSync(new URL('../public/actors/emil.v1.bin', import.meta.url))).toString(),
  ),
)
const first = (f: Frame) => f.layers.find((l): l is Actor => l.kind === 'actor')!

test('new projects and examples retain editable poses across a compressed .slon round trip', async () => {
  for (const doc of [project(), example()]) {
    const lead = first(doc.scenes[0].frames[0])
    assert.ok(lead.rig)
    lead.rig = setGesture('emil', lead.rig, 'la', '5')
    const file = projectFile(doc)
    assert.deepEqual(await readProject(file), JSON.parse(JSON.stringify(doc)))
  }
})

test('old component projects remain unchanged until an explicit conversion', async () => {
  const before = classicExample()
  const day = restDay()
  assert.deepEqual(await readProject(projectFile(day)), JSON.parse(JSON.stringify(day)))
  const saved = await readProject(projectFile(before))
  assert.deepEqual(saved, before)
  const a = first(saved.scenes[0].frames[0])
  assert.equal(a.rig, undefined)
  assert.equal(a.set, 'walk')
  const phase = a.index % 8
  enableJoints(a)
  assert.ok(a.rig)
  assert.deepEqual(a.motion, { kind: 'run', phase })
  assert.equal(first(saved.scenes[0].frames[1]).rig, undefined)
})

test('all enabled actors, directions, gesture presets and cycle phases validate', () => {
  for (const { id } of characters) {
    const doc = project(),
      poses = shelf(id).map((v) => v.pose)
    assert.equal(new Set(shelf(id).map((p) => p.id)).size, shelf(id).length)
    directions.forEach((_, view) => {
      for (const action of ['walk', 'run'] as const) {
        const steps = cycle(id, action, view)
        assert.equal(steps.length, 8)
        poses.push(...steps)
      }
    })
    doc.scenes[0].frames = poses.map((pose) => frame(undefined, [castActor(doc.format, id, pose)]))
    assert.doesNotThrow(() => validate(JSON.parse(JSON.stringify(doc))), id)
    assert.ok(
      shelf(id).every((p) => resolve(id, p.pose).layers.some((l) => l.paths.length > 0)),
      id,
    )
  }
})

test('the editor rejects missing bones, corrupt numbers, invalid indices and unsafe extension data', () => {
  const bad: ((pose: RigPose) => void)[] = [
    (p) => {
      p.u.la.fold = NaN
    },
    (p) => {
      p.u.rl.aim = [Infinity, 42]
    },
    (p) => {
      p.q.turn = 12
    },
    (p) => {
      p.q.emo = -1
    },
    (p) => {
      p.q.mouth = 200
    },
    (p) => {
      p.view = 8
    },
    (p) => {
      Reflect.deleteProperty(p.u, 'chest')
    },
    (p) => {
      Reflect.deleteProperty(p.u, 'll')
    },
    (p) => {
      p.opt.bad = JSON.parse('{"__proto__":{"bad":true}}')
    },
    (p) => {
      p.u.la.pin = true
      p.u.la.aim = null
    },
    (p) => {
      Reflect.set(p.u, 'gripOffsets', { la: ['broken'] })
    },
    (p) => {
      Reflect.set(p.u.ll, 'foBase', [[0, 0]])
    },
    (p) => {
      Reflect.set(p.u, 'feet', { ll: { model: 'missing' } })
    },
    (p) => {
      p.u.ll.anchor = 4
    },
    (p) => {
      p.u.view = 7
    },
    (p) => {
      p.u.fingers = { ra: { v: 19, side: 'Правая', prop: 0 } }
    },
    (p) => {
      p.u.fingers = { ra: { v: 2, side: 'Правая', prop: 0, j: [[0, 1, 2]] } }
    },
    (p) => {
      p.opt.nested = new Array(20).fill(0).reduce((o) => ({ inside: o }), {})
    },
  ]
  for (const corrupt of bad) {
    const doc = project()
    corrupt(first(doc.scenes[0].frames[0]).rig!)
    assert.throws(() => validate(doc), /прочитать проект/)
  }
  const doc = project()
  Reflect.set(first(doc.scenes[0].frames[0]), 'character', 'not-a-cast-member')
  assert.throws(() => validate(doc))
})

test('a joint key has independent position, undo and redo with no drift in the original frame', () => {
  const doc = project()
  load(doc)
  addPoseKey()
  const current = selectedActor(read())!
  assert.equal(read().i, 1)
  editActor((a) => {
    a.rig = moveJoint(a.character, poseOf(a)!, 'la', [590, 350])
  })
  const after = selectedActor(read())!
  assert.equal(after.id, current.id)
  assert.equal(after.rig!.u.la.pin, true)
  assert.equal(first(read().doc.scenes[0].frames[0]).rig!.u.la.pin, false)
  undo()
  assert.deepEqual(selectedActor(read())!.rig, current.rig)
  undo(true)
  assert.deepEqual(selectedActor(read())!.rig, after.rig)
  go(0)
  assert.deepEqual(selectedActor(read())!.rig, current.rig)
})

test('a selected range changes only its own unlocked keys, preserving individual phases', () => {
  load(example())
  change((doc) => {
    first(doc.scenes[0].frames[1]).locked = true
  })
  go(2, true)
  editActor((a) => {
    a.rig = setFace(poseOf(a)!, 'mouth', 4)
  })
  const actors = read().doc.scenes[0].frames.slice(0, 4).map(first)
  assert.deepEqual(
    actors.map((a) => a.motion!.phase),
    [3, 4, 5, 6],
  )
  assert.deepEqual(
    actors.map((a) => a.rig!.q.mouth),
    [4, 0, 4, 0],
  )
})

test('steps and turns retain a deliberate facial choice and follow the requested duration', () => {
  const doc = project(),
    source = doc.scenes[0].frames[0],
    a = first(source)
  a.rig = setFace(setFace(a.rig!, 'turn', 11), 'emo', 7)
  const list = buildFrames(source, a, {
    name: 'Ходьба',
    view: directions[2],
    cycles: 2,
    ticks: 3,
    dx: -300,
    dy: 80,
    method: 'after',
  })
  assert.equal(list.length, 16)
  assert.ok(list.every((f) => f.ticks === 3 && first(f).rig!.q.turn === 11 && first(f).rig!.q.emo === 7))
  assert.equal(first(list.at(-1)!).x, a.x - 300)
  assert.ok(Math.abs(first(list.at(-1)!).y - (a.y + 80)) < 0.0005)
  changePhase(a, 'walk', 5)
  turnBody(a, 6)
  assert.equal(a.rig!.view, 6)
  assert.equal(a.motion!.phase, 5)
  assert.equal(a.rig!.q.turn, 11)
  assert.equal(a.rig!.q.emo, 7)
  assert.deepEqual(
    motionSequence(a, 'Моргание')
      .map((l) => l.rig!.q.blinkL)
      .slice(2, 3),
    [100],
  )
})

test('tweening interpolates actual joints and can keep a pose held', () => {
  const a = castActor('16:9'),
    pose = neutral('emil', 1)
  pose.u.ra.swing = 80
  const b = { ...a, x: a.x - 200, rig: pose }
  const from = frame(undefined, [a]),
    to = frame(undefined, [b])
  const half = first(interpolate(from, to, 1, 'linear')[0])
  assert.equal(half.x, a.x - 100)
  assert.ok(half.rig!.u.ra.swing > 0 && half.rig!.u.ra.swing < 80)
  const held = first(
    interpolate(from, to, 1, 'linear', { variants: false, pairActor: true, fade: false })[0],
  )
  assert.deepEqual(held.rig, a.rig)
  const legacy = actor('16:9')
  assert.equal(matchesForTween(from, frame(undefined, [legacy])).size, 1)
  if (characters.length > 1) {
    const next = castActor('16:9', characters[1].id)
    assert.equal(matchesForTween(from, frame(undefined, [next])).size, 0)
  }
})

test('a line over an existing run changes mouths and optional captions, preserving held duration', () => {
  const doc = example(),
    scene = doc.scenes[0],
    a = first(scene.frames[0])
  scene.frames[0].ticks = 4
  const duration = tickCount(scene)
  const { frames } = speechFrames(doc, scene, 0, 15, a.id, {
    ...faceValues(a),
    text: 'Привет!',
    method: 'range',
    action: 'stay',
    view: directions[1],
    rate: 1,
    blink: true,
    captions: true,
  })
  assert.equal(frames.length, duration)
  assert.equal(new Set(frames.map((f) => f.id)).size, frames.length)
  assert.deepEqual(first(frames[0]).motion, a.motion)
  assert.ok(new Set(frames.map((f) => first(f).rig!.q.mouth)).size >= 3)
  assert.ok(frames.every((f) => f.layers.some((l) => l.kind === 'text' && l.text === 'Привет!')))
  assert.doesNotThrow(() => validate({ ...doc, scenes: [{ ...scene, frames }] }))
})

test('replacing a character preserves its layer identity, custom name, position and facial key', () => {
  const a = castActor('16:9')
  a.name = 'Главный герой'
  const { id, x, y } = a
  a.rig = setFace(a.rig!, 'emo', 9)
  for (const target of characters) {
    replaceActor(a, target.id)
    assert.deepEqual(
      [a.id, a.x, a.y, a.name, a.character, a.rig?.q.emo],
      [id, x, y, 'Главный герой', target.id, 9],
    )
  }
})

test('tweening edited fingers into a neutral hand remains renderable on either side', () => {
  for (const hand of ['ra', 'la'] as const) {
    const a = castActor('16:9'),
      pose = setGesture('emil', a.rig!, hand, 'Лайк')
    const from = frame(undefined, [{ ...a, rig: pose }]),
      to = frame(undefined, [{ ...a, rig: neutral('emil', 4) }])
    const poses = interpolate(from, to, 3, 'smooth').map((f) => first(f).rig!)
    poses.forEach((p) => assert.ok(resolve('emil', p).layers.length > 0))
  }
})

test('frame-level dock metadata round-trips and direct transforms release it', async () => {
  const doc = project(),
    f = doc.scenes[0].frames[0],
    a = first(f)
  f.bg.anchors = [{ id: 'floor', label: 'Подиум', type: 'stand', x: 0.4, y: 0.85, height: 0.7, view: 1 }]
  a.dock = { id: 'floor', source: f.bg.source }
  const saved = await readProject(projectFile(doc))
  assert.deepEqual(saved, doc)
  load(saved)
  editLayer((l) => {
    l.x += 16
  })
  assert.equal(selectedActor(read())?.dock, undefined)
  undo()
  assert.deepEqual(selectedActor(read())?.dock, a.dock)
  editLayer((l) => {
    l.scale *= 0.9
  })
  assert.equal(selectedActor(read())?.dock, undefined)
  const invalid = structuredClone(doc)
  invalid.scenes[0].frames[0].bg.anchors![0].x = 5
  assert.throws(() => validate(invalid))
})

test('custom finger keys, grip contact and two-handed exercises survive import', async () => {
  const id = 'emil',
    doc = project(),
    start = neutral(id, 0)
  const held = gripPin(id, grip(id, start, 'la', 4), 'la')
  const next = setHand(id, held, 'la', { j: [[0, 15, 2]] })
  assert.equal(hand(id, next, 'la').j[0][1], 15)
  assert.equal(next.u.la.anchor, 2)
  const poses = [held, next]
  for (const kind of ['rail', 'bar'] as const) {
    const first = pair(id, start, kind, 0, false, 8),
      last = pair(id, first, kind, 100, false, 8)
    const a = resolve(id, first),
      b = resolve(id, last)
    assert.ok(a.pair && b.pair)
    assert.deepEqual(a.pair.camera, b.pair.camera)
    if (kind === 'rail') assert.deepEqual(a.pair.center, b.pair.center)
    assert.ok(b.pair.errors.every((e) => e < 1))
    poses.push(first, last, pair(id, last, null, 0, false))
  }
  doc.scenes[0].frames = poses.map((p) => frame(undefined, [castActor(doc.format, id, p)]))
  assert.deepEqual(await readProject(projectFile(doc)), JSON.parse(JSON.stringify(doc)))
})

test('replacing a shoe and costume persists through phases, turns and new cycles', async () => {
  const id = 'emil',
    doc = project(),
    a = first(doc.scenes[0].frames[0])
  a.rig = { ...setFoot(id, a.rig!, 'both', { model: 'court' }), outfit: 'resort' }
  changePhase(a, 'walk', 2)
  turnBody(a, 7)
  for (const next of [a, ...motionSequence(a, 'Бег', directions[6])]) {
    assert.equal(foot(id, next.rig!, 'rl').model, 'court')
    assert.equal(foot(id, next.rig!, 'll').model, 'court')
    assert.equal(next.rig!.outfit, 'resort')
  }
  const anchor = setFoot(id, a.rig!, 'll', { plant: 2, follow: true })
  a.rig = setFoot(id, anchor, 'll', { rock: 25 })
  assert.equal(foot(id, a.rig, 'll').plant, 3)
  assert.deepEqual(await readProject(projectFile(doc)), JSON.parse(JSON.stringify(doc)))
})

test('contact shadows follow seated feet and stay on the ground during jumps, runs and pull-ups', () => {
  for (const { id } of characters) {
    const n = neutral(id, 1)
    const shading = (p: RigPose) => {
      const body = resolve(id, p),
        shadows = groundShadows(id, p, body)
      const soles = [body.feet.rl!, body.feet.ll!]
      assert.ok(shadows.length > 0)
      assert.ok(shadows.every((s) => Number.isFinite(s.x + s.y + s.rx + s.ry) && s.opacity > 0))
      return {
        main: shadows[0],
        count: shadows.length,
        low: Math.max(...soles.map((s) => s.low)),
        soles,
      }
    }
    const stand = shading(n),
      seat = shading(action(id, n, 'sit')),
      jump = shading(action(id, n, 'jump', 0.5))
    assert.equal(stand.main.y, stand.low)
    assert.equal(seat.main.y, seat.low)
    assert.ok(seat.main.y < stand.main.y - 65)
    const xs = seat.soles.map((s) => s.contacts[1][0])
    assert.ok(seat.main.x >= Math.min(...xs) - 5 && seat.main.x <= Math.max(...xs) + 5)
    assert.equal(jump.main.y, stand.main.y)
    assert.equal(jump.count, 1)
    assert.ok(jump.low < jump.main.y - 32)
    assert.ok(jump.main.opacity < stand.main.opacity)
    const run = cycle(id, 'run', 1).map(shading)
    assert.ok(run[3].main.y > run[3].low + 12)
    assert.ok(run[7].main.y > run[7].low + 12)
    const pull = shading(pair(id, neutral(id, 0), 'rail', 100, false))
    assert.equal(pull.count, 1)
    assert.ok(pull.main.y > pull.low + 100)
  }
})

test('exercise clips preserve the grip, camera and user-selected wardrobe throughout all repetitions', () => {
  for (const { id } of characters) {
    const start = castActor('16:9', id, neutral(id, 0))
    const pose = setFoot(id, start.rig!, 'both', { model: 'court' })
    for (const name of ['Подтягивание', 'Подъём штанги'] as const) {
      const kind = name === 'Подтягивание' ? 'rail' : 'bar'
      const first = pair(id, pose, kind, 30, false, 4)
      const list = motionSequence({ ...start, rig: first }, name)
      assert.equal(list.length, 16)
      const reference = resolve(id, first).pair!
      for (const [index, entry] of list.entries()) {
        const p = entry.rig!,
          body = resolve(id, p)
        assert.equal(p.u.pair?.kind, kind)
        assert.equal(p.u.pair?.gap, 4)
        if (index === 8) assert.equal(p.u.pair?.level, 100)
        assert.equal(foot(id, p, 'rl').model, 'court')
        assert.equal(foot(id, p, 'll').model, 'court')
        assert.deepEqual(body.pair?.camera, reference.camera)
        if (kind === 'rail') assert.deepEqual(body.pair.targets, reference.targets)
        assert.ok(body.pair?.errors.every((e) => e < 1))
      }
    }
  }
})

test('prop ids round-trip for either hand and reject out-of-catalogue values', async () => {
  const id = 'emil',
    doc = project(),
    start = neutral(id, 0)
  const hands = ['la', 'ra'] as const
  assert.deepEqual(props.slice(0, 8), [
    'Без предмета',
    'Гриф',
    'Гантель',
    'Кружка',
    'Бутылка',
    'Телефон',
    'Трубка кальяна',
    'Жетон',
  ])
  doc.scenes[0].frames = hands.flatMap((k) =>
    props.map((_, index) => {
      const pose = index === 0 ? setHand(id, start, k, { prop: index }) : grip(id, start, k, index)
      assert.equal(hand(id, pose, k).prop, index)
      return frame(undefined, [castActor(doc.format, id, pose)])
    }),
  )
  assert.deepEqual(await readProject(projectFile(doc)), JSON.parse(JSON.stringify(doc)))
  const item = first(doc.scenes[0].frames[1]).rig!.u.fingers!.la!
  for (const value of [-1, 0.5, props.length]) {
    item.prop = value
    assert.throws(() => validate(doc))
  }
})

test('background extension and old default margins remain compatible', async () => {
  const doc = example(),
    f = doc.scenes[0].frames[0]
  f.bg.extend = true
  assert.deepEqual(await readProject(projectFile(doc)), JSON.parse(JSON.stringify(doc)))
  Reflect.set(f.bg, 'extend', 2)
  assert.throws(() => validate(doc))
})

test('native gesture options and each shoe model remain valid with explicit contact pins', () => {
  for (const { id } of characters) {
    const n = neutral(id, 0)
    const hands = gestures(id).flatMap((g) => [
      setGesture(id, n, 'ra', g.id),
      setGesture(id, n, 'la', g.id),
    ])
    const feet = shoes(id).map((s) => setFoot(id, n, 'both', { model: s.id, plant: 3, rock: 35 }))
    const doc = project()
    doc.scenes[0].frames = [...hands, ...feet].map((p) =>
      frame(undefined, [castActor(doc.format, id, p)]),
    )
    assert.doesNotThrow(() => validate(JSON.parse(JSON.stringify(doc))), id)
  }
})

test('a seated turn keeps its view and both shoes, and only jumping leaves the seat', () => {
  for (const { id } of characters) {
    const lead = castActor('16:9', id)
    selectPose(
      lead,
      shelf(id).find((item) => item.id === 'seat')!,
    )
    turnBody(lead, 6)
    assert.equal(lead.rig?.view, 6)
    assert.match(lead.rig!.label!, /^Сидит/)
    lead.rig = setFoot(id, lead.rig!, 'both', { model: 'court' })
    for (const name of ['Прыжок', 'Приветствие', 'Лайк', 'Указать рукой'] as const) {
      const list = motionSequence(lead, name)
      assert.ok(list.length >= 12)
      for (const a of list) {
        assert.equal(a.id, lead.id)
        assert.equal(a.rig?.view, 6)
        assert.equal(a.rig?.label?.startsWith('Сидит'), name !== 'Прыжок')
        if (name !== 'Прыжок') assert.deepEqual(a.rig?.u.ll, lead.rig?.u.ll)
        assert.equal(a.rig?.u.feet?.ll?.model, 'court')
        assert.equal(a.rig?.u.feet?.rl?.model, 'court')
      }
      const doc = project()
      doc.scenes[0].frames = list.map((a) => frame(undefined, [a]))
      assert.doesNotThrow(() => validate(JSON.parse(JSON.stringify(doc))), name + ' · ' + id)
    }
  }
})

test('aspect-ratio changes keep the same contact point in background space', () => {
  const doc = project(),
    f = doc.scenes[0].frames[0]
  f.bg.source = 'park-walk'
  const point = {
    id: 'mark',
    type: 'stand' as const,
    label: 'Метка',
    x: 0.4,
    y: 0.77,
    height: 0.46,
    view: 1,
  }
  f.bg.anchors = [point]
  f.layers = [snap(first(f), point, f.bg, doc.format)]
  load(doc)
  change((d) => reformat(d, '9:16'))
  const next = read().doc,
    actor = first(next.scenes[0].frames[0]),
    origin = actor.dock!.origin!
  const [x, y] = cameraBox(f.bg, next.format).canvas(point.x, point.y)
  assert.ok(Math.abs(actor.x + (origin[0] - 427) * actor.scale - x) < 0.01)
  assert.ok(Math.abs(actor.y + (origin[1] - 506) * actor.scale - y) < 0.01)
  assert.equal(doc.format, '16:9')
})

test('profile prop clips align the head to the body and keep watch, grip, outfit and shoes', () => {
  for (const { id } of characters) {
    for (const outfit of ['classic', 'resort'] as const) {
      if (id !== 'emil' && outfit !== (id === 'timur' ? 'resort' : 'classic')) continue
      const lead = castActor('16:9', id)
      lead.rig = setFoot(id, { ...setFace(neutral(id, 2), 'turn', 6), outfit }, 'both', {
        model: 'court',
      })
      for (const [name, side, prop] of [
        ['Глоток воды', 'la', 4],
        ['Смотрит в телефон', 'la', 10],
        ['Подъём гантели', 'la', 2],
      ] as const) {
        const clip = motionSequence(lead, name)
        for (const actor of clip) {
          const pose = actor.rig!
          assert.equal(pose.q.turn, 4)
          assert.equal(pose.view, 2)
          assert.equal(pose.label, name)
          assert.equal(pose.outfit, outfit)
          assert.equal(pose.u.fingers?.[side]?.prop, prop)
          assert.equal(pose.u.feet?.rl?.model, 'court')
          assert.equal(pose.u.feet?.ll?.model, 'court')
        }
        for (const index of [0, clip.length / 4, clip.length / 2, clip.length - 1]) {
          const render = resolve(id, clip[index].rig!)
          assert.deepEqual(render.solution.alerts, [], name + ' · ' + id + ' · ' + index)
          if (id === 'emil') assert.ok(render.layers.some((layer) => /watch/i.test(layer.key)))
        }
        const doc = project()
        doc.scenes[0].frames = clip.map((a) => frame(undefined, [a]))
        assert.doesNotThrow(
          () => validate(JSON.parse(JSON.stringify(doc))),
          name + ' · ' + id + ' · ' + outfit,
        )
      }
    }
  }
})

function motionJSON(character: string, frames: { pose: RigPose; ticks: number }[]) {
  return { type: 'slonyata-motion', version: 1, title: 'Проверка из Figma', fps: 24, character, frames }
}
const payload = (data: unknown) => new Blob([JSON.stringify(data)], { type: 'application/json' })

test('Figma keys become one editable scene, with stable layer ids and exact cumulative timing', async () => {
  for (const { id } of characters) {
    const doc = project('Текущий мультфильм', '9:16', 25)
    const source = doc.scenes[0].frames[0],
      selected = first(source)
    source.bg.source = 'park-walk'
    source.bg.extend = true
    selected.x = 380
    selected.name = 'Имя в проекте'
    const outfit = id === 'timur' || id === 'emil' ? 'resort' : 'classic'
    const neutralPose = setFoot(id, { ...neutral(id, 0), outfit }, 'both', { model: 'court' })
    const keys = Array.from({ length: 8 }, (_, index) => ({
      ticks: index + 2,
      pose: action(id, neutralPose, 'drink', index / 8),
    }))
    const clip = motionJSON(id, keys)
    const next = await readMotionScene(payload(clip), doc, source.bg, selected)
    assert.equal(doc.scenes.length, 1)
    assert.equal(next.name, clip.title)
    assert.equal(next.frames.length, 8)
    assert.equal(new Set(next.frames.map((f) => first(f).id)).size, 1)
    assert.notEqual(first(next.frames[0]).id, selected.id)
    assert.equal(new Set(next.frames.map((f) => f.id)).size, 8)
    assert.equal(
      next.frames.reduce((t, f) => t + f.ticks, 0),
      Math.round((44 * 25) / 24),
    )
    for (const [index, f] of next.frames.entries()) {
      assert.equal(f.layers.length, 1)
      assert.deepEqual(f.bg, source.bg)
      assert.equal(first(f).character, id)
      assert.equal(
        first(f).name,
        id === 'emil' ? selected.name : characters.find((c) => c.id === id)!.name,
      )
      assert.equal(first(f).x, 380)
      assert.equal(
        poseMatches(
          first(f),
          shelf(id).find((p) => p.id === 'still')!,
        ),
        false,
      )
      assert.deepEqual(first(f).rig, JSON.parse(JSON.stringify(keys[index].pose)))
    }
    doc.scenes.push(next)
    assert.deepEqual(await readProject(projectFile(doc)), JSON.parse(JSON.stringify(doc)))
  }
})

test('Figma import rejects invalid clips and keeps every one-tick key at low fps', async () => {
  const doc = project('Короткие фазы', '16:9', 6)
  const source = doc.scenes[0].frames[0]
  const pose = neutral('emil', 0)
  const key = { pose, ticks: 1 }
  const good = motionJSON('emil', [key])
  const read = (raw: unknown) => readMotionScene(payload(raw), doc, source.bg)
  const low = await read({ ...good, frames: Array(64).fill(key) })
  assert.equal(low.frames.length, 64)
  assert.ok(low.frames.every((f) => f.ticks === 1))
  assert.deepEqual(
    (await read({ ...good, frames: [key, key, { pose, ticks: 18 }] })).frames.map((f) => f.ticks),
    [1, 1, 3],
  )
  for (const raw of [
    null,
    {},
    doc,
    { ...good, fps: 25 },
    { ...good, character: 'unknown' },
    { ...good, version: 2 },
    { ...good, title: '  ' },
    { ...good, type: 'other' },
    { ...good, frames: [] },
    { ...good, frames: Array(65).fill(key) },
    { ...good, frames: [key, { pose: null, ticks: 1 }] },
    { ...good, frames: [{ ...key, paths: [] }] },
    { ...good, frames: [{ pose: { ...pose, layers: [] }, ticks: 1 }] },
    { ...good, frames: [{ pose: { ...pose, u: { ...pose.u, la: null } }, ticks: 1 }] },
    { ...good, frames: [{ pose: { ...pose, q: { ...pose.q, turn: 12 } }, ticks: 1 }] },
    { ...good, frames: [{ pose: { ...pose, opt: { ...pose.opt, prototype: {} } }, ticks: 1 }] },
    ...[0, 97, 1.25, '4'].map((ticks) => ({ ...good, frames: [{ pose, ticks }] })),
  ])
    await assert.rejects(read(raw), /ключ|\.motion\.json/i)
  await assert.rejects(readMotionScene(new Blob(['{']), doc, source.bg), /JSON/)
  await assert.rejects(
    readMotionScene(new Blob([new Uint8Array(2 * 1024 * 1024 + 1)]), doc, source.bg),
    /МБ/,
  )
  assert.equal(doc.scenes.length, 1)
  assert.equal(doc.scenes[0].frames.length, 1)
})

test('legacy empty labels recover using the saved anchor type without relaxing any other constraints', async () => {
  const doc = project()
  const bg = doc.scenes[0].frames[0].bg
  bg.source = 'park-walk'
  const defaults = { stand: 'Пол', seat: 'Сиденье', bar: 'Перекладина', grip: 'Опора руки' }
  for (const type of Object.keys(defaults) as (keyof typeof defaults)[]) {
    for (const label of ['', '   ', 'Пользовательская точка']) {
      const point = {
        id: 'a',
        type,
        label,
        x: 0.4,
        y: 0.75,
        view: 3,
        height: 0.84,
        floor: 0.78,
        feet: [0.38, 0.8] as [number, number],
      }
      bg.anchors = [point]
      const restored = await readProject(projectFile(doc))
      assert.deepEqual(restored.scenes[0].frames[0].bg.anchors, [
        { ...point, label: label.trim() ? label : defaults[type] },
      ])
      assert.equal(bg.anchors[0].label, label)
    }
  }
  for (const bad of [
    { label: ' '.repeat(91) },
    { label: null },
    { label: undefined },
    { label: '', type: 'unknown' },
    { label: '', x: 1.02 },
    { label: ' ', height: 0.01 },
    { label: '', view: 8 },
  ]) {
    const raw = structuredClone(doc)
    Object.assign(raw.scenes[0].frames[0].bg.anchors![0], bad)
    assert.throws(() => validate(raw))
  }
})
