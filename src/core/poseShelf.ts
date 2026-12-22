import { action, cycle, neutral, presets, setFace, setGesture } from '../rig'
import type { CharacterId, RigPose } from '../rig'
import type { Actor } from './model'
import { assignPose, poseOf, preserveFace } from './puppets'

export type ShelfPose = {
  id: string
  name: string
  pose: RigPose
  motion?: Actor['motion']
  group: 'pose' | 'turn'
}

const library = new Map<CharacterId, ShelfPose[]>()

// These variations use ordinary joints and gesture controls. The author can
// continue editing them just like the neutral or imported component poses.
function emilGestures(): ShelfPose[] {
  type Arm = [string, number, number, number, number]
  function pose(name: string, view: number, mood: number, left?: Arm, right?: Arm, turn = 0): ShelfPose {
    let next = setFace(setFace(neutral('emil', view), 'emo', mood), 'turn', turn)
    for (const key of ['la', 'ra'] as const) {
      const arm = key === 'la' ? left : right
      if (!arm) continue
      const [gesture, swing, fold, roll, v] = arm
      next = setGesture('emil', next, key, gesture)
      const hand = next.u.fingers?.[key]
      if (hand) hand.v = v
      Object.assign(next.u[key], { swing, fold, roll })
    }
    if (turn === 0) next = setFace(next, 'gazeX', 0)
    next.label = name
    return { id: 'gesture-' + name, name, pose: next, group: 'pose' }
  }
  return [
    pose('Приветствует', 1, 5, ['5', -49, -106, -17, 5]),
    pose('Показывает', 0, 0, undefined, ['1', 60, 28, 2, 7], 2),
    pose('Победа', 0, 11, ['Кулак', -129, -41, -13, 1], ['Кулак', 129, 41, 13, 1]),
    pose('Объясняет', 0, 2, ['Предлагает', -20, -82, 4, 6], ['Предлагает', 20, 82, -4, 6]),
    pose('Лайк', 1, 5, ['Лайк', -14, -120, 48, 5]),
    pose('На поясе', 0, 0, ['На поясе', -35, 65, 21, 2], ['На поясе', 35, -65, -21, 2]),
    pose('Окей', 1, 10, ['Окей', -42, -121, -14, 5]),
    pose('Считает', 0, 2, undefined, ['3', 52, 101, 12, 5]),
  ]
}

export function shelf(id: CharacterId): ShelfPose[] {
  const cached = library.get(id)
  if (cached) return cached
  const list: ShelfPose[] = []
  const add = (key: string, name: string, pose: RigPose, motion?: Actor['motion']) => {
    list.push({ id: key, name, pose: { ...pose, label: name }, motion, group: 'pose' })
  }
  add('still', 'Стоит', neutral(id, 1))
  add('walk', 'Идёт', cycle(id, 'walk', 1)[0], { kind: 'walk', phase: 0 })
  add('run', 'Бежит', cycle(id, 'run', 1)[3], { kind: 'run', phase: 3 })
  add('seat', 'Сидит', action(id, neutral(id, 1), 'sit'))
  if (id === 'emil') list.push(...emilGestures())
  for (const p of presets(id)) {
    if (/^angle-\d+$/.test(p.id) || /^(run|walk)\d+$/.test(p.id)) continue
    if (!list.some((item) => item.name === p.name)) add('preset-' + p.id, p.name, p.pose)
  }
  for (const [kind, name] of [
    ['wave', 'Приветствует'],
    ['point', 'Показывает'],
    ['like', 'Лайк'],
    ['drink', 'Пьёт воду'],
    ['phone', 'С телефоном'],
    ['curl', 'С гантелью'],
  ] as const) {
    if (!list.some((item) => item.name === name))
      add('gesture-' + kind, name, action(id, neutral(id, 0), kind, 0.5))
  }
  for (let view = 0; view < 8; view++) {
    const pose = neutral(id, view)
    list.push({ id: 'angle-' + view, name: pose.label ?? '', pose, group: 'turn' })
  }
  library.set(id, list)
  return list
}

export function selectPose(actor: Actor, item: ShelfPose) {
  const previous = poseOf(actor)
  const pose = previous && item.motion ? preserveFace(previous, item.pose) : item.pose
  assignPose(actor, pose, item.motion)
}

export function poseMatches(actor: Actor | undefined, item: ShelfPose) {
  if (!actor?.rig || actor.rig.u.pair) return false
  if (item.group === 'turn') return actor.rig.view === item.pose.view
  if (item.motion) return actor.motion?.kind === item.motion.kind
  if (actor.motion) return false
  if (item.id === 'seat') return actor.rig.label?.startsWith('Сидит') ?? false
  if (item.id === 'still' && (actor.rig.u.fingers?.ra?.prop || actor.rig.u.fingers?.la?.prop))
    return false
  return (
    actor.rig.label === item.name ||
    (item.id === 'still' &&
      shelf(actor.character).some((t) => t.group === 'turn' && t.name === actor.rig?.label))
  )
}
