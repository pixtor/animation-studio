import { current, isDraft } from 'immer'
import { importPose, transferPose } from './restRig'
import { positionFrame } from './model'
import { reprojectMovement } from '../rig/choreo/editMotion'
import { action, changeView, characters, cycle, directions, setFoot, turns } from '../rig'
import type { CharacterId, RigPose } from '../rig'
import type { Actor, Decor, Project } from './model'

// A pose passed to the renderer or the solver must survive the end of an Immer edit.
export function poseOf(actor: Actor) {
  const p = actor.rig
  return p && isDraft(p) ? current(p) : p
}

// The selected pair and outfit belong to the character, regardless of which
// walking phase or ready-made pose supplies the new limb angles.
export function carryWardrobe(id: CharacterId, before: RigPose | undefined, pose: RigPose): RigPose {
  if (!before) return pose
  let next = before.outfit ? { ...pose, outfit: before.outfit } : pose
  const right = before.u.feet?.rl?.model,
    left = before.u.feet?.ll?.model
  if (right && right === left && right !== 'native') return setFoot(id, next, 'both', { model: right })
  for (const key of ['rl', 'll'] as const) {
    const model = key === 'rl' ? right : left
    if (model && model !== 'native') next = setFoot(id, next, key, { model })
  }
  return next
}

export function assignPose(a: Actor, pose: RigPose, motion?: Actor['motion']) {
  a.rig = carryWardrobe(a.character, poseOf(a), pose)
  delete a.movement
  a.set = 'poses'
  a.index = 2
  a.changes = {}
  if (motion) a.motion = motion
  else delete a.motion
}

export function actorName(id: CharacterId) {
  return characters.find((item) => item.id === id)?.name ?? id
}

// Legacy layers are converted only when the author explicitly chooses an editable pose.
export function enableJoints(a: Actor) {
  if (!a.rig) importPose(a, a.character)
}

function movementOf(a: Actor) {
  const m = a.movement
  return m && isDraft(m) ? current(m) : m
}
export function replaceActor(a: Actor, id: CharacterId) {
  const prior = poseOf(a)
  if (prior && id === a.character) return
  if (!prior) importPose(a, id)
  else {
    const source = movementOf(a)
    const transfer = (base: RigPose) => {
      let next = transferPose(a, id, base)
      if (id !== 'emil' && id !== 'timur' && next.outfit) {
        next = { ...next }
        delete next.outfit
      }
      return carryWardrobe(
        id,
        id === 'emil' || id === 'timur' ? base : { ...base, outfit: undefined },
        next,
      )
    }
    if (source) Object.assign(a, reprojectMovement(source, prior, id, transfer))
    else a.rig = transfer(prior)
  }
  if (a.id === 'emil' && a.rig) {
    a.rig = { ...a.rig, opt: { ...a.rig.opt } }
    if (id === 'ivan') a.rig.opt.clock = true
    else if (a.character === 'ivan') delete a.rig.opt.clock
  }
  if (a.name === actorName(a.character)) a.name = actorName(id)
  a.character = id
}

type Role = Pick<Actor, 'id' | 'character'>
export function restRole(doc: Project) {
  let first: Actor | undefined
  let lead: CharacterId = 'emil'
  for (const scene of doc.scenes)
    for (const frame of scene.frames) {
      for (const layer of frame.layers) {
        if (layer.kind === 'decor' && layer.id === 'wrist' && layer.performer) lead = layer.performer
        if (layer.kind === 'actor' && layer.id === 'emil' && layer.set === 'rest') {
          if (layer.character === lead) return layer
          first ??= layer
        }
      }
    }
  return first
}

function cutaway(layer: Decor) {
  return layer.set === 'bases'
    ? layer.id === 'wrist' && layer.index === 1
    : (layer.id === 'press' && layer.index === 20) ||
        (layer.id === 'hand' && layer.index >= 10 && layer.index <= 14)
}
const headlineSize = (name: string) => (name.length > 8 ? 101 : name.length > 5 ? 178 : 209)

/** A single undo entry replaces this role, leaving any duplicates or other cast members alone. */
export function replaceRole(doc: Project, role: Role, target: CharacterId) {
  const { id, character } = role
  const from = actorName(character),
    to = actorName(target)
  const demo = id === 'emil' && restRole(doc)?.character === character
  let count = 0
  for (const scene of doc.scenes)
    for (const frame of scene.frames) {
      const actor = frame.layers.find((l): l is Actor => l.kind === 'actor' && l.id === id)
      const replace = actor && actor.character === character && !actor.locked
      if (replace) {
        if (demo && !actor.rig && actor.set === 'rest' && actor.index >= 20 && actor.index <= 24) {
          const rack = frame.layers.find(
            (l) => l.kind === 'decor' && l.id === 'gym-rack' && l.index === 5,
          )
          if (
            rack &&
            !rack.locked &&
            rack.scale === actor.scale &&
            Math.abs(rack.y - actor.y - 45 * rack.scale) < 0.1
          ) {
            // The final close shot crops below the knees for the entire lift.
            // Reframe both parts once, keeping the bar attached to the posts.
            const close = rack.scale > 2.2
            const offset = close ? 236 : rack.scale > 1.8 ? 83 : 108
            const gain = close ? rack.scale * 0.17 : 0
            rack.y += offset + 610 * gain
            rack.scale += gain
            actor.scale += gain
            actor.y = rack.y - 45 * rack.scale
          }
        }
        replaceActor(actor, target)
        count++
      }
      if (demo && (!actor || replace))
        for (const layer of frame.layers) {
          if (layer.locked) continue
          if (
            layer.kind === 'decor' &&
            cutaway(layer) &&
            (!layer.performer || layer.performer === character)
          )
            layer.performer = target
          if (layer.kind === 'text' && layer.id === 'line' && layer.text === 'Меня ' + from + ' зовут.')
            layer.text = 'Меня ' + to + ' зовут.'
          if (layer.kind === 'text' && layer.id === 'title' && layer.text === from.toUpperCase()) {
            layer.text = to.toUpperCase()
            if (layer.size === headlineSize(from)) layer.size = headlineSize(to)
          }
        }
      if (replace && actor.dock) {
        const placed = positionFrame(frame, doc.format)
        if (placed !== frame) frame.layers = placed.layers
      }
    }
  return count
}

export function preserveFace(before: RigPose, next: RigPose): RigPose {
  const followsBody = turns[before.q.turn] === directions[before.view]
  return {
    ...next,
    q: { ...before.q, roll: next.q.roll, turn: followsBody ? next.q.turn : before.q.turn },
  }
}

export function changePhase(a: Actor, kind: 'run' | 'walk', phase: number, view?: number) {
  const before = poseOf(a)
  const next = cycle(a.character, kind, view ?? before?.view ?? 1)[phase]
  if (!next) return
  const source = movementOf(a)
  if (source && before) {
    Object.assign(a, reprojectMovement(source, before, a.character, base =>
      carryWardrobe(a.character, base, preserveFace(base, next)),
    ))
    a.motion = { kind, phase }
  } else assignPose(a, before ? preserveFace(before, next) : next, { kind, phase })
}

export function turnBody(a: Actor, view: number) {
  const before = poseOf(a)
  if (!before || before.u.pair || view === before.view) return
  if (a.motion) changePhase(a, a.motion.kind, a.motion.phase, view)
  else {
    const source = movementOf(a)
    const rotate = (base: RigPose) => {
      const turned = changeView(a.character, base, view)
      const next = base.label?.startsWith('Сидит') ? action(a.character, turned, 'sit') : turned
      return preserveFace(base, next)
    }
    if (source) Object.assign(a, reprojectMovement(source, before, a.character, rotate))
    else a.rig = rotate(before)
  }
}
