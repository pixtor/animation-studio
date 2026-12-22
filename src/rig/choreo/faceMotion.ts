import type { RigPose } from '../types'
import { clamp } from '../../core/model'
import { mix, smooth, unit, type Cue } from './motionMath'

// The head turns in twelve drawings. Use their actual angles to avoid a
// 135-degree twist when a tilt starts in a rear three-quarter view.
const yaw = [0, -22.5, -45, -67.5, -90, -135, 180, 135, 90, 67.5, 45, 22.5]
const neutralTurn = [0, 2, 4, 5, 6, 7, 8, 10]
const distance = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)
function turned(p: RigPose, steps: number) {
  const base = yaw[neutralTurn[p.view]]
  const target = yaw[p.q.turn] + steps * 22.5
  const limit = Math.max(90, distance(base, yaw[p.q.turn]))
  return yaw.reduce(
    (best, a, i) =>
      distance(base, a) <= limit && distance(target, a) < distance(target, yaw[best]) ? i : best,
    p.q.turn,
  )
}

export function faceMotion(p: RigPose, c: Cue): RigPose {
  const { id, t, weight: w, power, direction: d } = c
  if (!w) return p
  const q = { ...p.q }
  const pct = (v: number) => clamp(v, -100, 100)
  const shift = (from: number, to: number) => pct(mix(from, to, w))
  const ramp = (a: number, b: number) => smooth((t - a) / (b - a))
  const pulse = (a: number, b: number, end: number) => ramp(a, b) * (1 - ramp(b, end))
  const forward = q.turn === 0 || q.turn === 6 ? 0 : q.turn < 6 ? -1 : 1
  let neck = p.u.neck
  // Roll is local to the neck. Counter-rotate when the ear translates.
  function head(pitch: number, roll = 0, turn = 0, lean = 0, f = w) {
    q.pitch = pct(q.pitch + pitch * f)
    neck = clamp(neck + lean * f, -55, 55)
    q.roll = clamp(q.roll + roll * f - (neck - p.u.neck), -35, 35)
    if (turn) q.turn = turned(p, turn * f)
  }
  function gaze(x: number, y: number, focus = 0, size = 0) {
    q.gazeX = shift(q.gazeX, x)
    q.gazeY = shift(q.gazeY, y)
    q.converge = clamp(shift(q.converge, focus), -80, 80)
    q.pupil = clamp(shift(q.pupil, size), -65, 80)
  }
  function lids(left: number, right = left, style = 0) {
    q.blinkL = shift(q.blinkL, left)
    q.blinkR = shift(q.blinkR, right)
    if (w > 0.45) q.look = style
  }
  // For sided clips the leading value belongs to the actor's chosen side.
  function brows(lead: number, other: number, tilt: number, opposite: number, curve: number, shape = 0) {
    if (w > 0.35) q.brow = shape
    q.browR = shift(q.browR, d > 0 ? lead : other)
    q.browL = shift(q.browL, d > 0 ? other : lead)
    q.tiltR = shift(q.tiltR, d > 0 ? tilt : opposite)
    q.tiltL = shift(q.tiltL, d > 0 ? opposite : tilt)
    q.arch = shift(q.arch, curve)
  }
  function mouth(shape: number, jaw: number, smile: number, width: number, cheeks = 0, smirk = 0) {
    if (w > 0.35) {
      q.mouth = shape
      q.teeth = shape !== 5 && shape !== 4
      q.tongue = shape === 7 || shape === 17 || shape === 2
    }
    q.jaw = clamp(shift(q.jaw, jaw), 0, 100)
    q.smile = shift(q.smile, smile)
    q.smirk = shift(q.smirk, smirk)
    q.wide = shift(q.wide, width)
    q.cheeks = shift(q.cheeks, cheeks)
  }
  switch (id) {
    case 'ponderNod':
      head(12 + 49 * pulse(0.38, 0.62, 0.9), -9 * (1 - ramp(0.4, 0.8)))
      break
    case 'recoilHead': {
      const snap = pulse(0.03, 0.24, 0.68) - 0.23 * pulse(0.53, 0.73, 1)
      head(-74, -forward * 10, 0, -forward * 14, power * snap)
      break
    }
    case 'micLean':
      head(42, 12 * d, d, 18 * d)
      break
    case 'listenTilt':
      head(-8, d * 16, -d, 9 * d)
      break
    case 'chinUp':
      head(-68, -forward * 5)
      break
    case 'chinDown':
      head(72, forward * 6)
      break
    case 'doubleTake': {
      const second = ramp(0.43, 0.58)
      head(-32 * second, d * (5 - 10 * second), d * (2 * pulse(0.04, 0.23, 0.47) + 3 * second))
      break
    }
    case 'laughToss':
      head(-80 + 40 * pulse(0.3, 0.42, 0.55) + 31 * pulse(0.56, 0.68, 0.82), 9, 0, -7 * forward)
      break
    case 'overShoulder':
      head(-27, d * 8, d * 4, -5 * d)
      break
    case 'scanRoom':
      head(15, d * 4, d * 3 * (1 - ramp(0.24, 0.43) - ramp(0.55, 0.74)))
      break
    case 'doubtRock':
      head(25, d * 15 * Math.sin(4 * Math.PI * t), 0, 3 * d)
      break
    case 'neckCircle': {
      const arc = Math.PI * ramp(0.13, 0.87)
      head(67 * Math.sin(arc), -d * 22 * Math.cos(arc), -d * Math.cos(arc))
      break
    }
    case 'duckHead':
      head(94, 12 * forward, 0, 10 * forward, power * ramp(0.03, 0.22) * (1 - ramp(0.42, 0.99)))
      break
    case 'beatHead':
      head(
        60 * pulse(0, 0.27, 0.46) - 40 * pulse(0.43, 0.55, 0.69) + 28 * pulse(0.61, 0.76, 1),
        3,
        0,
        0,
        power,
      )
      break
    case 'dodgeHead':
      head(-18, 6 * d, 0, d * 22, power * pulse(0.03, 0.32, 1))
      break
    case 'dozeOff':
      head(
        86 * pulse(0.08, 0.65, 0.82) - 37 * pulse(0.76, 0.85, 1),
        14 * pulse(0.12, 0.6, 0.81),
        0,
        0,
        power,
      )
      break
    case 'lostGaze':
      gaze(
        -51 + 96 * ramp(0.28, 0.38) - 42 * ramp(0.51, 0.62),
        10 + 17 * pulse(0.21, 0.41, 0.62),
        -12,
        -42,
      )
      break
    case 'crossEyes':
      gaze(0, 63, 80 * ramp(0.13, 0.43), -34 * ramp(0.27, 0.52))
      break
    case 'phoneRead':
      gaze(
        -43 + 81 * ramp(0.18, 0.42) - 81 * ramp(0.44, 0.51) + 68 * ramp(0.56, 0.8),
        68 + 9 * ramp(0.42, 0.5),
        28,
      )
      break
    case 'lookUp':
      gaze(0, -91)
      break
    case 'lookDown':
      gaze(0, 88)
      break
    case 'eyeRoll':
      gaze(d * 78 * (1 - 2 * ramp(0.28, 0.75)), -94 * pulse(0.16, 0.51, 0.86))
      break
    case 'watchFly':
      gaze(d * 88 * (2 * ramp(0.12, 0.87) - 1), 65 - 145 * pulse(0.13, 0.43, 0.85))
      break
    case 'checkTime':
      gaze(d * 58, 79, 31, -13)
      break
    case 'heavyLids':
      lids(-15 + 79 * ramp(0.12, 0.58))
      break
    case 'squeezeEyes':
      lids(100, 100, 10)
      break
    case 'wink':
      lids(d < 0 ? 100 : 14, d > 0 ? 100 : 14)
      break
    case 'eyesWide':
      lids(47 - 144 * ramp(0.16, 0.38))
      break
    case 'laughEyes': {
      const closed = 100 - 24 * pulse(0.41, 0.5, 0.61)
      lids(closed, closed, 15)
      break
    }
    case 'flutterLids':
      lids(100 - 79 * pulse(0.33, 0.51, 0.68))
      break
    case 'oneBrow':
      brows(68, -19, -22, 14, 24)
      break
    case 'angryBrows':
      brows(-15, -15, 21, 21, -12, 1)
      break
    case 'griefBrows':
      brows(8, 8, -17, -17, -15, 6)
      break
    case 'confusedBrows': {
      const change = ramp(0.31, 0.6)
      brows(48 - 63 * change, 48 - 15 * change, 48 * change, -52 * change, 38 - 60 * change)
      break
    }
    case 'browWave': {
      const travel = ramp(0.32, 0.68)
      brows(71 - 81 * travel, -10 + 81 * travel, -22 * travel, 22 - 22 * travel, 12)
      break
    }
    case 'browFlash': {
      const flash = pulse(0.02, 0.31, 0.61)
      brows(80 * flash - 13, 80 * flash - 13, 0, 0, 65 * flash - 30)
      break
    }
    case 'sternBrows':
      brows(-48, -48, 10, 10, -18, 3)
      break
    case 'pleadBrows':
      brows(39, 39, -40, -40, 63)
      break
    case 'chuckle':
      mouth(17, 87 - 48 * pulse(0.25, 0.37, 0.5) - 41 * pulse(0.5, 0.63, 0.77), 39, 33, 49)
      break
    case 'smirk':
      mouth(0, 0, 22, 10, 11, -d * 88)
      break
    case 'snarl':
      mouth(11, 21, -39, 55, -11)
      break
    case 'shout':
      mouth(2, 99, -18, 42, -19)
      break
    case 'hesitate': {
      const close = ramp(0.34, 0.55)
      mouth(close < 0.55 ? 3 : 13, 23 * (1 - close), -22 * close, -25, -14, 44 * close)
      break
    }
    case 'tongueOut':
      mouth(7, 65, 21, 24)
      break
    case 'pout':
      mouth(5, 14, -49, -32, 41)
      break
    case 'suppressLaugh':
      mouth(16, 0, 25, -17, 63)
      break
    case 'whistle':
      mouth(5, 32, 8, -57, -54)
      break
    case 'yawn':
      mouth(4, 44 + 55 * pulse(0.13, 0.55, 0.89), -18, 40 - 70 * ramp(0.57, 0.84))
      break
    case 'quiverLip': {
      const tremor = Math.sin(8 * Math.PI * t)
      mouth(15, 4 + 3 * tremor, -52 + 22 * tremor, 9, 0, 13 * tremor)
      break
    }
    case 'grin':
      // The wide vowel exposes teeth on all seven rigs. The smile preset
      // leaves a dark gap in the bearded and broad-jawed drawings.
      mouth(3, 32, 55, 50, 33)
      break
    case 'sigh': {
      const release = ramp(0.3, 0.63)
      mouth(release < 0.45 ? 2 : 4, 51 - 22 * release, -18, 4 - 44 * release, 24 * release)
      break
    }
    default:
      throw Error('Неизвестное движение лица ' + id)
  }
  const u = neck === p.u.neck && q.roll === p.q.roll ? p.u : { ...p.u, neck, head: q.roll }
  return { ...p, q, u }
}
