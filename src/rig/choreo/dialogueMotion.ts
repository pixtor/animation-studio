import { hand, kinematics, neutral, projectBone, resolve, setHand } from '../index'
import type { CharacterId, HandConfig, RigBone, RigPoint, RigPose } from '../types'
import { facePoint } from './body.mjs'
import { arc } from './armMotion'
import { blendBone, blendDigits, cached, direction, mix, sin, smooth, unit, wrap } from './motionMath'
import type { Arm, Cue, Memo } from './motionMath'
import type dialogue from './dialogueMotions.json'

type Gesture = keyof typeof dialogue
const rad = Math.PI / 180
const distance = (a: RigPoint, b: RigPoint) => Math.hypot(a[0] - b[0], a[1] - b[1])
const stance = new Map<string, { a: number; b: number; floor: number }>()
function proportions(actor: CharacterId, v: number, k: Arm) {
  const key = actor + '/' + v + '/' + k
  let metrics = stance.get(key)
  if (!metrics) {
    const drawing = resolve(actor, neutral(actor, v))
    const { s, e, w } = drawing.solution.limbs[k]
    metrics = {
      a: distance(s, e),
      b: distance(e, w),
      floor: Math.max(drawing.feet.rl!.low, drawing.feet.ll!.low),
    }
    stance.set(key, metrics)
  }
  return metrics
}

// A contact is measured on the drawing. A raised palm, a knuckle and
// the pad of an index finger are different distances from the wrist.
const handMarks = new Map<string, RigPoint>()
function mark(
  actor: CharacterId,
  k: Arm,
  sign: HandConfig,
  feature: 'fingertip' | 'lips' | 'knuckle' | 'palm' | 'socket',
  angle: number,
) {
  const key = [actor, k, sign.p, sign.v, feature].join('/')
  let point = handMarks.get(key)
  if (!point) {
    const sample = resolve(actor, setHand(actor, neutral(actor, 0), k, sign))
    const h = sample.hands[k]!,
      { wrist } = h
    const theta = -sample.solution.limbs[k].thetaEnd * rad
    const c = Math.cos(theta),
      s = Math.sin(theta)
    const local = (p: RigPoint): RigPoint => [
      (p[0] - wrist[0]) * c - (p[1] - wrist[1]) * s,
      (p[1] - wrist[1]) * c + (p[0] - wrist[0]) * s,
    ]
    const tip = (i: number) => local(h.fingers[i].points.at(-1)!)
    point = local(h.socket)
    if (feature === 'fingertip') {
      const [x, y] = tip(0)
      point = [x, y - 8]
    }
    if (feature === 'lips') point = [(tip(0)[0] + tip(1)[0]) / 2, (tip(0)[1] + tip(1)[1]) / 2]
    if (feature === 'knuckle') {
      const end = Math.max(...h.fingers.slice(0, 4).flatMap((f) => f.points.map((p) => local(p)[1])))
      point = [point[0], end + 7]
    }
    if (feature === 'palm') point = [0, point[1]]
    handMarks.set(key, point)
  }
  const c = Math.cos(angle * rad),
    s = Math.sin(angle * rad)
  return [point[0] * c - point[1] * s, point[0] * s + point[1] * c] as RigPoint
}

// Two actors standing on the same baseline use the same meeting plane.
// Coordinates are in the 854 x 1012 rig, before the camera and stage scale.
export const meetingReach = 190
export function dialogueMotion(actor: CharacterId, p: RigPose, k: Arm, q: Cue, memo: Memo): RigPose {
  const w = unit(q.weight)
  if (!w) return p
  const id = q.id as Gesture
  const v = p.view,
    d = direction(v, k),
    side = k === 'ra' ? -1 : 1
  const profile = v === 2 || v === 6
  const near = v === 0 || (v !== 4 && (v < 4 ? k === 'la' : k === 'ra'))
  const facing = near && (v <= 2 || v >= 6)
  const show = v === 0 ? 5 : v === 4 ? 1 : near ? 4 : 6
  const edge = d === side ? 7 : 3
  const t = q.t
  const phase = (a: number, b: number) => smooth((t - a) / (b - a))
  const pulse = (a: number, b: number, c: number) => phase(a, b) * (1 - phase(b, c))
  function shape(name: string, view = show) {
    const [pose] = cached(memo, ['dialogue', k, v, name, view].join('/'), () => [
      setHand(actor, neutral(actor, v), k, { p: name, v: view, prop: 0 }),
    ])
    return pose.u.fingers![k]!
  }
  const angles = (a: number, b: number, r = 0, span = 1) =>
    projectBone(actor, p, k, 90 - d * a, 90 - d * b, -d * (b + r), 1, span).u[k]
  const { a, b, floor } = proportions(actor, v, k)
  const { body, limbs } = kinematics(actor, p),
    { s } = limbs[k]
  function touch(
    target: RigPoint,
    rotation: number,
    h: HandConfig,
    feature: Parameters<typeof mark>[3],
    bend = d,
  ) {
    const [ox, oy] = mark(actor, k, h, feature, rotation)
    const x = target[0] - ox - s[0],
      y = target[1] - oy - s[1],
      r = Math.hypot(x, y)
    const axis = Math.atan2(y, x) / rad
    // At the chin the forearm can point partly out of the picture plane.
    // Preserve the bend direction, shorten the projection and never stretch.
    const minimum = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(151 * rad))
    const scale = Math.min(1, Math.max(0.69, r / minimum))
    const span = Math.min(a + b, Math.max(minimum * scale, r)) / scale
    const elbow = Math.acos(Math.max(-1, Math.min(1, (span * span - a * a - b * b) / (2 * a * b))))
    const upper = axis + (bend * Math.atan2(b * Math.sin(elbow), a + b * Math.cos(elbow))) / rad
    const goal = projectBone(actor, p, k, upper, upper - (bend * elbow) / rad, rotation, scale, scale)
    const bone = goal.u[k]
    const actual = kinematics(actor, goal).limbs[k].thetaEnd
    return { ...bone, roll: wrap(bone.roll + rotation - actual) }
  }
  const across = near && (v === 1 || v === 7)
  const front = v === 0 || v === 4
  let overFace = across
  function pose(): [RigBone, HandConfig] {
    switch (id) {
      case 'highFive': {
        const palm = shape('Ладонь', edge)
        const reach = phase(0.23, 0.44) - 0.32 * phase(0.56, 0.73)
        const contact = profile
          ? touch([427 + d * (meetingReach - 10), floor - 726], -d * 174, palm, 'palm')
          : across
            ? angles(91, 117, 56)
            : angles(48, 137, 37)
        const prep = across ? angles(66, 128, 50) : angles(28, 154, 26)
        return [blendBone(prep, contact, reach), palm]
      }
      case 'fistBump': {
        const fist = shape('Кулак', d === side ? 4 : 2)
        const tap = phase(0.22, 0.45) * (1 - phase(0.56, 0.79))
        const target = profile
          ? touch([427 + d * meetingReach, floor - 626], -d * 90, fist, 'knuckle')
          : angles(48, 113, -18, front ? 0.78 : 1)
        return [blendBone(angles(9, 129, -18), target, tap), fist]
      }
      case 'handshake': {
        const squeeze = phase(0.25, 0.39) * (1 - phase(0.68, 0.81))
        const grip = blendDigits(
          shape('Ладонь', edge),
          shape('Полукулак', d === side ? 2 : 4),
          squeeze * 0.9,
        )
        const beat = pulse(0.36, 0.44, 0.53) + 0.7 * pulse(0.53, 0.61, 0.7)
        const target = profile
          ? touch([427 + d * meetingReach, floor - 552 - 32 * beat], -d * 86, grip, 'socket')
          : angles(33 + 6 * beat, 87 + 9 * beat, -4, front ? 0.82 : 1)
        return [target, grip]
      }
      case 'shoulderPat': {
        const pat = pulse(0.27, 0.39, 0.5) + 0.78 * pulse(0.5, 0.62, 0.75)
        const palm = shape('Ладонь', edge)
        return [angles(60 + 9 * pat, 121 - 25 * pat, -27 + 13 * pat), { ...palm, b: [6, 8, 12, 16, 32] }]
      }
      case 'hush':
      case 'whisper':
      case 'airKiss': {
        overFace = true
        const mouth = facePoint(actor, p, body.head, side, 'mouth')
        const inward = v === 0 || v === 4 ? -d : d
        if (id === 'hush') {
          const finger = shape('1', v === 0 ? 1 : near ? 2 : 6)
          return [
            touch(
              [mouth[0] + (profile ? d * 9 : 0), mouth[1] - 2],
              -inward * 176,
              finger,
              'fingertip',
              inward,
            ),
            finger,
          ]
        }
        if (id === 'whisper') {
          const cup = shape('Ладонь', near ? 2 : 6)
          const x = mouth[0] + (profile ? -d : side) * (profile ? 39 : 55)
          const goal = touch([x, mouth[1] + 24], -inward * (profile ? 158 : 143), cup, 'palm', inward)
          return [goal, { ...cup, b: [13, 17, 19, 24, 49], s: 9 }]
        }
        const closed = shape('Ладонь', edge)
        const kiss = touch(
          [mouth[0] + (profile ? d * 4 : 0), mouth[1] + 3],
          -inward * 151,
          closed,
          'lips',
          inward,
        )
        const release = phase(0.41, 0.7)
        const palm = blendDigits(closed, shape('Предлагает', show), release)
        return [blendBone(kiss, angles(54, 125, -33), release), palm]
      }
      case 'waitPalm': {
        const arm = arc(
          t,
          [0.21, 18, 119, 42],
          [0.4, 71, 110, 66],
          [0.5, 64, 117, 59],
          [0.8, 66, 114, 64],
        )
        return [angles(...arm), shape('5', profile ? edge : near ? 5 : 1)]
      }
      case 'fingerWarning': {
        const wag = sin(8 * (t - 0.3)) * phase(0.2, 0.34) * (1 - phase(0.67, 0.8))
        const arm = across
          ? angles(75 + 4 * wag, 113 + 6 * wag, 65 + 12 * wag)
          : angles(23 + 3 * wag, 145 + 7 * wag, 34 + 12 * wag)
        return [arm, shape('1')]
      }
      case 'requestFloor': {
        const rise = phase(0.34, 0.62)
        const arm = across
          ? arc(
              t,
              [0.26, 36, 117, 46],
              [0.36, 51, 127, 45],
              [0.52, 85, 110, 62],
              [0.65, 115, 131, 43],
              [0.84, 111, 126, 49],
            )
          : arc(
              t,
              [0.25, 8, 142, 27],
              [0.36, 8, 155, 25],
              [0.52, 68, 132, 34],
              [0.65, 114, 154, 22],
              [0.84, 109, 149, 28],
            )
        return [angles(...arm), blendDigits(shape('Полукулак'), shape('1'), 0.58 + 0.42 * rise)]
      }
      case 'airQuotes': {
        const curl = pulse(0.26, 0.36, 0.47) + pulse(0.49, 0.59, 0.7)
        const fingers = shape('2', near ? 5 : 1)
        const b = fingers.b.slice()
        b[0] = b[1] = Math.round(71 * curl)
        const arm = across
          ? angles(84 - 4 * curl, 118 - 5 * curl, 54 - 8 * curl)
          : angles(32 - 4 * curl, 146 - 6 * curl, 26 - 9 * curl)
        return [arm, { ...fingers, b, s: 32 }]
      }
      case 'knock': {
        const hits = pulse(0.22, 0.31, 0.405) + pulse(0.405, 0.495, 0.59) + pulse(0.59, 0.68, 0.78)
        const knuckles = blendDigits(shape('Полукулак', 2), shape('Кулак', 2), 0.55 + 0.45 * hits)
        return [angles(42 + 7 * hits, 156 - 22 * hits, -17 + 6 * hits), knuckles]
      }
      case 'calmDown': {
        const down = pulse(0.21, 0.36, 0.48) + 0.87 * pulse(0.48, 0.66, 0.82)
        const wrist = pulse(0.26, 0.41, 0.54) + pulse(0.54, 0.71, 0.86)
        const palm = shape('Ладонь', edge)
        return [
          angles(38 - 7 * down, 114 - 33 * down, -25 + 16 * wrist),
          { ...palm, b: [5, 9, 10, 14, 32] },
        ]
      }
      case 'tinyGap': {
        const pinch = shape('Щепоть', near ? 2 : 6)
        const gap = 1 - phase(0.26, 0.48)
        const arm = across ? angles(86, 114 + 4 * gap, 51) : angles(24, 153 + 6 * gap, 12)
        return [
          arm,
          { ...pinch, b: [Math.round(32 - 25 * gap), 87, 92, 96, 17], s: Math.round(20 + 40 * gap) },
        ]
      }
      case 'yourTurn': {
        const turn = phase(0.38, 0.66)
        const sign = blendDigits(shape('1', edge), shape('Предлагает', show), turn)
        return [angles(55 - 22 * turn, 108 - 7 * turn, -14 + 6 * turn), sign]
      }
    }
  }
  const [target, sign] = pose()
  const bone = blendBone(p.u[k], target, w)
  if (id === 'highFive' && profile) {
    // Tuck the elbow on the way up. A straight interpolation would make
    // the fingertips meet once at belt height and again above the shoulders.
    const tuck = sin(w) ** 2
    bone.swing = wrap(blendBone(p.u[k], target, w ** 1.45).swing + d * 28 * tuck)
    bone.lenB *= 1 - 0.28 * tuck
    bone.fold = mix(p.u[k].fold, target.fold, 1 - (1 - w) ** 1.85)
  }
  const fingers = blendDigits(hand(actor, p, k), sign, w)
  bone.layer = facing ? 'over' : 'far'
  const opt = { ...p.opt }
  opt.layers = { ...(opt.layers || {}), [k]: facing ? 'front' : 'back' }
  opt.front = { ...(opt.front || {}), [k]: facing }
  opt.behind = { ...(opt.behind || {}), [k]: !facing }
  opt.overFace = { ...(opt.overFace || {}), [k]: facing && overFace }
  return { ...p, opt, u: { ...p.u, [k]: bone, fingers: { ...p.u.fingers, [k]: fingers } } }
}
