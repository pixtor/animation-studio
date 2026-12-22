import { pivot } from '../../art/puppet'
import * as rig from '../../rig'
import { blendBone } from '../../rig/choreo/motionMath'
import type { Actor, Layer, Point } from '../model'
import { project } from '../model'
import { beachProps } from './beachProps'
import { ease, move, shot } from './shot'

const shore = 'shore-beach'
const offset = 0.63
const left = [348, 534, 0.79] as const
const right = [1546, 544, 0.79] as const
const radius = 72
const release = 7,
  kick = 24,
  hitLens = 37
const emilPose = (view: number): rig.RigPose => ({ ...rig.neutral('emil', view), outfit: 'resort' })
function timer(view: number) {
  const pose = rig.neutral('timur', view)
  pose.q.gazeX = view === 7 ? 48 : 0
  return pose
}
function serve() {
  const rest = timer(7)
  const open = rig.setHand('timur', rest, 'ra', { p: 'Предлагает', v: 3, prop: 0 })
  return (i: number) => {
    if (i > 19) return rest
    const down = ease(i, 0, 4)
    const toss = ease(i, 4, 9)
    const drop = ease(i, 10, 19)
    const hand = rig.projectBone(
      'timur',
      open,
      'ra',
      35 + 20 * down - 60 * toss,
      -5 + 23 * down - 49 * toss,
      -90 - 19 * ease(i, 7, 10),
    )
    const ra = blendBone(hand.u.ra, rest.u.ra, drop)
    ra.layer = 'over'
    return { ...hand, u: { ...hand.u, ra } }
  }
}
function palm(a: Actor): Point {
  const { w } = rig.kinematics('timur', a.rig!).limbs.ra
  return {
    x: a.x + (w[0] - pivot[0] + 58) * a.scale,
    y: a.y + (w[1] - pivot[1] - 12) * a.scale - radius,
  }
}
function boot(a: Actor): Point {
  const toe = rig.resolve('emil', a.rig!).feet.ll!.bones.E
  return {
    x: a.x + (toe[0] - pivot[0]) * a.scale - radius * 0.8,
    y: a.y + (toe[1] - pivot[1]) * a.scale - radius * 0.6,
  }
}

export function oneTouch() {
  const doc = project('В одно касание', '16:9', 12, false)
  doc.scenes = []
  const { ball, shadow, camera, boat } = beachProps(doc)
  const toss = serve()
  const ready = emilPose(1)
  ready.q.gazeX = -54
  function sphere(p: Point, angle: number, r = radius) {
    return { ...ball, ...p, angle, scale: (2 * r) / ball.w }
  }
  function shade(x: number, y: number, ground = 918, r = radius) {
    const gap = Math.min(1, Math.max(0, (ground - y - r) / 750))
    return {
      ...shadow,
      x,
      y: ground,
      opacity: 0.81 - 0.63 * gap,
      scale: Math.min(3, r / radius) * (0.94 + 0.28 * gap),
    }
  }
  {
    const s = shot(
      doc,
      shore,
      'Пляжная разминка',
      36,
      [
        [2, 21, 'timur', 'В одно касание?'],
        [23, 35, 'emil', 'Давай!'],
      ],
      offset,
    )
    const a = s.role('timur', toss(0), ...left, [
      move('breathe'),
      move('tilt', 0, 0.54, 'right', 0.54),
      move('oneBrow', 0.06, 0.59, 'right'),
      move('blink', 0.63, 0.76),
    ])
    const b = s.role('emil', ready, ...right, [
      move('breathe'),
      move('blink', 0.14, 0.28),
      move('nod', 0.55, 1),
      move('browFlash', 0.48, 0.77),
      move('raise', 0.49, 0.99, 'left'),
      move('thumbsUp', 0.52, 0.98, 'left'),
    ])
    s.record((i) => {
      const server = a(i),
        p = palm(server)
      return { layers: [boat(i), shade(p.x, p.y), sphere(p, -22), server, b(i)] }
    })
  }
  {
    const s = shot(doc, shore, 'Подача и удар', 38, [], offset)
    // The eyes lead the turn towards the camera after the return.
    function follow(pose: rig.RigPose, i: number) {
      const high = ease(i, 7, 13),
        low = ease(i, 15, 23),
        toLens = ease(i, 24, 34)
      const yaw = i < 29 ? pose.q.turn : i < 32 ? (pose.view === 7 ? 11 : 1) : 0
      const pitch = 19 - 49 * high + 82 * low - 50 * toLens
      return {
        ...pose,
        q: { ...pose.q, turn: yaw, pitch, gazeY: pitch * 1.5, gazeX: pose.q.gazeX * (1 - toLens) },
      }
    }
    const a = s.role('timur', (i) => follow(toss(i), i), ...left, [
      move('browLift', 0.09, 0.49),
      move('chinUp', 0.23, 0.56, undefined, 0.35),
      move('blink', 0.47, 0.58),
      move('eyesWide', 0.72, 1),
      move('recoilHead', 0.75, 1, undefined, 0.63),
    ])
    const b = s.role('emil', (i) => follow(ready, i), ...right, [
      move('frontKick', 15 / 37, 33 / 37, 'left'),
      move('armAside', 0.35, 0.93, 'left', 0.62),
      move('palm', 0.48, 0.86, 'left'),
      move('brace', 0.29, 0.89, undefined, 0.6),
      move('blink', 0.17, 0.28),
      move('sternBrows', 0.23, 0.71),
      move('browLift', 0.72, 1),
      move('gasp', 0.77, 1),
    ])
    const start = palm(a(release)),
      end = boot(b(kick))
    s.record((i) => {
      const server = a(i),
        receiver = b(i)
      const u = Math.max(0, Math.min(1, (i - release) / (kick - release)))
      const p =
        i < release
          ? palm(server)
          : {
              x: start.x + (end.x - start.x) * u,
              y: start.y + (end.y - start.y) * u - 4 * 355 * u * (1 - u),
            }
      const layers: Layer[] = [boat(36 + i)]
      if (i <= kick) layers.push(shade(p.x, p.y))
      if (i <= release) layers.push(sphere(p, -22))
      layers.push(server, receiver)
      if (i > release && i <= kick) layers.push(sphere(p, -22 + u * 245))
      if (i > kick) {
        // Perspective projection on approach. The ball crosses the lens
        // before the cut and briefly fills the entire camera frame.
        const t = (i - kick) / (hitLens - kick)
        const perspective = 1 / (1 - 0.95 * t)
        const x = 960 + (end.x - 960) * (1 - t) * perspective
        const y = 540 + (end.y - 540 - 351 * t) * (1 - t) * perspective
        layers.push(sphere({ x, y }, 223 - 325 * t, radius * perspective))
      }
      return { layers }
    })
  }
  {
    const s = shot(doc, shore, 'Рикошет', 22, [], offset)
    const a = s.role('timur', timer(0), ...left, [
      move('startle', 0, 0.65, undefined, 0.51),
      move('browLift'),
      move('gasp', 0.1, 0.85),
      move('blink', 0.61, 0.87),
    ])
    const b = s.role('emil', emilPose(0), ...right, [
      move('oneBrow', 0.21, 1, 'left'),
      move('hesitate', 0.03, 0.96),
      move('recoilHead', 0, 0.63),
      move('blink', 0, 0.24),
    ])
    s.record((i) => {
      const f = Math.min(i / 9, 1),
        r = radius / (0.05 + 0.68 * f)
      const bounce = Math.max(0, (i - 9) / 8)
      const hop = bounce <= 1 ? 4 * 203 * bounce * (1 - bounce) : 4 * 56 * (bounce - 1) * (2 - bounce)
      const p = { x: 960 - 22 * i, y: 540 + (994 - r - 540) * f * f - hop }
      const wobble = Math.sin(i * 1.7) * Math.exp(-0.28 * i)
      return {
        layers: [boat(74 + i), a(i), b(i), shade(p.x, p.y, 994, r), sphere(p, -102 - i * 14, r)],
        camera: {
          zoom: 1 + 0.3 * Math.sin((Math.PI * i) / 21),
          x: 960 + 55 * wobble,
          y: 540 + 340 * Math.sin((Math.PI * i) / 21) + 48 * wobble,
        },
      }
    })
  }
  {
    const s = shot(
      doc,
      shore,
      'Вратарь',
      48,
      [
        [2, 17, 'emil', 'Ты как?'],
        [21, 43, null, 'А я с каких пор вратарь?'],
      ],
      0.45,
    )
    const a = s.role(
      'timur',
      (i) => {
        const p = timer(0)
        if (i >= 32) {
          p.q.gazeX = 63
          p.q.turn = i < 35 ? 11 : 10
        }
        return p
      },
      615,
      1017,
      1.7,
      [
        move('lean', 0, 0.79, 'right', 0.42),
        move('confusedBrows', 0, 0.56, 'left'),
        move('tilt', 0.07, 0.6, 'right', 0.7),
        move('blink', 0.44, 0.55),
        move('suppressLaugh', 0.56, 1),
        move('browLift', 0.67, 0.96),
      ],
    )
    const b = s.role(
      'emil',
      (i) => {
        const p = emilPose(0)
        if (i >= 36) {
          p.q.gazeX = -59
          p.q.turn = i < 39 ? 1 : 2
        }
        return p
      },
      1308,
      1015,
      1.75,
      [
        move('tilt', 0, 0.46, 'left', 0.7),
        move('browLift', 0, 0.47),
        move('blink', 0.28, 0.39),
        move('recoilHead', 0.47, 0.81, undefined, 0.49),
        move('oneBrow', 0.51, 0.99, 'right'),
      ],
    )
    s.record((i) => ({ layers: [a(i), b(i)] }))
  }
  let tick = 0
  for (const s of doc.scenes) for (const f of s.frames) f.layers.push(...camera(tick++))
  return doc
}
