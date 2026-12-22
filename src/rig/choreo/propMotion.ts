import { drinkAnchors, hand, kinematics, neutral, projectBone, resolve, setHand } from '../index'
import type { CharacterId, RigPoint, RigPose } from '../types'
import { facePoint } from './body.mjs'
import { blendBone, cached, direction, mix, smooth, unit, wrap } from './motionMath'
import type { Arm, Cue, Memo } from './motionMath'
import props from './propMotions.json'

type Gesture = keyof typeof props
const rad = Math.PI / 180
const distance = (a: RigPoint, b: RigPoint) => Math.hypot(a[0] - b[0], a[1] - b[1])
const angle = (a: RigPoint, b: RigPoint) => Math.atan2(b[1] - a[1], b[0] - a[0]) / rad

// Object drawings share the hand's coordinate system. Calibrate once using
// the actual wrist-to-socket length of the character's cylindrical grip.
const scales = new Map<CharacterId, number>()
function handScale(actor: CharacterId, p: RigPose, k: Arm) {
  const known = scales.get(actor)
  if (known) return known
  const h = resolve(actor, setHand(actor, p, k, { prop: 18, v: 2 })).hands[k]!
  const scale = distance(h.wrist, h.socket) / 43
  scales.set(actor, scale)
  return scale
}

function wristAt(target: RigPoint, offset: RigPoint, turn: number): RigPoint {
  const c = Math.cos(turn * rad),
    s = Math.sin(turn * rad)
  return [target[0] - c * offset[0] + s * offset[1], target[1] - s * offset[0] - c * offset[1]]
}

// Set the same grip projection on the first frame and on the way back.
// The caller only supplies an empty, unpinned hand for automatic pickup.
export function prepareProp(actor: CharacterId, p: RigPose, k: Arm, id: string): RigPose {
  if (!Object.hasOwn(props, id)) return p
  const { prop } = props[id as Gesture]
  const v = p.view
  const side = k === 'ra' ? -1 : 1
  const d = direction(v, k)
  const facing = v === 0 || v === 4 ? -d : d
  const profile = v === 2 || v === 6
  const near = v < 4 ? k === 'la' : k === 'ra'
  let dir = d
  switch (id) {
    case 'micSpeak':
    case 'phoneCheck':
    case 'phoneType':
    case 'cameraAim':
    case 'smellRose':
    case 'consultNotes':
    case 'drawWallet':
      dir = facing
      break
    case 'phoneCall':
      dir = profile ? d : -side
      break
    case 'showScreen':
    case 'tokenLift':
      dir = side
      break
  }
  let view = dir === side ? 4 : 2
  if (prop === 2 || prop === 28) view = dir === side ? 5 : 1
  if (prop === 2 && profile) view = near ? 3 : 7
  const grip = hand(actor, setHand(actor, p, k, { prop, v: view }), k)
  const u = { ...p.u, fingers: { ...p.u.fingers, [k]: grip } }
  // Keep open drinks and the ball upright while waiting. The remaining
  // objects can hang by the thigh without changing the original arm.
  if (prop !== 3 && prop !== 4 && prop !== 24) return { ...p, u }
  const held = projectBone(actor, p, k, 90 - d * 4, 90 - d * 72, -d * 90, 1, 0.84)
  u[k] = held.u[k]
  if (actor === 'emil') u[k].roll = wrap(u[k].roll - d * 90 - kinematics(actor, held).limbs[k].thetaEnd)
  return depth({ ...p, u }, k, v === 0 || (v !== 4 && near), false)
}

function depth(p: RigPose, k: Arm, visible: boolean, overFace: boolean) {
  const opt = { ...p.opt }
  const bone = { ...p.u[k], layer: visible ? 'over' : 'far' }
  opt.layers = { ...(opt.layers || {}), [k]: visible ? 'front' : 'back' }
  opt.front = { ...(opt.front || {}), [k]: visible }
  opt.behind = { ...(opt.behind || {}), [k]: !visible }
  opt.overFace = { ...(opt.overFace || {}), [k]: visible && overFace }
  return { ...p, opt, u: { ...p.u, [k]: bone } }
}

export function propMotion(actor: CharacterId, p: RigPose, k: Arm, q: Cue, memo: Memo): RigPose {
  const id = q.id as Gesture
  const { t } = q
  const reachesFace = ['micSpeak', 'smellRose', 'phoneCall', 'bottleSip', 'cameraAim'].includes(id)
  const stay = q.clip.hold && q.phase >= 1 - 1 / (q.clip.repeat ?? 1)
  const w = unit(
    reachesFace ? q.power * smooth(t / 0.38) * (stay ? 1 : smooth((1 - t) / 0.38)) : q.weight,
  )
  if (!w) return p
  const v = p.view,
    side = k === 'ra' ? -1 : 1
  const d = direction(v, k)
  const front = v === 0,
    rear = v === 4
  const near = v < 4 ? k === 'la' : k === 'ra'
  const facing = front || rear ? -d : d
  const visible = front || (!rear && near)
  const profile = v === 2 || v === 6
  const lift = (a: number, b: number) => smooth((t - a) / (b - a))
  const pulse = (a: number, b: number, end: number) => lift(a, b) * (1 - lift(b, end))
  const wave = (cycles: number) => Math.sin(Math.PI * 2 * cycles * t)
  let h = hand(actor, p, k)
  if (h.prop !== props[id].prop) return p
  // With the back of the hand visible the palm points across the torso.
  // In the other projection it points away. Keep the prop vertical in both.
  let overFace = false
  let rotation = 0
  function grip(dir: number, tilt = 0, view = dir === side ? 4 : 2) {
    h = { ...h, v: view }
    rotation = -dir * 90 + tilt
  }
  function pose(a: number, b: number, turn: number, upper = 1, lower = 1) {
    return projectBone(actor, p, k, a, b, turn, upper, lower).u[k]
  }
  // Elevations start at the hanging arm. The prop's pitch is independent
  // from both bones, e.g. a cup remains vertical as the elbow opens.
  function raise(upper: number, lower: number, tilt = 0, span = 1, dir = d, view?: number) {
    grip(dir, tilt * dir, view)
    return pose(90 - dir * upper, 90 - dir * lower, rotation, 1, span)
  }
  function contact() {
    const { body, limbs } = kinematics(actor, p)
    const [rest] = cached(memo, 'propRest' + actor + v, () => [neutral(actor, v)])
    const link = kinematics(actor, rest).limbs[k],
      s = limbs[k].s
    const a = distance(link.s, link.e),
      b = distance(link.e, link.w)
    const mark = (name: Parameters<typeof facePoint>[4]) => facePoint(actor, p, body.head, side, name)
    let wrist: RigPoint
    let elbow = d
    overFace = true
    if (id === 'bottleSip') {
      grip(d)
      const gripPose = { ...p, u: { ...p.u, fingers: { ...p.u.fingers, [k]: h } } }
      const anchors = drinkAnchors(actor, gripPose, k)
      const mouth = anchors.mouth ?? mark('mouth')
      // Broad heads and short forearms need a shallower approach. Find the
      // steepest reachable inclination before starting the sip.
      let peak = 101
      while (
        peak > 48 &&
        distance(s, wristAt(mouth, anchors.offset, anchors.upright - d * peak)) > a + b - 1
      )
        peak--
      rotation = anchors.upright - d * (peak - 19 + 19 * pulse(0.33, 0.51, 0.71))
      wrist = wristAt(mouth, anchors.offset, rotation)
    } else {
      const scale = handScale(actor, p, k)
      let point: RigPoint
      let offset: RigPoint
      switch (id) {
        case 'micSpeak': {
          const lips = mark('mouth')
          point = [lips[0] + d * (front ? 26 : 51), lips[1] + 35]
          grip(facing, facing * (front || rear ? 53 : near ? 18 : 32))
          offset = [facing * 46, -87]
          break
        }
        case 'phoneCall': {
          const ear = mark('ear')
          point = [ear[0] + (profile ? 0 : side * 14), ear[1] + 9]
          const dir = profile ? d : -side
          grip(dir, -dir * 25)
          offset = [dir * 52, -58]
          elbow = front || rear ? d : -side
          break
        }
        case 'cameraAim': {
          const eye = mark('temple')
          const click = pulse(0.49, 0.54, 0.61)
          point = [eye[0] + (front ? 0 : d * 44), eye[1] + 4 * click]
          grip(facing, facing * (2 * click - 5 * (1 - lift(0.21, 0.41))))
          offset = [facing * 57, -120]
          break
        }
        default: {
          const nose = mark('nose')
          point = [nose[0] + d * (front ? 24 : 42), nose[1] + 31 + 8 * pulse(0.52, 0.61, 0.7)]
          grip(facing, facing * (front ? 21 : profile ? -12 : 8))
          offset = [facing * 92, -143]
        }
      }
      const palm = h.v === 2 ? -side : side
      wrist = wristAt(point, [offset[0] * scale, offset[1] * scale], rotation + palm * 90)
    }
    const span = distance(s, wrist)
    // Shorten the projected lengths for a wrist close to the shoulder.
    // This keeps the elbow from folding right through a sleeve.
    const minimum = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(152 * rad))
    const length = Math.min(1, Math.max(0.68, span / minimum))
    const r = Math.min(a + b, Math.max(minimum * length, span))
    const axis = angle(s, wrist)
    if (r !== span) wrist = [s[0] + r * Math.cos(axis * rad), s[1] + r * Math.sin(axis * rad)]
    const bend =
      Math.acos(
        Math.max(-1, Math.min(1, ((a * a - b * b) * length * length + r * r) / (2 * r * a * length))),
      ) / rad
    const upper = axis + elbow * bend
    const middle: RigPoint = [
      s[0] + a * length * Math.cos(upper * rad),
      s[1] + a * length * Math.sin(upper * rad),
    ]
    const goal = pose(upper, angle(middle, wrist), rotation, length, length)
    // The original Emil artwork has a small per-view cuff offset from
    // the mathematical end angle. Correct it at the contact, not the face.
    if (actor === 'emil') {
      const actual = kinematics(actor, { ...p, u: { ...p.u, [k]: goal } }).limbs[k].thetaEnd
      goal.roll = wrap(goal.roll + rotation - actual)
    }
    return goal
  }
  function target() {
    switch (id) {
      case 'micSpeak':
      case 'phoneCall':
      case 'cameraAim':
      case 'smellRose':
      case 'bottleSip':
        return contact()
      case 'passMic': {
        const give = lift(0.2, 0.52)
        return raise(17 + 45 * give, 133 - 34 * give, 10 + 43 * give, 0.92)
      }
      case 'mugToast': {
        const salute = pulse(0.28, 0.5, 0.75)
        return raise(36 + 21 * salute, 119 + 18 * salute, 4 * salute, 0.86)
      }
      case 'phoneCheck': {
        const read = lift(0.23, 0.48)
        return raise(9 + 15 * read, 112 + 34 * read, -21 * read, 0.86, facing)
      }
      case 'phoneType': {
        const tap = pulse(0.28, 0.35, 0.42) + pulse(0.44, 0.51, 0.58) + pulse(0.6, 0.68, 0.75)
        const goal = raise(14, 124 + 3 * tap, -8 + 3 * tap, 0.82, facing)
        const b = h.b.slice(),
          j = h.j.slice()
        b[4] = Math.round(mix(b[4], 21 + 58 * tap, w))
        j[4] = j[4].map((x, i) => Math.round(mix(x, [-10, 9, 16][i] * tap, w)))
        h = { ...h, b, j }
        return goal
      }
      case 'showScreen': {
        const present = lift(0.28, 0.56)
        const across = side !== d
        grip(side, side * (across ? -56 + 17 * present : -34 + 36 * present), present > 0.55 ? 5 : 4)
        return pose(
          90 - d * (27 + 41 * present),
          90 - d * (146 - (across ? 12 : 31) * present),
          rotation,
          1,
          0.75 + 0.18 * present,
        )
      }
      case 'drawWallet': {
        const pull = lift(0.24, 0.58)
        return raise(-8 + 18 * pull, 18 + 99 * pull, -23 + 19 * pull, 0.74, facing)
      }
      case 'offerCash': {
        const offer = lift(0.23, 0.53)
        return raise(14 + 29 * offer, 96 - 5 * offer, 12 + 61 * offer, 0.79 + 0.21 * offer)
      }
      case 'tokenLift': {
        const turn = pulse(0.35, 0.54, 0.74)
        return raise(57, 151 + 8 * turn, -68 + 15 * turn, 0.89, d, turn > 0.53 ? 5 : 4)
      }
      case 'flashlightSweep': {
        const scan = pulse(0.24, 0.44, 0.74)
        return raise(43 - 14 * scan, 105 - 23 * scan, 69 + 37 * scan, 0.92)
      }
      case 'consultNotes': {
        const read = lift(0.23, 0.58)
        return raise(3 + 17 * read, 87 + 14 * read, -16 + 12 * read, 0.88, facing)
      }
      case 'dumbbellCue': {
        const beat = pulse(0.21, 0.33, 0.45) + pulse(0.47, 0.61, 0.74)
        return raise(
          25 + 23 * beat,
          161 - 13 * beat,
          -42 + 18 * beat,
          0.88,
          d,
          profile ? (near ? 3 : 7) : d === side ? 5 : 1,
        )
      }
      case 'racketSwing': {
        const swing = lift(0.27, 0.58),
          finish = lift(0.57, 0.82)
        return raise(
          29 + 51 * swing - 27 * finish,
          161 - 60 * swing - 27 * finish,
          -19 + 68 * swing + 22 * finish,
          0.97,
          d,
          d === side ? 5 : 1,
        )
      }
      case 'jingleKeys':
        return raise(54, 112 + 6 * wave(4), 13 * wave(4) + 8 * wave(3), 0.94)
      case 'sketchAir': {
        const line = lift(0.51, 0.73)
        return raise(
          39 + 11 * wave(2) + 19 * line,
          112 + 14 * pulse(0.24, 0.36, 0.53) - 8 * line,
          37 + 10 * wave(2) + 13 * line,
          0.9,
        )
      }
      case 'spinBall':
        return raise(39 + 9 * wave(2), 99 + 12 * Math.cos(4 * Math.PI * t), 9 * wave(2), 0.93)
    }
  }
  const goal = target()
  const bone = blendBone(p.u[k], goal, w)
  // Fold first when bringing an item close to the head. Otherwise the
  // straight forearm sweeps through a much wider arc than the final reach.
  if (overFace) {
    bone.fold = mix(p.u[k].fold, goal.fold, 1 - (1 - w) ** 1.65)
    bone.swing = blendBone(p.u[k], goal, w ** 1.4).swing
  }
  // Resolve local roll after blending both links. Interpolating three
  // separately wrapped angles can send the glass through a full revolution.
  const start = p.u[k]
  const pitch = wrap(start.roll + start.swing + start.fold - goal.roll - goal.swing - goal.fold)
  bone.roll = wrap(goal.roll + goal.swing + goal.fold + pitch * (1 - w) - bone.swing - bone.fold)
  return depth(
    { ...p, u: { ...p.u, [k]: bone, fingers: { ...p.u.fingers, [k]: h } } },
    k,
    visible,
    overFace,
  )
}
