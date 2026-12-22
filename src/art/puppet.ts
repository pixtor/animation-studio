import type { Box } from './vector'
import { catalog, drawComponent, library } from './vector'
import type { Actor } from '../core/model'
import { onMat } from '../core/restRig'
import { exercise } from '../rig/choreo/exercise'
import type { CharacterId, RigPath, RigPose, RigRender, RigPoint } from '../rig'
import { resolve } from '../rig'
import { deskShadows, paintShadows } from './shadow'
import { armPart } from './depth'
import type { Part, Plane } from './depth'

type Context = CanvasRenderingContext2D
type DrawPath = Omit<RigPath, 'd'> & {
  path: Path2D
  box: Box
  fillRule: CanvasFillRule
}
interface Artwork {
  id: CharacterId
  layers: DrawPath[][]
  layerKeys: string[]
  depth: Part[]
  solution: RigRender['solution']
  pins: RigRender['pins']
  hands: RigRender['hands']
  feet: RigRender['feet']
  camera: { scale: number; x: number; y: number }
  parts: Record<string, Box>
  byPart: Record<string, DrawPath[][]>
  box: Box
}

export const pivot: RigPoint = [427, 506]

// A small LRU keeps the current scene and nearby poses hot. A project can contain
// thousands of frames, so retaining every compiled Path2D for its lifetime is expensive.
const cache = new Map<RigPose, Artwork>()
const maxEntries = 96

function compile({ d, ...style }: RigPath): DrawPath {
  // Resolved paths contain absolute M, L, C and Q coordinates. Including control
  // points gives a conservative bound for curves without sampling the canvas.
  const numbers = d.match(/-?(?:\d*\.)?\d+(?:e[+-]?\d+)?/gi) ?? []
  let x = Infinity,
    y = Infinity,
    right = -Infinity,
    bottom = -Infinity
  for (let i = 1; i < numbers.length; i += 2) {
    const u = Number(numbers[i - 1]),
      v = Number(numbers[i])
    x = Math.min(x, u)
    y = Math.min(y, v)
    right = Math.max(right, u)
    bottom = Math.max(bottom, v)
  }
  const pad = style.stroke ? (style.w ?? 1) / 2 : 0
  return {
    ...style,
    cap: style.cap === 'NONE' ? 'butt' : style.cap?.toLowerCase(),
    join: style.join?.toLowerCase(),
    path: new Path2D(d),
    box: [x - pad, y - pad, right - x + pad * 2, bottom - y + pad * 2],
    fillRule: style.rule?.toLowerCase().replace(/[-_]/g, '') === 'evenodd' ? 'evenodd' : 'nonzero',
  }
}

function partKey(key: string) {
  if (/^(?:[rl]a(?:Hand|Item|ActorItem|Mobile|Cup|Fingers|Thumb)|[rl]lShoe)/.test(key))
    return key.slice(0, 2)
  if (/^hand[rl]a/i.test(key)) return key.slice(4, 6)
  if (/^shoe[rl]l$/i.test(key)) return key.slice(-2)
  // Older and newer rigs name the face shell differently. Measure the actual
  // silhouette so larger heads and tilted hairstyles fit inside each portrait.
  if (/^(?:shell|face|jaw|hair.*|fringe|chin|contour|nose|ear[LRs]?|temples?|stubble|edge)$/.test(key))
    return 'head'
}

export function artwork(id: CharacterId, pose: RigPose): Artwork {
  const prior = cache.get(pose)
  if (prior?.id === id) {
    cache.delete(pose)
    cache.set(pose, prior)
    return prior
  }
  const { layers, solution, pins, hands, feet, pair } = resolve(id, pose)
  const camera = {
    scale: pair?.camera?.[0][0] ?? 1,
    x: pair?.camera?.[0][2] ?? 0,
    y: pair?.camera?.[1][2] ?? 0,
  }
  const parts: Record<string, Box> = {}
  let x = Infinity,
    y = Infinity,
    x2 = -Infinity,
    y2 = -Infinity
  const keys = layers.map((layer) => partKey(layer.key))
  const groups = layers.map(({ paths }, i) =>
    paths
      .filter((p) => p.d)
      .map((raw) => {
        const item = compile(raw)
        if (!item.mask && item.opacity !== 0) {
          const [u, v, w, h] = item.box
          if (Number.isFinite(u) && Number.isFinite(v)) {
            x = Math.min(u, x)
            y = Math.min(v, y)
            x2 = Math.max(x2, u + w)
            y2 = Math.max(y2, v + h)
            const side = keys[i]
            if (side) {
              const b = parts[side]
              const a = Math.min(u, b?.[0] ?? u),
                c = Math.min(v, b?.[1] ?? v)
              parts[side] = b
                ? [a, c, Math.max(b[0] + b[2], u + w) - a, Math.max(b[1] + b[3], v + h) - c]
                : [u, v, w, h]
            }
          }
        }
        return item
      }),
  )
  const box: Box = Number.isFinite(x) ? [x, y, x2 - x, y2 - y] : [0, 0, pivot[0] * 2, pivot[1] * 2]
  const byPart: Record<string, DrawPath[][]> = {}
  keys.forEach((side, index) => {
    if (side && side !== 'head') (byPart[side] ??= []).push(groups[index])
  })
  const art = {
    id,
    layers: groups,
    layerKeys: layers.map((l) => l.key),
    depth: layers.map((l) => armPart(id, l)),
    solution,
    pins,
    hands,
    feet,
    camera,
    parts,
    byPart,
    box,
  }
  if (cache.size >= maxEntries) cache.delete(cache.keys().next().value!)
  cache.set(pose, art)
  return art
}

export function puppetBounds(id: CharacterId, pose: RigPose): Box {
  const {
    box: [x, y, w, h],
    camera: c,
  } = artwork(id, pose)
  return [x * c.scale + c.x - pivot[0], y * c.scale + c.y - pivot[1], w * c.scale, h * c.scale]
}

function paintPath(ctx: Context, p: DrawPath, alpha: number) {
  ctx.globalAlpha = alpha * (p.opacity ?? 1)
  if (p.grad?.colors.length) {
    const [, y, , h] = p.box
    const gradient = ctx.createLinearGradient(0, y, 0, y + Math.max(1, h))
    const { colors, stops } = p.grad
    colors.forEach((color, i) =>
      gradient.addColorStop(stops?.[i] ?? i / Math.max(1, colors.length - 1), color),
    )
    ctx.fillStyle = gradient
    ctx.fill(p.path, p.fillRule)
  } else if (p.fill && p.fill !== 'none') {
    ctx.fillStyle = p.fill
    ctx.fill(p.path, p.fillRule)
  }
  if (p.stroke && p.stroke !== 'none' && p.w !== 0) {
    ctx.strokeStyle = p.stroke
    ctx.lineWidth = p.w ?? 1
    ctx.lineJoin = p.join === 'bevel' || p.join === 'miter' ? p.join : 'round'
    ctx.lineCap = p.cap === 'square' || p.cap === 'butt' ? p.cap : 'round'
    ctx.stroke(p.path)
  }
}

// Keep the handles behind the fingers and the fabric in front of the shirt.
// The socket follows edits to each wrist, including intermediate keyframes.
function groceries(ctx: Context, art: Artwork, index: number, side: 'ra' | 'la') {
  const hand = art.hands[side]
  if (!hand || hand.q.prop) return
  const right = side === 'ra',
    item = catalog('decors')[right ? 7 : 8]
  const phase = index % 5
  const swing =
    index < 80 ? [0, -5, -3, 3, 5][phase] : index >= 85 || right ? [0, -3, -4, 1, 6][phase] : 0
  ctx.save()
  ctx.translate(...hand.socket)
  ctx.rotate((swing * (right ? 1 : -1) * Math.PI) / 180)
  ctx.scale(right ? 0.38 : -0.38, 0.38)
  ctx.translate(-249, -57)
  drawComponent(ctx, item)
  ctx.restore()
}

const weights = new Map<CharacterId, DrawPath[]>()
function floorWeight(ctx: Context, id: CharacterId) {
  let paths = weights.get(id)
  if (!paths) {
    const grip = exercise(id, 'rest', 32)
    if (!grip) return
    paths =
      resolve(id, grip)
        .layers.find((l) => l.key === 'raItemfar')
        ?.paths.map(compile) ?? []
    weights.set(id, paths)
  }
  const alpha = ctx.globalAlpha
  ctx.save()
  ctx.fillStyle = 'rgba(12,10,33,.22)'
  ctx.beginPath()
  ctx.ellipse(217, 972, 85, 11, 0, 0, 2 * Math.PI)
  ctx.fill()
  for (const p of paths) paintPath(ctx, p, alpha)
  ctx.restore()
}

function mat(ctx: Context, actor: Actor) {
  if (actor.changes.mat?.hidden) return
  // The uniform-height side mat in decors[6] has different perspective. Take
  // the original ¾ mat with its four contact shadows from the Figma component.
  const base = catalog('press')[0],
    { nodes } = library()
  const index = nodes[base.index].c?.find((k) => nodes[k].slot?.part === 'mat')
  if (index === undefined) return
  ctx.save()
  ctx.translate(-base.w / 2, -base.h / 2)
  drawComponent(ctx, { ...base, index }, actor.changes)
  ctx.restore()
}

function hiddenPart(key: string, changes: Actor['changes']) {
  if (changes.watch?.hidden && /watch|clock/i.test(key)) return true
  if (changes.item?.hidden && /item|mobile|cup|bottle/i.test(key)) return true
  if (changes.rightHand?.hidden && /^(raHand|handra)/i.test(key)) return true
  if (changes.leftHand?.hidden && /^(laHand|handla)/i.test(key)) return true
  if (changes.rightFoot?.hidden && /^(rlShoe|shoerl)/i.test(key)) return true
  if (changes.leftFoot?.hidden && /^(llShoe|shoell)/i.test(key)) return true
  return false
}

function paint(ctx: Context, art: Artwork, only?: string, actor?: Actor, plane?: Plane) {
  const alpha = ctx.globalAlpha
  const bags =
    actor?.set === 'rest' && actor.index >= 75 && actor.index < 90 && !actor.changes.item?.hidden
      ? actor.index
      : undefined
  const layers = (only && art.byPart[only]) || art.layers
  const changes = actor?.changes
  const hide =
    changes &&
    (changes.watch?.hidden ||
      changes.item?.hidden ||
      changes.rightHand?.hidden ||
      changes.leftHand?.hidden ||
      changes.rightFoot?.hidden ||
      changes.leftFoot?.hidden)
  let started = false
  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i]
    if (hide && hiddenPart(art.layerKeys[i], changes)) continue
    if (plane) {
      const visible = plane[art.depth[i]]
      // An arm behind the jacket or head stays behind it above the prop.
      // Only erase on the isolated foreground canvas, never on the scene.
      if (!visible && (plane.body || !started)) continue
      if (!plane.body) ctx.globalCompositeOperation = visible ? 'source-over' : 'destination-out'
      if (visible) started = true
    }
    if (bags !== undefined) {
      ctx.globalAlpha = alpha
      if (layer === art.byPart.ra?.[0]) groceries(ctx, art, bags, 'ra')
      if (layer === art.byPart.la?.[0]) groceries(ctx, art, bags, 'la')
    }
    let masked = false
    for (const item of layer) {
      if (item.mask) {
        if (masked) ctx.restore()
        ctx.save()
        ctx.clip(item.path, item.fillRule)
        masked = true
      } else if (item.opacity !== 0) paintPath(ctx, item, alpha)
    }
    if (masked) ctx.restore()
  }
}

export function paintPuppet(
  ctx: Context,
  id: CharacterId,
  pose: RigPose,
  shadow = false,
  gait?: RigPose['gait'],
  actor?: Actor,
  plane?: Plane,
) {
  const body = !plane || plane.body
  const prone = body && actor && onMat(actor)
  if (prone) mat(ctx, actor)
  const art = artwork(id, pose),
    c = art.camera
  ctx.translate(c.x - pivot[0], c.y - pivot[1])
  ctx.scale(c.scale, c.scale)
  if (body && shadow && !prone) paintShadows(ctx, id, pose, art, gait)
  if (plane && !body && pose.details?.support === 'desk') deskShadows(ctx, art, plane)
  const index = body && actor?.set === 'rest' ? actor.index : undefined
  if (index !== undefined && index < 5 && !actor?.changes.item?.hidden) floorWeight(ctx, id)
  paint(ctx, art, undefined, actor, plane)
}

export type DetailMode = 'pose' | 'cycle' | 'portrait' | 'ra' | 'la' | 'rl' | 'll'

export function paintPreview(
  ctx: Context,
  id: CharacterId,
  pose: RigPose,
  mode: DetailMode,
  pad = 0.06,
) {
  const art = artwork(id, pose)
  const { body, limbs } = art.solution
  const { width: w, height: h } = ctx.canvas
  let [x, y, bw, bh] = art.box
  if (mode === 'cycle') {
    const c = art.camera
    x = -c.x / c.scale
    y = -c.y / c.scale
    bw = (pivot[0] * 2) / c.scale
    bh = (pivot[1] * 2) / c.scale
    if (pose.label === 'Прыжок') {
      x -= 98
      y -= 166
      bw += 196
      bh += 166
    }
  } else if (mode === 'portrait') {
    const [hx, hy] = body.head
    const [left, top, rw, rh] = art.parts.head ?? [hx - 124, hy - 197, 248, 226]
    const side = Math.max(rw * 1.14, rh * 1.21)
    x = left + (rw - side) * 0.5
    y = top + (rh - side) * 0.32
    bw = side
    bh = side
  } else if (mode !== 'pose') {
    const [wx, wy] = limbs[mode].w
    ;[x, y, bw, bh] = art.parts[mode] ?? [wx - 124, wy - 116, 248, 248]
  }
  const scale = Math.min(w / Math.max(1, bw), h / Math.max(1, bh)) * (1 - pad * 2)
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.scale(scale, scale)
  ctx.translate(-x - bw / 2, -y - bh / 2)
  paint(ctx, art, mode)
  ctx.restore()
}

export function paintBox(ctx: Context, id: CharacterId, pose: RigPose, box: Box, part?: string) {
  const [x, y, w, h] = box
  ctx.save()
  ctx.scale(ctx.canvas.width / w, ctx.canvas.height / h)
  ctx.translate(-x, -y)
  paint(ctx, artwork(id, pose), part)
  ctx.restore()
}

let hitContext: Context | undefined
export function hitPuppet(
  id: CharacterId,
  pose: RigPose,
  localX: number,
  localY: number,
  pad: number,
  plane?: Plane,
  changes?: Actor['changes'],
) {
  const art = artwork(id, pose),
    c = art.camera
  const px = (localX + pivot[0] - c.x) / c.scale,
    py = (localY + pivot[1] - c.y) / c.scale
  pad /= c.scale
  const ctx = (hitContext ??= document.createElement('canvas').getContext('2d')!)
  for (let i = art.layers.length - 1; i >= 0; i--) {
    if (changes && hiddenPart(art.layerKeys[i], changes)) continue
    const layer = art.layers[i]
    let inside = true
    for (const item of layer) {
      if (item.mask) {
        inside = ctx.isPointInPath(item.path, px, py, item.fillRule)
        continue
      }
      if (!inside || item.opacity === 0) continue
      const [x, y, w, h] = item.box
      if (px < x - pad || py < y - pad || px > x + w + pad || py > y + h + pad) continue
      if (
        ((item.fill && item.fill !== 'none') || item.grad) &&
        ctx.isPointInPath(item.path, px, py, item.fillRule)
      )
        return !plane || plane[art.depth[i]]
      ctx.lineWidth = 2 * pad + (item.w ?? 1)
      if (ctx.isPointInStroke(item.path, px, py)) return !plane || plane[art.depth[i]]
    }
  }
  return false
}
