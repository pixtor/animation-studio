import { clamp } from '../../core/model'
import type { RigPose } from '../types'
import { sin, smooth, type Cue } from './motionMath'
import type catalog from './torsoMotions.json'

// A pre-existing pose can exceed the drag limits of the on-screen handles.
// In that case preserve its angle and allow motion back towards neutral.
const bend = (angle: number, delta: number, limit: number) =>
  clamp(angle + delta, Math.min(angle, -limit), Math.max(angle, limit))

export function torsoMotion(p: RigPose, q: Cue): RigPose {
  const { t, direction, weight, power } = q
  const ramp = (a: number, b: number) => smooth((t - a) / (b - a))
  const beat = (a: number, b: number, c: number) => ramp(a, b) * (1 - ramp(b, c))
  // Forward is a projected direction in the six oblique/profile views.
  // In the two straight-on views use mirrored silhouettes for reactions.
  const facing = p.view > 0 && p.view <= 4 ? -1 : 1
  const react = facing * power
  // All three angles are local. Opposing waist and chest rotation translates
  // the shoulders. Cancelling their sum at the neck keeps the gaze level.
  // The hip is the parent of both legs, so it must remain untouched.
  function curve(waist: number, chest: number, neck: number, f: number) {
    if (!f) return p
    const u = p.u
    return {
      ...p,
      u: {
        ...u,
        waist: bend(u.waist, waist * f, 39),
        chest: bend(u.chest, chest * f, 24),
        neck: bend(u.neck, neck * f, 25),
      },
    }
  }
  switch (q.id as keyof typeof catalog) {
    case 'leanIn': {
      const reach = ramp(0.1, 0.43)
      const waist = 9 + 11 * reach,
        chest = 4 - 13 * reach
      return curve(waist, chest, -waist - chest, direction * weight)
    }
    case 'slouch':
      return curve(
        -6 * ramp(0.3, 0.72),
        17 * ramp(0.12, 0.55),
        14 - 6 * ramp(0.48, 0.72),
        facing * weight,
      )
    case 'laughBack': {
      const inhale = beat(0, 0.13, 0.29)
      const throwBack = ramp(0.1, 0.31) * (1 - ramp(0.78, 1))
      const bounce = beat(0.28, 0.44, 0.58) + 0.78 * beat(0.58, 0.71, 0.83)
      return curve(
        4 * inhale - 10 * throwBack,
        6 * inhale - 12 * throwBack + 14 * bounce,
        -6 * throwBack + 9 * bounce,
        react,
      )
    }
    case 'shoulderLift': {
      // Positive chest rotation raises the shoulder on screen left.
      const shrug = 1 + 0.22 * beat(0.18, 0.34, 0.57)
      // In profile the shoulder sockets overlap. Lead with the ribcage
      // instead of relying on the small visible change in shoulder height.
      if (p.view === 2 || p.view === 6) return curve(12, -14, 2, direction * weight * shrug)
      return curve(7, -16, 9, direction * weight * shrug)
    }
    case 'startle': {
      const shock = beat(0.01, 0.18, 0.41)
      const recoil = beat(0.23, 0.45, 0.73) - 0.28 * beat(0.52, 0.72, 0.98)
      return curve(-4 * shock + 6 * recoil, -16 * shock - 3 * recoil, 21 * shock - 8 * recoil, react)
    }
    case 'brace': {
      const effort = ramp(0.23, 0.49)
      return curve(-4 + 19 * effort, -9 + 12 * effort, 10 - 26 * effort, facing * weight)
    }
    case 'catchBreath': {
      const stoop = ramp(0, 0.27) * (1 - ramp(0.81, 1))
      const inhale = beat(0.27, 0.42, 0.55) + 0.84 * beat(0.58, 0.72, 0.86)
      if (p.view === 0 || p.view === 4)
        return curve(-3 * stoop, 14 * stoop - 11 * inhale, 8 * stoop - 3 * inhale, react)
      return curve(14 * stoop, 11 * stoop - 12 * inhale, 8 * stoop - 3 * inhale, react)
    }
    case 'bow': {
      const drop = ramp(0.14, 0.46)
      return curve(21 + 3 * drop, 8 * drop, 7 * ramp(0.26, 0.56), direction * weight)
    }
    case 'sideStretch': {
      const reach = ramp(0.12, 0.48),
        farther = beat(0.53, 0.69, 0.88)
      return curve(10 * reach, -4 + 19 * reach + 4 * farther, -12 * reach, direction * weight)
    }
    case 'shiver': {
      const tighten = ramp(0, 0.19) * (1 - ramp(0.8, 1))
      const tremor = sin(6 * t + 0.24)
      return curve(-2 - 1.2 * tremor, 8 + 5 * tremor, 5 - 5 * sin(6 * t - 0.17), react * tighten)
    }
    case 'bodyWave': {
      const ease = ramp(0, 0.18) * (1 - ramp(0.82, 1))
      return curve(
        11 * sin(2 * t),
        14 * sin(2 * t - 0.38),
        10 * sin(2 * t - 0.72),
        direction * power * ease,
      )
    }
    case 'dodge': {
      const feint = beat(0, 0.19, 0.36)
      const slip = ramp(0.2, 0.44) * (1 - ramp(0.6, 0.9))
      const recover = beat(0.76, 0.87, 1)
      return curve(
        -7 * feint + 28 * slip - 4 * recover,
        3 * feint - 10 * slip,
        6 * feint - 17 * slip,
        direction * power,
      )
    }
  }
}
