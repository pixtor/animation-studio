import { kinematics } from '../index'
import type { CharacterId, RigPose } from '../types'
import { smooth, unit, sin, warn } from './motionMath'
import type { Cue, Memo } from './motionMath'
import type catalog from './legMotions.json'
import { motionInfo } from './motions.mjs'

type Leg = 'll' | 'rl'
type Motion = keyof typeof catalog
type Offset = { x: number; lift: number }
const legs = ['rl', 'll'] as const

// Coordinates relative to the starting ankle, in units of standing leg height.
// The two feet have separate contact intervals. Moving the pelvis alone never
// translates a planted shoe.
function path(id: Motion, v: number, q: Cue) {
  const { t } = q
  const axial = v === 0 || v === 4
  const profile = v === 2 || v === 6
  const forward = v < 4 ? -1 : 1
  const outward = (k: Leg) => (k === 'rl' ? -1 : 1) * (v >= 3 && v <= 5 ? -1 : 1)
  const active: Leg = q.clip.side === 'left' ? 'll' : 'rl'
  const other: Leg = active === 'll' ? 'rl' : 'll'
  const side = outward(active)
  const ahead = axial ? side * 0.31 : forward * (profile ? 1 : 0.8)
  const behind = axial ? side * 0.32 : -ahead
  const spread = profile ? 0.66 : 1
  const feet: Record<Leg, Offset> = { rl: { x: 0, lift: 0 }, ll: { x: 0, lift: 0 } }
  let dx = 0,
    dy = 0
  const stay = q.clip.hold && !motionInfo[id].cyclic && q.phase >= 1 - 1 / (q.clip.repeat ?? 1)
  const ramp = (a: number, b: number) => smooth((t - a) / (b - a))
  const pulse = (a: number, b: number, c: number, d: number) => ramp(a, b) * (1 - ramp(c, d))
  const hold = (a: number, b: number, c: number, d: number) => ramp(a, b) * (stay ? 1 : 1 - ramp(c, d))
  const arch = (progress: number) => sin(progress) ** 2
  function step(k: Leg, length: number, progress: number, height: number) {
    feet[k] = { x: length * progress, lift: height * arch(progress) }
  }
  const balance = axial ? 0.145 : profile ? 0.015 : 0.105
  const load = hold(0, 0.24, 0.8, 1)
  switch (id) {
    case 'lowCrouch': {
      const sit = hold(0.05, 0.46, 0.59, 0.98)
      dx = axial ? 0 : -ahead * 0.26 * sit
      dy = 0.53 * sit + 0.032 * pulse(0.23, 0.41, 0.42, 0.55)
      break
    }
    case 'kneeLift': {
      const up = hold(0.13, 0.41, 0.65, 0.88)
      dx = -side * balance * load
      dy = 0.032 * load + 0.045 * pulse(0.02, 0.14, 0.15, 0.29)
      feet[active] = { x: ahead * 0.24 * up, lift: 0.39 * up }
      break
    }
    case 'lunge': {
      const press = hold(0.22, 0.49, 0.59, 0.8)
      step(active, 0.61 * ahead, hold(0.05, 0.35, 0.7, 0.95), 0.12)
      dx = 0.39 * ahead * press
      dy = 0.29 * press + 0.075 * load
      break
    }
    case 'stepBack': {
      const recoil = hold(0.05, 0.27, 0.54, 0.88)
      step(active, 0.47 * behind, hold(0.02, 0.22, 0.69, 0.97), 0.106)
      dx = behind * (0.29 * recoil + 0.08 * pulse(0.11, 0.29, 0.3, 0.44))
      dy = 0.108 * recoil + 0.111 * pulse(0.14, 0.28, 0.29, 0.47)
      break
    }
    case 'sideStep': {
      const d = q.direction
      const lead = outward('rl') === d ? 'rl' : 'll'
      const length = 0.41 * d * spread
      step(lead, length, hold(0.02, 0.25, 0.78, 0.99), 0.1)
      step(lead === 'rl' ? 'll' : 'rl', length, hold(0.25, 0.48, 0.54, 0.78), 0.075)
      dx = length * hold(0.11, 0.39, 0.61, 0.89)
      dy = 0.084 * (pulse(0, 0.18, 0.27, 0.46) + pulse(0.54, 0.72, 0.82, 1))
      break
    }
    case 'stomp': {
      const foot = pulse(0.095, 0.36, 0.38, 0.48)
      feet[active] = { x: ahead * 0.105 * foot, lift: 0.31 * foot }
      dx = -side * balance * pulse(0, 0.2, 0.39, 0.63)
      dy = 0.026 * load + 0.144 * pulse(0.42, 0.54, 0.55, 0.81)
      break
    }
    case 'wideStance': {
      step('rl', outward('rl') * 0.35 * spread, hold(0.02, 0.22, 0.77, 0.99), 0.098)
      step('ll', outward('ll') * 0.35 * spread, hold(0.21, 0.41, 0.58, 0.77), 0.098)
      dx = outward('rl') * 0.087 * (pulse(0.11, 0.24, 0.28, 0.44) + pulse(0.57, 0.72, 0.76, 0.9))
      dy = 0.135 * load
      break
    }
    case 'sprintStart': {
      const start = hold(0.02, 0.26, 0.56, 0.88)
      const drive = hold(0.29, 0.52, 0.57, 0.79)
      dx = ahead * (0.11 * start + 0.12 * drive)
      dy = 0.225 * start - 0.164 * drive
      feet[active] = {
        x: ahead * (-0.21 * start + 0.66 * drive),
        lift: 0.095 * arch(start) + 0.41 * drive,
      }
      break
    }
    case 'tuckJump': {
      const flight = unit((t - 0.26) / 0.48)
      const height = 4 * flight * (1 - flight) * 0.133
      const tuck = arch(flight)
      dy = 0.18 * (pulse(0, 0.14, 0.15, 0.26) + pulse(0.74, 0.85, 0.86, 1)) - height
      for (const k of legs)
        feet[k] = { x: (axial ? outward(k) * 0.14 : forward * 0.092) * tuck, lift: height + 0.37 * tuck }
      break
    }
    case 'frontKick': {
      const knee = hold(0.11, 0.31, 0.72, 0.91)
      const kick = hold(0.31, 0.47, 0.54, 0.71)
      dx = -side * balance * load
      dy = 0.044 * load
      feet[active] = { x: ahead * (0.14 * knee + 0.77 * kick), lift: 0.33 * knee + 0.24 * kick }
      break
    }
    case 'heelCurl': {
      const bend = hold(0.12, 0.45, 0.62, 0.9)
      dx = -side * balance * load
      dy = 0.038 * load
      feet[active] = { x: behind * 0.47 * bend, lift: 0.405 * bend }
      break
    }
    case 'balance': {
      const extend = hold(0.12, 0.47, 0.6, 0.92)
      dx = -side * balance * load
      dy = 0.093 * load
      feet[active] = { x: behind * 0.75 * extend, lift: 0.38 * extend }
      break
    }
    case 'toeTap': {
      const beat = pulse(0.1, 0.25, 0.26, 0.36) + pulse(0.41, 0.54, 0.55, 0.65)
      feet[active] = { x: ahead * 0.055 * beat, lift: 0.09 * beat }
      dy = 0.036 * pulse(0.03, 0.17, 0.63, 0.87)
      break
    }
    case 'stepOver': {
      const length = (axial ? 0 : ahead) * 0.56
      const lead = hold(0.02, 0.27, 0.73, 0.98)
      const follow = hold(0.27, 0.5, 0.5, 0.73)
      step(active, length, lead, 0.31)
      step(other, length, follow, 0.27)
      dx = length * hold(0.12, 0.41, 0.59, 0.88)
      dy = 0.134 * (pulse(0.02, 0.18, 0.31, 0.48) + pulse(0.52, 0.69, 0.82, 0.98)) + 0.035 * load
      break
    }
    case 'splitHop': {
      const open = pulse(0.14, 0.36, 0.64, 0.86)
      const air = unit((Math.min(t, 1 - t) - 0.14) / 0.22)
      const height = 0.14 * 4 * air * (1 - air)
      for (const k of legs) feet[k] = { x: outward(k) * 0.37 * spread * open, lift: height }
      dy = 0.148 * open - height + 0.103 * (pulse(0, 0.08, 0.08, 0.14) + pulse(0.86, 0.92, 0.92, 1))
      break
    }
    case 'skateStep': {
      const first = pulse(0.045, 0.23, 0.27, 0.48),
        second = pulse(0.52, 0.73, 0.77, 0.955)
      const skate = (k: Leg, f: number) => ({
        x: (axial ? outward(k) : -forward) * 0.36 * f,
        lift: 0.18 * f,
      })
      feet[active] = skate(active, first)
      feet[other] = skate(other, second)
      dx = side * 0.173 * (second - first)
      dy = 0.222 * pulse(0, 0.16, 0.84, 1) - 0.087 * (first + second)
      break
    }
    case 'seatedLegs': {
      const sit = hold(0, 0.32, 0.71, 1)
      dx = axial ? 0 : -ahead * 0.32 * sit
      dy = 0.465 * sit
      for (const k of legs) {
        const reach = k === 'rl' ? hold(0.18, 0.36, 0.63, 0.82) : hold(0.34, 0.51, 0.51, 0.66)
        step(k, axial ? outward(k) * 0.14 : ahead * 0.405, reach, 0.096)
      }
      break
    }
  }
  return { dx, dy, feet }
}

export function legMotion(actor: CharacterId, p: RigPose, q: Cue, _memo: Memo): RigPose {
  if (!q.weight) return p
  const { dx, dy, feet } = path(q.id as Motion, p.view, q)
  // Reject the whole gesture on a locked leg, including preparation and landing.
  const usesBoth = !motionInfo[q.id].sided || q.id === 'stepOver' || q.id === 'skateStep'
  const moving = q.clip.side === 'left' ? 'll' : 'rl'
  const locked = q.id !== 'lowCrouch' && legs.some((k) => p.u[k].pin && (usesBoth || moving === k))
  if (p.u.ra.pin || p.u.la.pin || locked) {
    warn(q.notes, 'Сохранена закреплённая опора. Снимите закрепление перед движением.')
    return p
  }
  const { limbs } = kinematics(actor, p)
  const u = { ...p.u }
  const height = Math.min(...legs.map((k) => limbs[k].w[1] - limbs[k].s[1]))
  if (height < 100) {
    warn(q.notes, 'Для движения ног нужна исходная поза стоя.')
    return p
  }
  const scale = height * Math.min(1.05, q.power)
  u.dx += dx * scale
  let drop = dy * scale
  for (const k of legs) {
    const { w, s, e } = limbs[k]
    const x = w[0] + feet[k].x * scale,
      y = w[1] - feet[k].lift * scale
    // Lower the hips as the stance widens. Never scale a shin to reach the floor.
    const reach = Math.hypot(s[0] - e[0], s[1] - e[1]) + Math.hypot(w[0] - e[0], w[1] - e[1])
    const span = x - s[0] - dx * scale
    drop = Math.max(drop, y - s[1] - Math.sqrt(Math.max(0, reach ** 2 - span ** 2)))
    if (p.u[k].pin) continue
    const front = p.view === 0 || p.view === 4
    const left = front ? (p.view === 0) === (k === 'rl') : p.view < 4
    const pole = left ? -1 : 1
    u[k] = { ...u[k], pin: true, anchor: 0, aim: [x, y], projLock: false, pole }
  }
  u.dy += drop
  const out = { ...p, u }
  delete out.gait
  return out
}
