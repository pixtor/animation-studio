import { kinematics, neutral, projectBone, resolve } from '../index'
import type { CharacterId, RigBone, RigPoint, RigPose } from '../types'
import { facePoint } from './body.mjs'
import type { Arm, Cue, Memo } from './motionMath'
import { blendBone, cached, direction, mix, sin, smooth, unit, wrap } from './motionMath'
import arms from './armMotions.json'

type Gesture = keyof typeof arms
type Angles = [upper: number, lower: number, wrist?: number]
type Beat = [at: number, ...Angles]
type Goal = { bone: RigBone; overFace?: boolean; revolution?: number; route?: number }
const rad = Math.PI / 180
const distance = (a: RigPoint, b: RigPoint) => Math.hypot(a[0] - b[0], a[1] - b[1])

// Angles are measured from a hanging arm towards the given side. The elbow
// and wrist can lead or follow the shoulder independently within a beat.
export function arc(t: number, ...keys: Beat[]): Angles {
  const i = keys.findIndex(([at]) => at >= t)
  const b = keys[i < 0 ? keys.length - 1 : i]
  if (i <= 0) return [b[1], b[2], b[3] ?? 0]
  const a = keys[i - 1]
  const u = smooth((t - a[0]) / (b[0] - a[0]))
  return [mix(a[1], b[1], u), mix(a[2], b[2], u), mix(a[3] ?? 0, b[3] ?? 0, u)]
}

// The palm centre is beyond the wrist. Measure this last link on the actor's
// actual drawing. It has the same scale on both hands and in every view.
const palms = new Map<CharacterId, number>()
function palmLength(actor: CharacterId) {
  if (!palms.has(actor)) {
    const h = resolve(actor, neutral(actor, 0)).hands.ra!
    palms.set(actor, distance(h.wrist, h.socket))
  }
  return palms.get(actor)!
}

// The third link makes a chosen angle with the forearm. Solve the elbow
// against the resultant vector and then recover the forearm's direction.
// Unreachable targets stay on the reachable arc without stretching bones.
function touch(
  actor: CharacterId,
  p: RigPose,
  k: Arm,
  id: Gesture,
  t: number,
  out: number,
  front: number,
): Goal {
  const { body, limbs } = kinematics(actor, p)
  const { s, e, w } = limbs[k]
  const profile = p.view === 2 || p.view === 6
  const near = profile ? -front : out
  const side = k === 'ra' ? -1 : 1
  const landmark = (tag: Parameters<typeof facePoint>[4]) => facePoint(actor, p, body.head, side, tag)
  let bend = near,
    flex = 0,
    overFace = true
  let at: RigPoint
  switch (id) {
    case 'cheekTouch':
      at = landmark('cheek')
      at[0] += near * 18
      at[1] += 17
      flex = near * (profile ? 36 : 20)
      break
    case 'chinRest':
      at = landmark('chin')
      at[0] += near * 11
      at[1] += 29
      flex = near * 15
      break
    case 'earCup':
      at = landmark('ear')
      bend = -near
      flex = near * (profile ? 12 : 37)
      break
    case 'shadeEyes':
      at = landmark('temple')
      at[1] -= 30
      bend = -near
      flex = -near * 45
      break
    case 'wipeBrow': {
      const brow = landmark('forehead'),
        temple = landmark('temple')
      const stroke = smooth((t - 0.3) / 0.38)
      at = [
        mix(brow[0] - near * 17, temple[0], stroke),
        mix(brow[1], temple[1], stroke) - sin(stroke) * 7 - 15,
      ]
      bend = -near
      flex = -near * (26 + 11 * stroke)
      break
    }
    case 'coverMouth':
      at = landmark('mouth')
      at[1] += 3
      flex = -near * 57
      break
    case 'scratchNeck': {
      const back = profile ? -front : out
      at = [body.neck[0] + back * (30 + 4 * sin(4 * t)), body.neck[1] + 10 * sin(4 * t + 0.45)]
      flex = near * 16
      break
    }
    case 'handOnHip': {
      const hip = limbs[k === 'ra' ? 'rl' : 'll'].s
      at = [mix(s[0], hip[0], 0.45) + out * 10, hip[1] - 17]
      flex = -out * 20
      overFace = false
      break
    }
    case 'foldArm': {
      const other = limbs[k === 'ra' ? 'la' : 'ra'].s
      at = [mix(s[0], other[0], 0.9) + (profile ? front * 52 : 0), s[1] + (k === 'ra' ? 64 : 113)]
      overFace = false
      break
    }
    default:
      throw Error('Нет опоры для движения ' + id)
  }
  const a = distance(s, e) / (p.u[k].lenA || 1),
    b = distance(e, w) / (p.u[k].lenB || 1)
  const h = palmLength(actor)
  const x = b + h * Math.cos(flex * rad),
    y = h * Math.sin(flex * rad)
  const l = Math.hypot(x, y),
    extra = Math.atan2(y, x) / rad
  const r = distance(at, s)
  const theta = Math.acos(Math.max(-1, Math.min(1, (r * r - a * a - l * l) / (2 * a * l)))) / rad
  const elbow = bend * Math.min(theta, 149 + bend * extra)
  const upper =
    (Math.atan2(at[1] - s[1], at[0] - s[0]) -
      Math.atan2(l * Math.sin(elbow * rad), a + l * Math.cos(elbow * rad))) /
    rad
  const lower = upper + elbow - extra
  const bone = projectBone(actor, p, k, upper, lower, lower - 90 + flex).u[k]
  return { bone, overFace, route: id === 'wipeBrow' ? -near * 135 : undefined }
}

function aim(actor: CharacterId, p: RigPose, k: Arm, id: Gesture, t: number, memo: Memo): Goal {
  const v = p.view
  const front = direction(v, k)
  const out = (k === 'ra' ? -1 : 1) * (v >= 3 && v <= 5 ? -1 : 1)
  const profile = v === 2 || v === 6
  const side = profile ? front : out
  const headOn = v === 0 || v === 4
  const back = headOn ? out : -front
  const wide = profile ? 1 : headOn ? 0.88 : 0.93
  const lift = (d: number, [a, b, r = 0]: Angles, len = 1): Goal => ({
    bone: projectBone(actor, p, k, 90 - d * a, 90 - d * b, -d * (b + r), len, len).u[k],
  })
  switch (id) {
    case 'deskRest':
    case 'tableBeat': {
      const accent = id === 'tableBeat' ? smooth((t - 0.12) / 0.29) * smooth((0.68 - t) / 0.22) : 0
      if (v === 0 || v === 4) return lift(-out, [-9, 68 + accent * 49, -10 * accent], 0.81)
      return lift(front, [8, 90 + accent * 45, -9 * accent])
    }
    case 'speechChop':
      return lift(
        front,
        arc(t, [0.24, 21, 111, -11], [0.38, 34, 132, 2], [0.52, 49, 81, -9], [0.7, 36, 95, 5]),
      )
    case 'dismiss':
      return lift(
        side,
        arc(t, [0.28, 24, 160, 29], [0.43, 45, 177, 23], [0.62, 64, 115, -26], [0.81, 49, 106, -19]),
      )
    case 'openArms':
      return lift(side, arc(t, [0.17, 10, 57], [0.45, 39, 112, -23], [0.74, 35, 111, -19]))
    case 'armOverhead':
      return lift(side, arc(t, [0.2, 84, 141, -15], [0.44, 135, 156, 3], [0.65, 131, 157, 5]))
    case 'armAside':
      return lift(side, arc(t, [0.22, 66, 47, -11], [0.46, 89, 93, 3], [0.68, 90, 90, 0]), wide)
    case 'tossUp':
      return lift(
        side,
        arc(t, [0.15, 1, 71, -8], [0.37, 63, 156, -12], [0.5, 50, 175, 8], [0.74, 18, 102, -20]),
      )
    case 'windup':
      return lift(back, arc(t, [0.23, 65, 88], [0.51, 93, 168, -8], [0.8, 84, 164, -4]))
    case 'jab':
      return lift(
        front,
        arc(t, [0.23, 14, 132], [0.36, 44, 124], [0.49, 88, 93], [0.57, 88, 93], [0.75, 22, 125]),
        headOn ? 0.63 : wide,
      )
    case 'parry':
      return lift(
        side,
        arc(t, [0.24, 9, 147, 10], [0.38, 33, 178, 4], [0.59, 78, 157, -9], [0.8, 53, 138, 3]),
      )
    case 'rowPull':
      return lift(
        front,
        arc(t, [0.28, 74, 85], [0.37, 72, 86], [0.63, -37, 64, 18], [0.77, -26, 68, 8]),
        wide,
      )
    case 'overhandThrow': {
      if (headOn)
        return lift(
          front,
          arc(
            t,
            [0.13, 13, 121],
            [0.34, 77, 204, 9],
            [0.47, 121, 231, -13],
            [0.59, 108, 124, 8],
            [0.7, 78, 64, -16],
            [0.88, 52, 48, -17],
          ),
          wide,
        )
      // In profile load the arm behind the shoulder before the release.
      // Raising the elbow on the face side hides the whole wind-up.
      const angles = arc(
        t,
        [0, 0, 0],
        [0.17, -40, -86, 4],
        [0.33, -77, -153, -9],
        [0.48, -120, -176, 8],
        [0.59, -209, -229, 20],
        [0.69, -263, -284, -18],
        [0.79, -290, -307, -17],
        [1, -360, -360],
      )
      return { ...lift(front, angles, wide), revolution: -front * angles[0] }
    }
    case 'underhandToss':
      return lift(
        front,
        arc(
          t,
          [0.24, -35, -42, 5],
          [0.36, -26, -35, -13],
          [0.58, 48, 100, -18],
          [0.69, 57, 123, 17],
          [0.8, 44, 101, 9],
        ),
      )
    case 'flexBiceps':
      return lift(side, arc(t, [0.2, 60, 106], [0.4, 78, 177], [0.57, 84, 208, 3], [0.72, 81, 197, 6]))
    case 'crawlStroke': {
      // The unwrapped shoulder passes behind the head once per stroke.
      const angles = arc(
        t,
        [0, 0, 0],
        [0.22, -88, -36, 8],
        [0.37, -157, -86, 19],
        [0.52, -222, -191, 8],
        [0.63, -255, -248, -3],
        [0.8, -290, -330, 4],
        [1, -360, -360],
      )
      return { ...lift(front, angles, wide), revolution: -front * angles[0] }
    }
    case 'reachDown':
      return lift(front, arc(t, [0.22, 43, 42, -7], [0.51, 38, 25, -20], [0.76, 36, 27, -18]))
    case 'pumpFist':
      return lift(
        side,
        arc(
          t,
          [0, 21, 114],
          [0.29, 81, 160, 5],
          [0.4, 94, 163, 14],
          [0.63, 23, 130, -8],
          [0.78, 30, 133, 2],
          [1, 21, 114],
        ),
      )
    case 'pointBehind':
      return lift(back, arc(t, [0.19, 21, 46], [0.45, 61, 108, 16], [0.73, 49, 113, 14]), wide)
    case 'scratchNeck':
    case 'wipeBrow':
      return touch(actor, p, k, id, t, out, front)
    default: {
      // A repeated hold usually has a single target. Include the spine and
      // face angles so a turn of the head also moves the contacting palm.
      const u = p.u
      const key = [id, k, v, u.hip, u.waist, u.chest, u.neck, p.q.turn, p.q.roll].join('/')
      const [pose] = cached(memo, key, () => {
        const { bone } = touch(actor, p, k, id, t, out, front)
        return [{ ...p, u: { ...u, [k]: bone } }]
      })
      return { bone: pose.u[k], overFace: id !== 'handOnHip' && id !== 'foldArm' }
    }
  }
}

export function armMotion(actor: CharacterId, p: RigPose, k: Arm, q: Cue, memo: Memo): RigPose {
  const id = q.id as Gesture
  const count = q.clip.repeat ?? 1
  const w =
    'cyclic' in arms[id]
      ? smooth((q.phase * count) / 0.31) * smooth(((1 - q.phase) * count) / 0.26) * q.power
      : q.weight
  if (!w) return p
  // Hold the follow-through, before the throwing arm returns to the hip.
  const stay = q.clip.hold && q.phase >= 1 - 1 / count
  const t = id === 'overhandThrow' && stay ? Math.min(q.t, 0.73) : q.t
  const { bone: target, overFace, revolution, route } = aim(actor, p, k, id, t, memo)
  const base = p.u[k]
  const bone = blendBone(base, target, unit(w))
  if (route !== undefined)
    bone.swing = wrap(base.swing + unit(w) * (route + wrap(target.swing - base.swing - route)))
  // A full stroke must cross 180° without reversing direction. Its strength
  // controls the elbow, wrist and projection while the shoulder completes the turn.
  if (revolution !== undefined)
    bone.swing = wrap(base.swing + revolution + unit(w) * wrap(target.swing - base.swing - revolution))
  if (p.u.fingers?.[k]?.prop)
    bone.roll = wrap(base.swing + base.fold + base.roll - bone.swing - bone.fold)
  const opt = { ...p.opt }
  if (w > 0.04) {
    const v = p.view
    const far = (v > 0 && v < 4 && k === 'ra') || (v > 4 && k === 'la')
    const front = !far && (v <= 2 || v >= 6)
    bone.layer = front ? 'over' : 'far'
    opt.layers = { ...(opt.layers || {}), [k]: front ? 'front' : 'back' }
    opt.front = { ...(opt.front || {}), [k]: front }
    opt.behind = { ...(opt.behind || {}), [k]: !front }
    opt.overFace = { ...(opt.overFace || {}), [k]: front && !!overFace }
  }
  return { ...p, opt, u: { ...p.u, [k]: bone } }
}
