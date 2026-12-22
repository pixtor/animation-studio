import type { HandConfig, RigBone, RigPose } from '../types'
import type { MotionTrack, MotionId } from './motions.mjs'
import { clamp } from '../../core/model'

export const smooth = (t: number) => {
  const u = clamp(t, 0, 1)
  return u * u * (3 - 2 * u)
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const unit = (t: number) => clamp(t, 0, 1)
export const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180
export const lerpAngle = (a: number, b: number, t: number) => wrap(a + wrap(b - a) * t)
export const warn = (notes: string[], msg: string) => {
  if (!notes.includes(msg)) notes.push(msg)
}
export type Cue = {
  clip: MotionTrack
  id: MotionId
  t: number
  weight: number
  power: number
  direction: 1 | -1
  phase: number
  notes: string[]
}
export type Arm = 'ra' | 'la'
export type Memo = Map<string, RigPose[]>
export function cached(m: Memo, key: string, load: () => RigPose[]) {
  if (!m.has(key)) m.set(key, load())
  return m.get(key)!
}
export const sin = (t: number) => Math.sin(Math.PI * t)
export const cycleWeight = (t: number) => smooth(t / 0.14) * smooth((1 - t) / 0.14)
export function blendBone(base: RigBone, target: RigBone, f: number) {
  // Pins own the support, the chain owns its local rotations. Never
  // interpolate a bent elbow through the other side of a 180° arc.
  return {
    ...base,
    swing: lerpAngle(base.swing, target.swing, f),
    fold: mix(base.fold, target.fold, f),
    roll: lerpAngle(base.roll, target.roll, f),
    lenA: mix(base.lenA ?? 1, target.lenA ?? 1, unit(f)),
    lenB: mix(base.lenB ?? 1, target.lenB ?? 1, unit(f)),
  }
}
export const direction = (v: number, k: Arm) =>
  v === 0 || v === 4 ? (k === 'ra' ? -1 : 1) * (v === 4 ? -1 : 1) : v < 4 ? -1 : 1
export function blendDigits(a: HandConfig, b: HandConfig, t: number) {
  const blend = (v: number[], w: number[]) => v.map((x, i) => Math.round(mix(x, w[i], t)))
  return {
    ...a,
    p: t < 0.5 ? a.p : b.p,
    v: t < 0.28 ? a.v : b.v,
    b: blend(a.b, b.b),
    a: blend(a.a, b.a),
    j: a.j.map((row, i) => blend(row, b.j[i])),
    s: Math.round(mix(a.s, b.s, t)),
  }
}
