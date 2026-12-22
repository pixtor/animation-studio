import type { Actor, Layer } from '../core/model'
import type { CharacterId, RigLayer } from '../rig'

export type Part = 'body' | 'ra' | 'la'
export type Plane = Record<Part, boolean>
export type Pass = { layer: Layer; plane?: Plane }
export const arms = ['ra', 'la'] as const

// The plugin has two naming schemes for sleeves and upper/lower arm paths.
// handPart also includes objects between the fingers, in their original order.
export function armPart(id: CharacterId, { key, handPart }: RigLayer): Part {
  if (handPart) return handPart
  if (key === 'watch') return 'la'
  if (id === 'ivan' && key === 'chain') return 'ra'
  if (/^[rl]a(?:-|[A-Z]|$)/.test(key)) return key[0] === 'r' ? 'ra' : 'la'
  if (/^(?:arm|sleeve|forearm|cuff|wrist|hand)[rl]a$/.test(key)) return key.endsWith('ra') ? 'ra' : 'la'
  return 'body'
}

export function isProp(layer: Layer) {
  return (
    layer.kind === 'image' || layer.kind === 'shape' || layer.kind === 'decor' || layer.kind === 'stroke'
  )
}

export function setArmDepth(a: Actor, side: 'ra' | 'la', target?: string) {
  if (target) a.armsOver = { ...a.armsOver, [side]: target }
  else if (a.armsOver) {
    delete a.armsOver[side]
    if (!a.armsOver.ra && !a.armsOver.la) delete a.armsOver
  }
}

// Resolve links by layer ID in this frame, including drag previews. Never
// duplicate an actor, pose or track in the project. Removing, hiding or
// reordering the prop behind the actor restores the normal rig order.
export function paintOrder(layers: Layer[], preview?: Layer): Pass[] {
  const list = preview ? layers.map((l) => (l.id === preview.id ? preview : l)) : layers
  const targets = new Map<string, number>()
  const pending = new Map<number, Pass[]>()
  const result: Pass[] = []
  for (const [i, layer] of list.entries())
    if (!layer.hidden && layer.opacity > 0 && isProp(layer)) targets.set(layer.id, i)

  for (const [i, layer] of list.entries()) {
    const pass: Pass = { layer }
    if (layer.kind === 'actor' && layer.rig && layer.armsOver && !layer.hidden && layer.opacity > 0) {
      for (const side of arms) {
        const target = targets.get(layer.armsOver[side] ?? '')
        if (target === undefined || target <= i) continue
        pass.plane ??= { body: true, ra: true, la: true }
        pass.plane[side] = false
        const queue = pending.get(target) ?? []
        const previous = queue.at(-1)
        if (previous?.layer === layer && previous.plane) previous.plane[side] = true
        else queue.push({ layer, plane: { body: false, ra: false, la: false, [side]: true } })
        pending.set(target, queue)
      }
    }
    result.push(pass)
    const above = pending.get(i)
    if (above) result.push(...above)
  }
  return result
}
