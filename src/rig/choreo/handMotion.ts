import { hand, kinematics, neutral, setHand } from '../index'
import type { CharacterId, HandConfig, RigPose } from '../types'
import { blendDigits, cached, direction, smooth, unit } from './motionMath'
import type { Arm, Cue, Memo } from './motionMath'
import type catalog from './handMotions.json'
import { motionInfo } from './motions.mjs'

type Gesture = keyof typeof catalog
type Five = [number, number, number, number, number]
type Key = [number, HandConfig]

// Each hand drawing is local to the wrist. For a horizontal forearm the edge
// that bends down towards the table changes when the arm crosses the body.
function poseAt(actor: CharacterId, p: RigPose, k: Arm, id: Gesture, t: number, memo: Memo): HandConfig {
  const v = p.view
  const near = v > 0 && v < 4 ? k === 'la' : v > 4 ? k === 'ra' : undefined
  const show = v === 0 ? 5 : v === 4 ? 1 : near ? 4 : 6
  const grip = near === false ? 6 : 2
  function downEdge() {
    const { w, e } = kinematics(actor, p).limbs[k]
    const dx = w[0] - e[0]
    return (Math.abs(dx) < 5 ? direction(v, k) : dx) < 0 === (k === 'ra') ? 3 : 7
  }
  function shape(name: string, view = show, b?: Five, s?: number, a?: Five) {
    const [preset] = cached(memo, 'hand:' + k + ':' + view + ':' + name, () => [
      setHand(actor, neutral(actor, v), k, { p: name, v: view, prop: 0 }),
    ])
    const h = preset.u.fingers![k]!
    return { ...h, b: b ?? h.b, s: s ?? h.s, a: a ?? h.a }
  }
  function joint(h: HandConfig, i: number, base: number, mid = 0, tip = 0) {
    return { ...h, j: h.j.map((r, n) => (n === i ? [base, mid, tip] : r)) }
  }
  function keys([start, initial]: Key, ...rest: Key[]) {
    let a = initial
    for (const [end, b] of rest) {
      if (t <= end) return blendDigits(a, b, smooth((t - start) / (end - start)))
      a = b
      start = end
    }
    return a
  }
  const pulse = (at: number, width: number) => smooth(1 - Math.abs(t - at) / width)
  switch (id) {
    case 'paperPinch':
    case 'paperRelease': {
      const pinch = shape('Щепоть', grip)
      const open = shape('Свободная кисть', grip, [3, 21, 34, 41, 0], 32)
      const part = shape('Щепоть', grip, [18, 74, 80, 86, 3], 13)
      return id === 'paperPinch'
        ? keys([0.17, open], [0.37, part], [0.53, pinch])
        : keys([0.32, pinch], [0.46, part], [0.68, open])
    }
    case 'tableRest':
    case 'tableTap':
    case 'fingerDrum': {
      // The camera sees the top of the desk. Use the dorsal neighbour of
      // each profile so the fingers stay distinct and the palm faces down.
      const rest = shape('Свободная кисть', downEdge() === 3 ? 2 : 8, [12, 14, 15, 17, 40], 12)
      if (id === 'tableRest') return keys([0.15, shape('Свободная кисть', rest.v)], [0.48, rest])
      if (id === 'tableTap') {
        const lift = Math.max(pulse(0.32, 0.115), pulse(0.62, 0.115))
        return joint(rest, 0, -19 * lift, -18 * lift, -6 * lift)
      }
      return {
        ...rest,
        j: rest.j.map((r, i) => {
          const lift = pulse(0.65 - 0.13 * i, 0.12)
          return i === 4 ? r : [-19 * lift, -20 * lift, -6 * lift]
        }),
      }
    }
    case 'phoneGrip':
    case 'thumbType': {
      const phone = shape('Телефон', grip, [52, 56, 58, 77, 32])
      if (id === 'phoneGrip')
        return keys(
          [0.17, shape('Предлагает', grip)],
          [0.39, { ...phone, b: [33, 42, 55, 77, 7] }],
          [0.55, phone],
        )
      const tap = (angle: number) => joint({ ...phone, b: [52, 56, 58, 77, 74] }, 4, angle, 14, 9)
      return keys([0.22, phone], [0.34, tap(-14)], [0.48, phone], [0.62, tap(19)], [0.73, phone])
    }
    case 'callMe':
      return keys([0.15, shape('Лайк')], [0.46, shape('Позвони')])
    case 'palmEdge':
      return shape('Ладонь', downEdge(), [0, 0, 0, 0, 50], 0)
    case 'fingerGun': {
      const view = downEdge() === 3 ? 4 : 2
      const gun = shape('1', view, [0, 96, 98, 99, 0], 76, [0, 0, 0, 0, 16])
      return keys(
        [0.17, shape('1', view)],
        [0.34, gun],
        [0.44, gun],
        [0.52, joint(shape('1', view), 0, -16)],
        [0.71, gun],
      )
    }
    case 'three':
      return keys([0.18, shape('2')], [0.4, shape('3')])
    case 'four':
      return keys([0.18, shape('Ладонь', show, [18, 22, 25, 26, 91])], [0.42, shape('4')])
    case 'beckon': {
      const view = near === false ? 6 : 4
      const straight = shape('1', view)
      const bent = joint(shape('Манит', view), 0, 16, 22, 9)
      return keys([0.16, straight], [0.32, bent], [0.46, straight], [0.63, bent], [0.79, straight])
    }
    case 'countUp': {
      const n = unit((t - 0.18) / 0.59) * 4
      const i = Math.floor(n)
      return blendDigits(
        shape(String(i + 1)),
        shape(String(Math.min(i + 2, 5))),
        smooth((n - i - 0.28) / 0.56),
      )
    }
    case 'fanOpen':
    case 'fingerRoll': {
      const close = id === 'fingerRoll'
      const a = shape(close ? 'Ладонь' : 'Кулак')
      const b = shape(close ? 'Кулак' : '5')
      const bend = a.b.map(
        (x, i) => x + (b.b[i] - x) * smooth((t - 0.16 - (i === 4 ? 4 : 3 - i) * 0.091) / 0.2),
      )
      return { ...blendDigits(a, b, smooth((t - 0.21) / 0.52)), b: bend }
    }
    case 'barGrip':
    case 'bottleGrip':
    case 'mugGrip': {
      const view = id === 'mugGrip' ? (downEdge() === 3 ? 4 : 2) : grip
      const finish = shape(id === 'barGrip' ? 'Гриф' : id === 'bottleGrip' ? 'Хват' : 'За ручку', view)
      const hook = { ...finish, b: finish.b.map((b, i) => (i === 4 ? 9 : i === 0 ? b * 0.65 : b)) }
      return keys([0.16, shape('Предлагает', view)], [0.39, hook], [0.56, finish])
    }
    case 'nervousFingers':
      return shape(
        'Полукулак',
        grip,
        [
          34 + 50 * pulse(0.29, 0.11) + 36 * pulse(0.63, 0.09),
          41 + 37 * pulse(0.38, 0.09),
          48 + 41 * pulse(0.54, 0.12),
          38 + 53 * pulse(0.47, 0.1),
          28 + 45 * pulse(0.68, 0.1),
        ],
        14,
      )
    case 'crumple':
      return keys(
        [0.17, shape('5', grip)],
        [0.42, shape('Кулак', grip)],
        [0.55, shape('Полукулак', grip, [46, 75, 58, 69, 55])],
        [0.69, shape('Полукулак', grip, [68, 88, 77, 82, 73])],
      )
    case 'offerPalm':
      return shape('Предлагает', downEdge() === 3 ? 6 : 4)
    case 'fingerSnap': {
      const splay = show === 4 ? 0 : show === 6 ? -4 : 5
      const press = joint(
        shape('Щепоть', show, [8, 43, 86, 93, 61], 18, [9, 11, 0, 0, splay]),
        4,
        18,
        -9,
      )
      return keys(
        [0.17, shape('Свободная кисть')],
        [0.36, press],
        [0.45, press],
        [0.53, shape('1', show, [8, 100, 92, 96, 0], 63)],
        [0.7, shape('1', show, [17, 72, 78, 79, 8], 32)],
      )
    }
    case 'pinkyPromise':
      return joint(shape('Кулак', show, [94, 99, 99, 9, 92], 26), 3, 0, 13, 22)
    case 'fingerHook':
      return keys([0.23, shape('1', grip)], [0.47, joint(shape('1', grip), 0, 0, 53, 43)])
    case 'cradleBall':
      return shape('Хват', show, [36, 39, 43, 47, 38], 96, [-9, -3, 4, 10, 9])
    case 'thumbRub': {
      const pads = shape('Щепоть', show, [30, 33, 83, 91, 36], 8)
      const rub = joint({ ...pads, b: [37, 35, 83, 91, 60] }, 4, 19, -9)
      return keys([0.18, pads], [0.32, rub], [0.47, pads], [0.62, rub], [0.76, pads])
    }
  }
}

export function handMotion(actor: CharacterId, p: RigPose, k: Arm, q: Cue, memo: Memo): RigPose {
  const stay = q.clip.hold && !motionInfo[q.id].cyclic && q.phase >= 1 - 1 / (q.clip.repeat ?? 1)
  const weight = unit(q.power * smooth(q.t / 0.2) * (stay ? 1 : smooth((1 - q.t) / 0.2)))
  if (!weight) return p
  const base = p.u.fingers?.[k] ?? hand(actor, p, k)
  const target = poseAt(actor, p, k, q.id as Gesture, q.t, memo)
  const next = blendDigits(base, target, weight)
  // Supinating from a table rest passes the thumb-side profile. Turn
  // through the intermediate drawings while the elbow begins to lift.
  if (q.id === 'offerPalm' && ((base.v === 8 && target.v === 4) || (base.v === 2 && target.v === 6))) {
    const turn = Math.round(4 * unit(q.power) * smooth(q.t / 0.36) * (stay ? 1 : smooth((1 - q.t) / 0.36)))
    next.v = ((base.v - 1 + (base.v === 8 ? turn : -turn) + 8) % 8) + 1
  }
  const fingers = { ...p.u.fingers, [k]: next }
  return { ...p, u: { ...p.u, fingers } }
}
