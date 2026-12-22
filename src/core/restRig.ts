import { catalog, getSlots, options } from '../art/vector'
import type { Adjustment, Changes, Part, Slots } from '../art/vector'
import {
  action,
  cycle,
  directions,
  kinematics,
  moods,
  mouths,
  neutral,
  poseGestures,
  resolve,
  retarget,
  setFace,
  setFoot,
  setGesture,
  setHand,
  shoePhases,
  turns,
} from '../rig'
import type { CharacterId, Limb, RigPose } from '../rig'
import { exercise } from '../rig/choreo/exercise'
import { facePoint } from '../rig/choreo/body.mjs'
import { compileMotion } from '../rig/choreo/playMotion'
import { pushup, pushupSource } from '../rig/choreo/pushup'
import { clamp, round } from './model'
import type { Actor, Body } from './model'

// A migrated layer keeps its original set and phase. The actual editable pose is
// stored in full, so a saved film needs no timing or title-based reconstruction.
const phaseCounts: Partial<Record<Body, number>> = {
  walk: 128,
  press: 9,
  rest: 90,
  curls: 13,
  sport: 9,
  curlProfile: 3,
}
export const phaseSet = (set: Body) => phaseCounts[set] !== undefined
export function hasPhase({ set, index }: Pick<Actor, 'set' | 'index'>) {
  return Number.isInteger(index) && index >= 0 && index < (phaseCounts[set] ?? 0)
}
export function onMat({ set, index }: Pick<Actor, 'set' | 'index'>) {
  return (
    set === 'press' ||
    (set === 'rest' && index >= 15 && index <= 19) ||
    (set === 'sport' && index >= 3 && index <= 5)
  )
}
const phases = new Map<string, RigPose>()
function original(id: CharacterId, set: Body, index: number): RigPose | undefined {
  const key = id + '/' + set + '/' + index
  if (phases.has(key)) return phases.get(key)
  if (set === 'walk') {
    const view = Math.floor(index / 8) % 8
    cycle(id, index < 64 ? 'run' : 'walk', view).forEach((pose, i) =>
      phases.set(id + '/walk/' + (index - (index % 8) + i), pose),
    )
    return phases.get(key)
  }
  const pose = onMat({ set, index })
    ? pushup(id, set === 'press' ? index / 8 : set === 'rest' ? (index - 15) / 4 : (index - 3) / 2)
    : exercise(id, set, index)
  if (pose) phases.set(key, pose)
  return pose
}

function face(pose: RigPose, slots: Slots, edits: Changes) {
  const key = (name: Part, field: string) =>
    edits[name]?.values?.[field] ?? slots[name]?.values[field] ?? ''
  const turn = turns.indexOf(key('head', 'Поворот'))
  const emotion = moods.indexOf(key('head', 'Эмоция'))
  const mouth = mouths.indexOf(key('mouth', 'Форма'))
  const look = options('eyes0', 'Взгляд').indexOf(key('eyes', 'Взгляд'))
  const brow = options('brows0', 'Изгиб').indexOf(key('brows', 'Изгиб'))
  if (turn >= 0) pose = setFace(pose, 'turn', turn)
  if (emotion >= 0) pose = setFace(pose, 'emo', emotion)
  if (look >= 0) pose = setFace(pose, 'look', look)
  if (brow >= 0) pose = setFace(pose, 'brow', brow)
  if (mouth >= 0 && (edits.mouth?.values?.Форма || mouth !== pose.q.mouth))
    pose = setFace(pose, 'mouth', mouth)
  if (edits.head?.angle) pose = setFace(pose, 'roll', pose.q.roll + edits.head.angle)
  return pose
}

function limbs(id: CharacterId, pose: RigPose, changes: Changes) {
  const apply = (key: Limb, limb?: Adjustment, end?: Adjustment) => {
    if (!limb && !end) return
    if (key === 'ra' || key === 'la') {
      const gesture = end?.values?.Жест
      if (gesture && poseGestures.includes(gesture)) pose = setGesture(id, pose, key, gesture)
      const view = parseInt(end?.values?.Ракурс ?? '', 10)
      if (view > 0 && view <= 18 && !pose.u.fingers?.[key]?.prop)
        pose = setHand(id, pose, key, { v: view })
    } else if (end?.values) {
      const phase = shoePhases.indexOf(end.values.Фаза)
      const dir = options('shoes', 'Ракурс').includes(end.values.Ракурс) ? end.values.Ракурс : undefined
      if (phase >= 0 || dir)
        pose = setFoot(id, pose, key, { ...(phase >= 0 ? { phase } : {}), ...(dir ? { dir } : {}) })
    }
    const before = pose.u[key]
    if (limb?.angle || limb?.bend || end?.angle) {
      const after = {
        ...before,
        swing: before.swing + (limb?.angle ?? 0),
        fold: before.fold + (limb?.bend ?? 0),
        roll: before.roll + (end?.angle ?? 0),
      }
      if (limb?.angle || limb?.bend) {
        after.pin = false
        after.aim = null
      }
      pose = { ...pose, u: { ...pose.u, [key]: after } }
    }
  }
  apply('ra', changes.rightArm, changes.rightHand)
  apply('la', changes.leftArm, changes.leftHand)
  apply('rl', changes.rightLeg, changes.rightFoot)
  apply('ll', changes.leftLeg, changes.leftFoot)
  return pose
}

type Framing = { scale: number; x: number; y: number }
const home: Framing = { scale: 1, x: 0, y: 0 }
const rails = new Map<CharacterId, Framing>()
const seats = new Map<string, Framing>()
// Use the seated reference, never the animated wrist. Otherwise a raised
// hand in a speaking gesture would pull the entire character down.
function atDesk(id: CharacterId, view: number): Framing {
  const key = id + '/' + view
  const known = seats.get(key)
  if (known) return known
  const base = action(id, neutral(id, view), 'sit', 1)
  const right = view === 7
  const pose = compileMotion(id, [{ motion: 'deskRest', side: right ? 'right' : 'left' }])!.sample(
    base,
    0.5,
  )
  const { body, limbs } = kinematics(id, pose)
  const wrist = limbs[right ? 'ra' : 'la'].w[1]
  const crown = facePoint(id, pose, body.head, right ? -1 : 1, 'crown')[1]
  const scale = 420 / (wrist - crown)
  const result = { scale, x: 0, y: (506 - wrist) * scale }
  seats.set(key, result)
  return result
}
function deskSupport(a: Actor, base: RigPose) {
  if (a.set !== 'poses' || a.dock || ![1, 7].includes(base.view) || !base.label?.startsWith('Сидит'))
    return false
  if (base.details?.support === 'desk') return true
  // The first release of the podcast predates the support tag.
  if (a.shadow || !['emil', 'ilya'].includes(a.id)) return false
  const { ra, la } = kinematics(a.character, base).limbs
  return [ra, la].every((arm) => Math.abs(arm.w[1] - arm.e[1]) < 0.01)
}
// Beyond a full figure, ease the camera zoom about the face. The linear part
// stays invertible, including edited layer transforms and transitions into a close-up.
const portraits: Record<CharacterId, [number, number, number]> = {
  emil: [0.9, 138, -425],
  ilya: [0.73, 72, -390],
  ivan: [0.27, 45, -440],
  andrey: [0.59, 97, -549],
  timur: [0.68, 65, -423],
  koresh: [0.68, 65, -423],
  vlad: [0.74, 124, -391],
  askar: [0.64, 65, -433],
  'alpha-andrey': [0.7, 96, -503],
}
function framing(id: CharacterId, layer: Actor, pose: RigPose, size: number, inverse = false): Framing {
  if (layer.set !== 'rest') return home
  const i = layer.index
  // The posts are centred 620 apart. All pair cameras throughout a repetition
  // place the centre of the bar at (380,109) in the original component.
  if (i >= 20 && i <= 24 && pose.u.pair?.kind === 'rail') {
    const cached = rails.get(id)
    if (cached) return cached
    const pair = resolve(id, pose).pair
    if (pair) {
      const scale = 620 / 686 / pair.camera[0][0]
      const y = 109 - 565 - (pair.center[1] * pair.camera[1][1] + pair.camera[1][2] - 506) * scale
      const result = { scale, x: 0, y }
      rails.set(id, result)
      return result
    }
  }
  if (layer.id !== 'emil') return home
  if (i >= 30 && i <= 34 && size > 3) return { scale: 1, x: 27, y: 0 }
  if (i >= 75 && i < 85) return { scale: 1, x: 36 * clamp((size - 1.46) / 0.3, 0, 1), y: 0 }
  const threshold = 1.88
  if (
    size <= threshold ||
    !((i >= 40 && i <= 44) || (i >= 55 && i <= 64) || (i >= 70 && i <= 74) || (i >= 85 && i <= 89))
  )
    return home
  const [zoom, liftX, portraitY] = portraits[id]
  const source = inverse ? threshold + (size - threshold) / zoom : size
  const scale = (threshold + (source - threshold) * zoom) / source
  const x = i >= 85 ? liftX : i >= 70 ? -100 : i >= 55 ? 0 : -16
  const y = i >= 70 && i <= 74 ? portraitY + (id === 'ivan' ? 230 : 160) : portraitY
  return { scale, x: x * (1 - scale), y: y * (1 - scale) }
}
function framePose(actor: Actor, target: CharacterId, pose: RigPose, from?: RigPose) {
  if (actor.dock) return
  const prior = from ? framing(actor.character, actor, from, actor.scale, true) : home
  const originalScale = actor.scale / prior.scale
  const next = framing(target, actor, pose, originalScale)
  applyFraming(actor, prior, next)
}
function applyFraming(actor: Actor, prior: Framing, next: Framing) {
  if (next.scale === prior.scale && next.y === prior.y && next.x === prior.x) return
  const originalScale = actor.scale / prior.scale
  const angle = (actor.angle * Math.PI) / 180
  const dx = (next.x - prior.x) * originalScale * (actor.flip ? -1 : 1)
  const dy = (next.y - prior.y) * originalScale
  actor.x = round(actor.x + dx * Math.cos(angle) - dy * Math.sin(angle), 1000000)
  actor.y = round(actor.y + dx * Math.sin(angle) + dy * Math.cos(angle), 1000000)
  actor.scale = round(clamp(originalScale * next.scale, 0.01, 16), 1000000)
}

// Import the original Figma slots once. All subsequent edits affect the same
// joint, face and finger controls as a newly created actor.
export function importPose(a: Actor, target: CharacterId) {
  const body = catalog(a.set)[a.index]
  const slots = getSlots(body, a.changes)
  const angle = directions.indexOf(body.values.Ракурс)
  const mirrored = body.values.Разворот === 'Зеркальный'
  const view = angle >= 0 ? angle : mirrored ? 7 : 1
  const source = hasPhase(a) ? original(target, a.set, a.index) : undefined
  let pose = source ? structuredClone(source) : neutral(target, view)
  if (!source && a.set === 'actions')
    pose = action(
      target,
      neutral(target, a.index >= 4 ? view : 0),
      a.index < 2 ? 'phone' : a.index < 4 ? 'drink' : 'sit',
      0.5,
    )
  if (!source && a.set === 'poses' && a.index < 10) {
    const direction = Math.trunc(a.index / 2)
    pose = neutral(target, mirrored ? (8 - direction) % 8 : direction)
  }
  if (a.set === 'walk') a.motion = { kind: a.index < 64 ? 'run' : 'walk', phase: a.index % 8 }
  else delete a.motion
  if (source) framePose(a, target, source)
  a.rig = limbs(target, face(pose, slots, a.changes), a.changes)
  if (!source) {
    a.set = 'poses'
    a.index = 2
  }
}

// A phase supplies character-specific joint lengths and contact points. Merge
// only authored differences, keeping the new hand sockets and support geometry.
// A changed array (e.g. finger curls) is an atomic setting.
function edited(old: unknown, now: unknown, next: unknown): unknown {
  if (now === old) return next
  // Subdividing a tween can change its last floating-point digits.
  if (typeof old === 'number' && typeof now === 'number' && Math.abs(old - now) < 1e-8) return next
  if (!old || !now || typeof old !== 'object' || typeof now !== 'object') return now
  if (!next || typeof next !== 'object' || Array.isArray(old) || Array.isArray(now))
    return JSON.stringify(old) === JSON.stringify(now) ? next : now
  const previous = old as Record<string, unknown>,
    live = now as Record<string, unknown>
  const value = { ...(next as Record<string, unknown> | undefined) }
  let changed = false
  for (const key of new Set([...Object.keys(previous), ...Object.keys(live)])) {
    const item = edited(previous[key], live[key], value[key])
    if (item === value[key]) continue
    changed = true
    if (item === undefined) delete value[key]
    else value[key] = item
  }
  return changed ? value : next
}
export function transferPose(a: Actor, target: CharacterId, current: RigPose): RigPose {
  if (hasPhase(a)) {
    // The scenario editor also supports subframes between the nine drawings.
    const basis = (id: CharacterId) =>
      (onMat(a) ? pushupSource(id, current) : undefined) ?? original(id, a.set, a.index)
    const before = basis(a.character)
    const after = basis(target)
    if (before && after && before.view === current.view) {
      framePose(a, target, after, before)
      const inherit = (id: CharacterId, p: RigPose) => {
        const angle = a.changes.head?.angle
        return limbs(id, angle ? setFace(p, 'roll', p.q.roll + angle) : p, a.changes)
      }
      const source = inherit(a.character, before)
      const next = inherit(target, structuredClone(after))
      const pose = edited(source, current, next) as RigPose
      // Roll follows the neck of the target when the author did not edit it.
      // Other face controls share the same scale on all characters.
      pose.q = { ...current.q, roll: current.q.roll === source.q.roll ? next.q.roll : current.q.roll }
      return pose
    }
  }
  const next = retarget(a.character, target, current)
  if (deskSupport(a, current)) {
    applyFraming(a, atDesk(a.character, current.view), atDesk(target, current.view))
    return { ...next, details: { ...next.details, support: 'desk' } }
  }
  return next
}
