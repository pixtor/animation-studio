import { kinematics } from '../rig'
import type { RigPoint } from '../rig'
import { formats, makeBackground } from './model'
import type { Frame } from './model'
import { channels } from './partTween'
import type { PartTween } from './partTween'

// Show only the chosen actor in a disposable camera. Both sides of the
// comparison share a frame of reference, including mirrored/rotated layers.
export function partCloseup(before: Frame[], after: Frame[], opts: PartTween) {
  const lead = before[0].layers.find((l) => l.kind === 'actor' && l.id === opts.actor)
  if (!lead || lead.kind !== 'actor') return
  const { selected, face, limbs, move, body: spine } = channels(opts.parts)
  const full = selected.has('view')
  const follow = selected.size === 1 && limbs.length === 1 && !move.length
  const [w, h] = formats['4:3']
  const bg = makeBackground('solid', '#f0f3f9')
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity
  const lenses = new Map<Frame, { frame: Frame; center: RigPoint }>()
  for (const f of [...before, ...after]) {
    if (lenses.has(f)) continue
    const actor =
      f.layers.find((l) => l.id === lead.id) ??
      (opts.link
        ? f.layers.find((l) => l.kind === 'actor' && l.character === lead.character)
        : undefined)
    if (!actor || actor.kind !== 'actor' || !actor.rig) return
    const { body, limbs: joints } = kinematics(actor.character, actor.rig)
    const angle = (actor.angle * Math.PI) / 180,
      cos = Math.cos(angle),
      sin = Math.sin(angle)
    const screen = ([x, y]: RigPoint): RigPoint => {
      const dx = (x - 427) * (actor.flip ? -1 : 1),
        dy = y - 506
      return [dx * cos - dy * sin, dx * sin + dy * cos]
    }
    const include = (p: RigPoint, margin: number) => {
      const [x, y] = screen(p)
      left = Math.min(left, x - margin)
      top = Math.min(top, y - margin)
      right = Math.max(right, x + margin)
      bottom = Math.max(bottom, y + margin)
    }
    let center: RigPoint = [0, 0]
    for (const k of full ? (['ra', 'la', 'rl', 'll'] as const) : limbs) {
      const limb = joints[k]
      if (full || move.includes(k)) {
        include(limb.s, 53)
        include(limb.e, 51)
      }
      include(limb.w, k === 'la' || k === 'ra' ? 128 : 165)
      if (follow) center = screen(limb.w)
    }
    if (full || spine) {
      include(body.neck, 105)
      include(body.hip, 120)
    }
    if (full || face.length) {
      const a =
        ((actor.rig.q.roll +
          actor.rig.u.neck +
          actor.rig.u.chest +
          actor.rig.u.waist +
          actor.rig.u.hip) *
          Math.PI) /
        180
      include([body.head[0] + Math.sin(a) * 66, body.head[1] - Math.cos(a) * 66], 151)
    }
    lenses.set(f, { frame: { ...f, bg, layers: [{ ...actor, shadow: false, opacity: 1 }] }, center })
  }
  // A single hand or foot follows the socket so that individual finger
  // bends remain visible, even when the actor walks across the entire shot.
  const scale = follow
    ? h / (limbs[0] === 'ra' || limbs[0] === 'la' ? 270 : 350)
    : Math.min(w / (right - left), h / (bottom - top))
  for (const { frame, center } of lenses.values()) {
    const actor = frame.layers[0]
    actor.x = w / 2 - (follow ? center[0] : (left + right) / 2) * scale
    actor.y = h / 2 - (follow ? center[1] : (top + bottom) / 2) * scale
    actor.scale = scale
  }
  return {
    before: before.map((f) => lenses.get(f)!.frame),
    after: after.map((f) => lenses.get(f)!.frame),
  }
}
