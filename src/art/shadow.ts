import { cycle, neutral, resolve, setFoot } from '../rig'
import type { CharacterId, RigFoot, RigPose, RigRender } from '../rig'
import { arms } from './depth'
import type { Plane } from './depth'

type Body = Pick<RigRender, 'feet' | 'solution'>
type Gait = NonNullable<RigPose['gait']>
interface Shade {
  x: number
  y: number
  rx: number
  ry: number
  opacity: number
}
const references = new Map<string, number>()
const results = new WeakMap<RigPose, { id: CharacterId; kind?: string; shades: Shade[] }>()
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(v, b))
const sole = (body: Body) => Math.max(body.feet.rl?.low ?? 0, body.feet.ll?.low ?? 0)

// The elbow stays planted. Project the moving hand back onto the support
// plane and soften its shadow as the wrist lifts away from the table.
export function deskShadows(
  ctx: CanvasRenderingContext2D,
  art: Pick<RigRender, 'hands' | 'solution'>,
  plane: Plane,
) {
  function shade(x: number, y: number, radius: number, height: number, opacity: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(radius, height)
    ctx.globalAlpha *= opacity
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, '#381728')
    g.addColorStop(0.65, '#381728ac')
    g.addColorStop(1, '#38172800')
    ctx.fillStyle = g
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  for (const k of arms) {
    if (!plane[k]) continue
    const { e, w } = art.solution.limbs[k]
    const lift = clamp((e[1] - w[1]) / 84, 0, 1)
    const reach = Math.abs(e[0] - w[0])
    const tip = art.hands[k]?.fingers[1].points.at(-1) ?? w
    shade(e[0], e[1] + 24, 48, 12, 0.38)
    shade((w[0] + e[0]) / 2, e[1] + 22, reach * 0.64 + 36, 16, 0.32 - 0.22 * lift)
    shade((tip[0] + w[0]) / 2, e[1] + 24, 74, 16 + 10 * lift, 0.32 - 0.3 * lift)
  }
}

// Flight height is measured against the same shoes and direction. Opposite
// contacts average out the perspective offset in three-quarter running views.
function reference(id: CharacterId, pose: RigPose, running: boolean) {
  const { view, outfit } = pose
  const key = [id, view, outfit, running, pose.u.feet?.rl?.model, pose.u.feet?.ll?.model].join('/')
  const known = references.get(key)
  if (known !== undefined) return known
  function height(p: RigPose) {
    let base = { ...p, outfit } as RigPose
    for (const k of ['rl', 'll'] as const) {
      const model = pose.u.feet?.[k]?.model
      if (model && model !== 'native') base = setFoot(id, base, k, { model })
    }
    return sole(resolve(id, base))
  }
  const loop = running ? cycle(id, 'run', view) : null
  const floor = loop ? (height(loop[0]) + height(loop[4])) * 0.5 : height(neutral(id, view))
  if (references.size >= 192) references.delete(references.keys().next().value!)
  references.set(key, floor)
  return floor
}

function contact(foot: RigFoot) {
  const [, sole, heel, toe] = foot.contacts
  const planted = foot.anchor === 2 ? heel : foot.anchor === 3 ? toe : null
  const roll = clamp(Math.abs(foot.angle) / 30, 0, 0.84)
  const x = planted?.[0] ?? sole[0] + (foot.edge - sole[0]) * roll
  const radius = clamp(Math.abs(heel[0] - toe[0]) * 0.5 + 25, 36, 93)
  return { x, y: foot.low, radius: radius * (1 - 0.48 * roll) }
}

/** Coordinates are local to the rig, before the exercise camera and layer transform. */
export function groundShadows(id: CharacterId, pose: RigPose, body: Body, gait = pose.gait) {
  const known = results.get(pose)
  if (known && known.id === id && known.kind === gait?.kind) return known.shades
  const feet = Object.values(body.feet)
    .filter((f): f is RigFoot => !!f)
    .map(contact)
  if (!feet.length) return []
  const low = sole(body)
  const { hip } = body.solution.body
  const run = gait?.kind === 'run'
  const suspended = pose.u.pair?.kind === 'rail' || pose.label?.startsWith('Прыжок')
  const fixed = pose.u.rl.pin || pose.u.ll.pin
  const raised = !fixed && !pose.u.pair && pose.u.dy < -10 && !pose.label?.startsWith('Сидит')
  let floor = low
  if (!fixed && (suspended || run || raised)) {
    const base = reference(id, pose, run)
    if (suspended || base - low > 16) floor = Math.max(base, low)
  }
  const height = Math.max(0, floor - low)
  // Depth can put the far sole slightly higher even when both feet are planted.
  const weights = feet.map((f) => Math.exp((f.y - low) / 20))
  const total = weights.reduce((a, b) => a + b, 0)
  const focus = feet.reduce((sum, f, i) => sum + (weights[i] * f.x) / total, 0)
  const stride = Math.abs((feet[0]?.x ?? 0) - (feet[1]?.x ?? 0))
  const motion = run || gait?.kind === 'walk'
  const x = motion ? hip[0] + (focus - hip[0]) * 0.32 : focus
  const rx = motion ? 188 : clamp(125 + 0.47 * stride, 148, 280)
  const air = clamp(height / 195, 0, 1)
  const shades: Shade[] = [
    { x, y: floor, rx: rx * (1 + 0.1 * air), ry: 23 + air * 9, opacity: 0.205 - 0.105 * air },
  ]
  for (const f of feet) {
    const gap = floor - f.y
    if (gap > 49 || height > 17) continue
    const strength = Math.exp(-Math.max(0, gap - 9) / 15)
    shades.push({ x: f.x, y: f.y - 1, rx: f.radius * 1.35, ry: 10, opacity: 0.33 * strength })
  }
  results.set(pose, { id, kind: gait?.kind, shades })
  return shades
}

export function paintShadows(
  ctx: CanvasRenderingContext2D,
  id: CharacterId,
  pose: RigPose,
  body: Body,
  gait?: Gait,
) {
  for (const { x, y, rx, ry, opacity } of groundShadows(id, pose, body, gait)) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    ctx.globalAlpha *= opacity
    const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    fade.addColorStop(0, 'rgb(24 13 40)')
    fade.addColorStop(0.52, 'rgb(24 13 40 / .74)')
    fade.addColorStop(1, 'rgb(24 13 40 / 0)')
    ctx.fillStyle = fade
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
}
