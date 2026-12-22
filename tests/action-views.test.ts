import assert from 'node:assert/strict'
import test from 'node:test'
import { castActor, project } from '../src/core/model'
import { motionSequence } from '../src/core/animation'
import { validate } from '../src/core/validation'
import {
  characters,
  directions,
  drinkAnchors,
  hand,
  kinematics,
  neutral,
  props,
  resolve,
  setHand,
} from '../src/rig'
import type { CharacterId, RigPoint, RigPose } from '../src/rig'
import { buildScene } from '../src/rig/storyboard'
import type { Beat, StoryPlan } from '../src/rig/storyboard'
import { fitHeldProp, gripHint, holdAction, sampleAction } from '../src/rig/choreo/actionView'

const options = { fps: 12, format: '16:9' as const }
const views = directions.map((_, v) => v)
const dist = (a: RigPoint, b: RigPoint) => Math.hypot(a[0] - b[0], a[1] - b[1])
const plan = (id: CharacterId, beats: Beat[]): StoryPlan => ({
  title: 'Ракурсы',
  location: 'park-walk',
  provider: 'local',
  cast: [id],
  beats,
})

test('cycle dialog selects the view of a single arm exercise and keeps dedicated training presets', () => {
  for (const { id } of characters) {
    const hero = castActor('16:9', id, neutral(id, 1))
    const clip = motionSequence(hero, 'Подъём гантели', 'Профиль вправо')
    assert.equal(clip.length, 20)
    for (const a of clip) {
      assert.equal(a.rig!.view, 6)
      assert.equal(a.rig!.u.fingers?.ra?.prop, 2)
      assert.equal(a.rig!.u.fingers?.ra?.v, 3)
    }
    for (const [name, count, view] of [
      ['Бицепс', 24, 0],
      ['Бицепс в профиль', 4, 2],
    ] as const) {
      const preset = motionSequence(hero, name)
      assert.equal(preset.length, count)
      for (const entry of preset) {
        assert.equal(entry.character, id)
        assert.equal(entry.rig!.view, view)
        assert.equal(entry.rig!.u.fingers?.[view === 2 ? 'la' : 'ra']?.prop, 2)
      }
    }
  }
})

test('manual auto grip respects handedness, custom fingers, held contacts and view', () => {
  for (const { id } of characters)
    for (const view of views)
      for (const k of ['ra', 'la'] as const) {
        const pose = setHand(id, neutral(id, view), k, { prop: 4, b: [20, 40, 60, 55, 72] })
        const result = fitHeldProp(id, pose, k)
        assert.equal(result.view, view)
        assert.equal(hand(id, result, k).prop, 4)
        assert.deepEqual(hand(id, result, k).b, hand(id, pose, k).b)
        assert.notDeepEqual(result.u[k], pose.u[k])
        assert.deepEqual(result.u[k === 'la' ? 'ra' : 'la'], pose.u[k === 'la' ? 'ra' : 'la'])
        pose.u[k].pin = true
        assert.equal(fitHeldProp(id, pose, k), pose)
      }
  assert.ok(gripHint(neutral('emil', 2), 'ra', 8).includes('левую'))
  assert.equal(gripHint(neutral('emil', 2), 'la', 8), '')
})

test('turns keep eight editable actions in the requested view across the cast', () => {
  const actions = ['wave', 'like', 'point', 'curl', 'drink', 'phone', 'hold', 'jump'] as const
  for (const { id } of characters)
    for (const view of views) {
      const beats = actions.map((action, i) => ({
        actor: id,
        action,
        seconds: 0.42,
        view: i === 0 ? view : undefined,
        prop: action === 'hold' ? 3 : undefined,
      }))
      const poses = actions.map(() => [] as RigPose[])
      const notes: string[] = []
      const scene = buildScene(plan(id, beats), {
        ...options,
        notes,
        inspect: ({ beat, world }) => {
          const pose = world[0].rig!
          assert.equal(pose.view, view, id + ' ' + actions[beat] + ' ' + view)
          assert.equal(pose.u.view, view)
          poses[beat].push(pose)
        },
      })
      assert.deepEqual(notes, [])
      for (const [index, list] of poses.entries()) {
        const action = actions[index]
        const middle = list[Math.floor(list.length / 2)]
        const arms = ['ra', 'la'] as const
        const tag = id + ' ' + view + ' ' + action
        const a = kinematics(id, list[0]),
          b = kinematics(id, middle)
        if (action !== 'hold')
          assert.ok(
            arms.some((k) => dist(a.limbs[k].w, b.limbs[k].w) > 20),
            tag,
          )
        if (action === 'jump') {
          assert.ok(b.body.hip[1] < a.body.hip[1] - 90, tag)
          continue
        }
        const d = resolve(id, middle)
        const prop = ({ drink: 4, curl: 2, phone: 10, hold: 3 } as Record<string, number>)[action]
        const gesture = ({ like: 'Лайк', point: '1', wave: '5' } as Record<string, string>)[action]
        const arm = arms.find((k) => (prop ? d.hands[k]?.q.prop === prop : d.hands[k]?.q.p === gesture))
        assert.ok(arm, tag)
        const h = d.hands[arm]!
        assert.equal(h.q.side, arm === 'ra' ? 'Правая' : 'Левая', tag)
        assert.ok(dist(h.wrist, b.limbs[arm].w) < 0.01, tag)
        if (prop && view !== 0) assert.equal(arm, view < 4 ? 'la' : 'ra', tag)
        if (action === 'like')
          assert.ok(h.fingers[4].points.at(-1)![1] < h.fingers[0].points.at(-1)![1], tag)
        if (action === 'point' && view !== 0 && view !== 4)
          assert.ok((h.socket[0] - h.wrist[0]) * (view < 4 ? -1 : 1) > 0, tag)
        if (action === 'curl' && view !== 0) assert.ok(dist(a.limbs[arm].e, b.limbs[arm].e) < 0.01, tag)
      }
      const doc = validate({
        ...project('Проверка', options.format, options.fps, false),
        scenes: [scene],
      })
      assert.equal(doc.scenes[0].frames.length, scene.frames.length)
    }
})

test('a keyed turn keeps a prop or gesture on the same anatomical arm', () => {
  for (const action of ['drink', 'phone', 'curl', 'hold', 'wave', 'like', 'point', 'jump'] as const) {
    const poses: RigPose[] = []
    buildScene(
      plan('emil', [
        {
          actor: 'emil',
          action,
          seconds: 1,
          view: 2,
          prop: action === 'hold' ? 4 : undefined,
          keys: [
            { at: 0, view: 2 },
            { at: 0.6, view: 6 },
            { at: 1, view: 6 },
          ],
        },
      ]),
      {
        ...options,
        inspect: ({ world }) => poses.push(world[0].rig!),
      },
    )
    assert.equal(poses[0].view, 2)
    assert.equal(poses.at(-1)!.view, 6)
    const n = ({ drink: 4, curl: 2, phone: 10, hold: 4 } as Record<string, number>)[action]
    if (n)
      for (const p of poses) {
        assert.equal(hand('emil', p, 'la').prop, n, action)
        assert.equal(hand('emil', p, 'ra').prop, 0, action)
        if (action === 'hold') {
          const { wrist, socket } = resolve('emil', p).hands.la!
          const theta = Math.atan2(socket[1] - wrist[1], socket[0] - wrist[0]) - Math.PI / 2
          const { offset } = drinkAnchors('emil', p, 'la')
          assert.ok(Math.sin(theta) * offset[0] + Math.cos(theta) * offset[1] < -45, 'bottle flipped')
          assert.equal(p.q.turn, neutral('emil', p.view).q.turn)
        }
      }
    const shape = ({ like: 'Лайк', point: '1', wave: '5' } as Record<string, string>)[action]
    if (shape) for (const p of poses.slice(4, 8)) assert.equal(hand('emil', p, 'la').p, shape, action)
  }
})

test('gestures and props leave the seated lower body on its own seat', () => {
  const actions = ['sit', 'wave', 'like', 'point', 'drink', 'phone', 'curl', 'hold', 'stand'] as const
  for (const { id } of characters) {
    let seated: RigPose | undefined, seat: string | undefined
    const scene = plan(
      id,
      actions.map((action) => ({
        actor: id,
        action,
        seconds: 0.51,
        prop: action === 'hold' ? 3 : undefined,
      })),
    )
    scene.location = 'park-bench'
    buildScene(scene, {
      ...options,
      inspect: ({ beat, world: [actor], t }) => {
        if (beat === 0 && t === 1) {
          seated = actor.rig
          seat = actor.dock?.id
          assert.ok(seat)
        } else if (beat === actions.length - 1) {
          if (t === 1) assert.equal(actor.dock, undefined)
        } else if (beat > 0) {
          assert.equal(actor.dock?.id, seat)
          assert.equal(actor.rig!.view, seated!.view)
          assert.deepEqual(actor.rig!.u.ll, seated!.u.ll)
          assert.deepEqual(actor.rig!.u.rl, seated!.u.rl)
        }
      },
    })
  }
})

test('bottle lip coincides with the visible mouth, including mirrored grips', () => {
  for (const { id } of characters)
    for (const view of views)
      for (const t of [0.4, 0.5, 0.61]) {
        const p = sampleAction(id, neutral(id, view), 'drink', t)
        const k = view < 4 ? 'la' : 'ra'
        const { mouth, offset } = drinkAnchors(id, p, k)
        if (view === 4) {
          assert.equal(mouth, null)
          assert.equal(p.u[k].layer, 'far')
          continue
        }
        assert.ok(mouth)
        const { wrist, socket } = resolve(id, p).hands[k]!
        const a = Math.atan2(socket[1] - wrist[1], socket[0] - wrist[0]) - Math.PI / 2
        const lip: RigPoint = [
          wrist[0] + Math.cos(a) * offset[0] - Math.sin(a) * offset[1],
          wrist[1] + Math.sin(a) * offset[0] + Math.cos(a) * offset[1],
        ]
        assert.ok(dist(mouth, lip) < (view === 0 ? 2 : 0.01), id + ' ' + view + ' ' + t)
        if (view !== 0) assert.ok((p.u[k].lenA ?? 1) < 1.07)
      }
})

test('feet stay planted during takeoff preparation and landing', () => {
  for (const { id } of characters)
    for (const view of views) {
      const p = neutral(id, view),
        base = resolve(id, p)
      for (const t of [0.115, 0.885]) {
        const d = resolve(id, sampleAction(id, p, 'jump', t))
        for (const k of ['ll', 'rl'] as const) {
          assert.ok(
            dist(base.solution.limbs[k].w, d.solution.limbs[k].w) < 0.01,
            id + ' ' + view + ' ' + k,
          )
          assert.ok(Math.abs(base.feet[k]!.low - d.feet[k]!.low) < 0.01)
        }
      }
    }
})

test('all single hand props keep their id and orientation instead of falling back to front', () => {
  const notes: string[] = []
  for (const view of views)
    for (let prop = 1; prop < props.length; prop++) {
      const pose = holdAction('emil', neutral('emil', view), prop, false, notes)
      assert.equal(pose.view, view)
      assert.equal(hand('emil', pose, view < 4 ? 'la' : 'ra').prop, prop)
    }
  assert.deepEqual(notes, [])
})

test('bar and rail explicitly switch once to front and maintain both grips across conflicting keys', () => {
  for (const { id } of characters)
    for (const action of ['lift', 'pullup'] as const) {
      const notes: string[] = [],
        poses: RigPose[] = []
      const beat: Beat = {
        actor: id,
        action,
        seconds: 1.5,
        view: 2,
        keys: [
          { at: 0, view: 2 },
          {
            at: 0.6,
            view: 6,
            body: { spine: { hip: 3 }, la: { upper: 70, lower: 60 } },
            hands: { left: { prop: 4 } },
          },
          { at: 1, view: 6 },
        ],
      }
      buildScene(plan(id, [beat]), {
        ...options,
        notes,
        inspect: ({ world }) => poses.push(world[0].rig!),
      })
      assert.equal(notes.filter((s) => s.includes('анфас')).length, 1)
      let prev: ReturnType<typeof kinematics> | undefined
      const lifts: number[] = []
      for (const pose of poses) {
        assert.equal(pose.view, 0)
        const d = resolve(id, pose)
        assert.equal(d.pair?.kind, action === 'lift' ? 'bar' : 'rail')
        assert.ok(d.pair!.errors.every((error) => error < 0.01))
        lifts.push(pose.u.pair!.level)
        if (prev)
          for (const k of ['ra', 'la'] as const) {
            assert.ok(dist(prev.limbs[k].e, d.solution.limbs[k].e) < 25, id + ' ' + action)
            assert.ok(dist(prev.limbs[k].w, d.solution.limbs[k].w) < (action === 'lift' ? 25 : 0.01))
          }
        prev = d.solution
      }
      assert.ok(Math.max(...lifts) - Math.min(...lifts) > 90)
    }
})
