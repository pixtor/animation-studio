import type { Body } from '../../core/model'
import * as R from '../index'
import type { CharacterId, Limb, RigPoint, RigPose, RigSolution } from '../types'

type Arm = 'ra' | 'la'
type Rest = { base: RigSolution; ground: number }
type Work = Rest & { id: CharacterId; p: RigPose }
const RAD = Math.PI / 180
const floor = 972
const arms = ['ra', 'la'] as const
const legs = ['rl', 'll'] as const
const rests = new Map<string, Rest>()
const saved = new Map<string, RigPose>()
const dist = (a: RigPoint, b: RigPoint) => Math.hypot(a[0] - b[0], a[1] - b[1])
const angle = (a: RigPoint, b: RigPoint) => Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD
const norm = (a: number) => (((a % 360) + 540) % 360) - 180
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const lerp = (a: RigPoint, b: RigPoint, t: number): RigPoint => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
const shift = (p: RigPoint, x: number, y: number): RigPoint => [p[0] + x, p[1] + y]
function low(d: R.RigRender) {
  return Math.max(d.feet.ll!.low, d.feet.rl!.low)
}

function begin(id: CharacterId, v: number): Work {
  const p = R.neutral(id, v)
  const key = id + v
  let m = rests.get(key)
  if (!m) {
    const d = R.resolve(id, p)
    m = { base: d.solution, ground: floor - low(d) }
    rests.set(key, m)
  }
  p.u.dy = m.ground
  return { id, p, ...m }
}
function translate(p: RigPose, x: number, y: number) {
  p.u.dx += x
  p.u.dy += y
  for (const k of [...arms, ...legs]) {
    const b = p.u[k]
    if (b.pin && b.aim) b.aim = shift(b.aim, x, y)
  }
  return p
}
function ground(id: CharacterId, p: RigPose) {
  return translate(p, 0, floor - low(R.resolve(id, p)))
}

// Pose each projected segment relative to the actor's neutral anatomy. The third
// direction is the absolute wrist or shoe rotation, independent of elbow bend.
function bone(w: Work, k: Limb, a: number, b: number, turn: number, lenA = 1, lenB = 1) {
  const u = w.p.u,
    c = u[k],
    s = w.base.limbs[k]
  const spine = k[1] === 'l' ? u.hip : u.hip + u.waist + u.chest
  c.swing = norm(a - angle(s.s, s.e) - spine)
  c.fold = norm(b - angle(s.e, s.w) - spine - c.swing)
  c.roll = norm(turn - s.thetaEnd - spine - c.swing - c.fold)
  c.lenA = lenA
  c.lenB = lenB
}
function join(w: Work, k: Limb, s: RigPoint, e: RigPoint, end: RigPoint, turn: number) {
  const b = w.base.limbs[k]
  bone(w, k, angle(s, e), angle(e, end), turn, dist(s, e) / dist(b.s, b.e), dist(e, end) / dist(b.e, b.w))
}
function wrist(w: Work, k: Arm, s: RigPoint, goal: RigPoint, roll: number, far = false) {
  const b = w.base.limbs[k],
    upper = dist(b.s, b.e),
    lower = dist(b.e, b.w)
  const scale = far ? Math.min(1, Math.max(0.79, (dist(s, goal) * 1.025) / (upper + lower))) : 1
  const a = upper * scale,
    l = lower * scale
  const r = Math.min(a + l, Math.max(dist(s, goal), Math.hypot(a - l, 0.56 * Math.sqrt(a * l))))
  const h = angle(s, goal),
    cos = (r * r + a * a - l * l) / (2 * a * r)
  const alpha = h + ((k === 'ra' && !far ? 1 : -1) * Math.acos(Math.max(-1, Math.min(1, cos)))) / RAD
  const e = shift(s, a * Math.cos(alpha * RAD), a * Math.sin(alpha * RAD))
  bone(w, k, alpha, angle(e, shift(s, r * Math.cos(h * RAD), r * Math.sin(h * RAD))), roll, scale, scale)
}
function hand(w: Work, k: Arm, p: string, v: number, prop = 0) {
  w.p = R.setHand(w.id, w.p, k, { p, v, prop })
}
function depth(w: Work, k: Arm, over: boolean) {
  w.p.u[k].layer = over ? 'over' : 'far'
  const o = w.p.opt
  o.layers = { ...(o.layers || {}), [k]: over ? 'front' : 'back' }
  o.front = { ...(o.front || {}), [k]: over }
  o.behind = { ...(o.behind || {}), [k]: !over }
}

function curl(id: CharacterId, t: number) {
  // The built-in action is a full repetition. Select just its ascending half,
  // with evenly spaced lift values so that phase 7 is facing the viewer.
  const x = t === 0 ? 0 : 0.035 + 0.395 * (0.5 - Math.sin(Math.asin(1 - 2 * t) / 3))
  const p = R.action(id, R.neutral(id, 0), 'curl', x)
  p.u.dy = begin(id, 0).ground
  return p
}
function profile(id: CharacterId, i: number) {
  const w = begin(id, 2)
  bone(w, 'la', [93, 92, 96][i], [90, 180, 232][i], [0, 90, 142][i])
  hand(w, 'la', 'Гриф', 3, 2)
  depth(w, 'la', true)
  depth(w, 'ra', false)
  w.p.q.pitch = [23, 40, 7][i]
  w.p.q.gazeY = [36, 67, 13][i]
  return w.p
}
function rail(id: CharacterId, t: number) {
  const w = begin(id, 0)
  // Pass the eyes between held frames, then lift the chin over the bar.
  const lift = t === 0.25 ? (id === 'ivan' ? 0.065 : 0.125) : t === 0.5 ? 0.625 : t === 0.75 ? 0.845 : t
  w.p = R.pair(id, w.p, 'rail', 100 * lift, false, 0)
  w.p.u.dy -= 18 * lift
  for (const k of legs) {
    const sign = k === 'rl' ? 1 : -1
    bone(
      w,
      k,
      90 - sign * (5 + t),
      90 - sign * (19 + 4 * t),
      sign * (12 + 7 * t),
      0.96 - 0.04 * t,
      0.88 - 0.16 * t,
    )
  }
  w.p.opt.forwardLeg = 'll'
  w.p.q.pitch = -12 - 11 * t
  w.p.q.gazeY = -34 + 30 * t
  return w.p
}

function groceries(id: CharacterId, i: number) {
  const w = begin(id, 0)
  const phase = i % 5
  const step = i < 80 ? phase / 4 : 0
  const lift = i >= 80 ? phase : 0
  const p = w.p
  p.u.chest = -(i < 85 ? lift * 0.55 : 0) + step * 2.7
  p.u.neck = -p.u.chest * 0.7
  for (const k of arms) {
    const n = k === 'ra' || i >= 85 ? lift : 0,
      sgn = k === 'ra' ? 1 : -1
    const sway = step * sgn
    // Keep the forearm outside the bag handles at the top. With the broadest
    // shoulders, use a little more foreshortening at mid-lift.
    const broad = id === 'vlad' || id === 'emil'
    const shortSleeve = id === 'ivan' && n === 4
    const upper = [103, 104, broad ? 100 : 104, broad ? 98 : 101, 96][n] + sway * 3
    const lower = [90, 111, 157, 205, shortSleeve ? 227 : 232][n] - sway * 4
    bone(
      w,
      k,
      90 + sgn * (upper - 90),
      90 + sgn * (lower - 90),
      sgn * ([0, 21, 63, 117, 146][n] - sway * 3),
      shortSleeve ? 0.93 : 1,
      [1, 0.9, broad ? 0.57 : 0.62, broad ? 0.63 : 0.75, shortSleeve ? 1 : 0.9][n],
    )
  }
  if (step) {
    for (const k of legs) {
      const f = k === 'rl' ? 1 : -1
      bone(
        w,
        k,
        90 - f * (step * 13 - 2),
        90 - f * (step * 8 - 1),
        0,
        1 - (f === 1 ? 0.1 : 0) * Math.sin(Math.PI * step),
        1,
      )
    }
    p.opt.forwardLeg = 'rl'
  }
  for (const k of arms) {
    const n = k === 'ra' || i >= 85 ? lift : 0
    hand(w, k, 'Гриф', [5, 4, 4, 2, 1][n])
    depth(w, k, true)
  }
  if (lift) w.p.q.pitch = -2 * lift
  return step ? ground(id, w.p) : w.p
}
function ready(id: CharacterId, t: number, push: number) {
  const w = begin(id, 2),
    u = w.p.u
  u.waist = -10 * t - 4 * push
  u.chest = -6 * t + push
  u.neck = 7 * t
  for (const k of legs) {
    const support = k === 'll'
    const upper = 90 + t * (support ? 39 : 34) + push * (support ? -6 : -48)
    const lower = 90 - t * (support ? 37 : 30) + push * (support ? 34 : -58)
    bone(w, k, upper, lower, support ? 0 : -54 * push)
  }
  bone(w, 'ra', 90 + 19 * t + 19 * push, 90 + 90 * t + 31 * push, 87 * t + 35 * push)
  bone(w, 'la', 90 - 46 * t + 12 * push, 90 + 30 * t - 8 * push, 22 * t - 5 * push)
  if (t > 0.54) {
    hand(w, 'ra', 'Кулак', 6)
    hand(w, 'la', 'Кулак', 2)
  }
  depth(w, 'ra', false)
  depth(w, 'la', true)
  w.p.q.pitch = 14 * t - 12 * push
  return ground(id, w.p)
}

function walking(id: CharacterId, index: number) {
  const step = index % 5,
    t = step / 4
  const walk = R.cycle(id, 'walk', 1)
  let p = walk[step]
  if (index < 45) p = R.mixPose(id, R.cycle(id, 'run', 1)[step], p, t)
  if (index >= 50) p = R.mixPose(id, walk[(step + 4) % 8], R.neutral(id, 1), t)
  delete p.gait
  if (index >= 50) {
    const shiftX = seating(id).dx
    translate(p, t * shiftX, 0)
  }
  return ground(id, p)
}

function present(id: CharacterId, t: number, intro: boolean) {
  const w = begin(id, 0)
  const u = w.p.u
  u.waist = (intro ? 2 : -2) * t
  u.chest = (intro ? 1 : -2) * t
  u.neck = (intro ? -6 : 2) * t
  if (intro) {
    bone(
      w,
      'ra',
      96 + 16 * t + 14 * Math.sin(Math.PI * t),
      95 - 117 * t,
      -114 * t,
      1 - 0.04 * t,
      0.99 - 0.04 * t,
    )
    hand(w, 'ra', 'Свободная кисть', t > 0.35 ? 1 : 2)
  } else {
    bone(w, 'ra', 95 + 32 * t, 94 + 86 * t, 91 * t)
    hand(w, 'ra', t > 0.3 ? 'Предлагает' : 'Свободная кисть', t > 0.3 ? 5 : 1)
  }
  depth(w, 'ra', true)
  w.p.q.smile = 24
  if (!intro && t > 0.6) w.p.q.turn = 1
  return w.p
}

type Seat = { seated: RigPose; sit: RigSolution; rise: number; dx: number }
const seats = new Map<CharacterId, Seat>()
function seating(id: CharacterId) {
  let s = seats.get(id)
  if (!s) {
    const seated = R.action(id, R.neutral(id, 1), 'sit', 1)
    const { base } = begin(id, 1)
    const d = R.resolve(id, seated),
      sit = d.solution
    const rise = floor - low(d)
    const dx = sit.limbs.ll.w[0] - base.limbs.ll.w[0]
    s = { seated, sit, rise, dx }
    seats.set(id, s)
  }
  return s
}
function bench(id: CharacterId, t: number, read: number) {
  const w = begin(id, 1)
  const { seated, sit, rise, dx } = seating(id)
  w.p = R.mixPose(id, R.neutral(id, 1), seated, t)
  const u = w.p.u
  u.dx = dx * (1 - t)
  u.dy = mix(w.ground, rise, t)
  u.waist = -18 * Math.sin(t * Math.PI) - 5 * t
  u.chest = -5 * Math.sin(t * Math.PI) - 2 * t
  u.neck = 7 * Math.sin(t * Math.PI) - 4 * read
  for (const k of legs) {
    const b = w.base.limbs[k],
      c = sit.limbs[k]
    const s = shift(b.s, u.dx, u.dy)
    const end = shift(c.w, 0, rise)
    const knee = lerp(shift(b.e, dx, w.ground), shift(c.e, 0, rise), t)
    join(w, k, s, knee, end, 0)
  }
  if (t > 0.5) w.p.opt.forwardLeg = 'll'
  if (t > 0) {
    const pos = R.resolve(id, w.p).solution
    for (const k of arms) {
      const near = k === 'la'
      const knee = sit.limbs[near ? 'll' : 'rl'].e
      const end = shift(knee, near ? 92 : 12, rise - (near ? 58 : 45))
      const aim = lerp(shift(w.base.limbs[k].w, dx, w.ground), end, t)
      const shoulder = pos.limbs[k].s
      const target = near ? lerp(aim, shift(shoulder, -56, 42), read) : aim
      wrist(w, k, shoulder, target, near ? mix(48 * t, 105, read) : 27 * t, !near)
      hand(w, k, near && read > 0.4 ? 'Полукулак' : 'Свободная кисть', near ? (read > 0.4 ? 3 : 2) : 16)
      depth(w, k, true)
    }
  }
  if (read > 0.4) w.p = R.setHand(id, w.p, 'la', { b: [21, 25, 31, 37, 44], s: 10 })
  if (read > 0) {
    w.p.q.pitch = 46 * read
    w.p.q.gazeY = 68 * read
    w.p.q.gazeX = -15 * read
  }
  return w.p
}

// Grip position is shared with the loose dumbbell on the gym floor.
const handle: RigPoint = [217, 928]
function pickup(id: CharacterId, idx: number) {
  const closing = idx >= 30
  const load = closing || idx >= 5
  const t = closing ? 1 : (load ? 9 - idx : idx) / 4
  if (!t) return load ? curl(id, 0) : begin(id, 0).p
  const w = begin(id, 0)
  const arm = w.base.limbs.ra
  const initial = curl(id, 0),
    held = R.resolve(id, initial)
  const pin = held.hands.ra!
  const angle0 = angle(pin.wrist, pin.socket) - held.solution.limbs.ra.thetaEnd
  const wristX = handle[0] - dist(pin.wrist, pin.socket) * Math.cos(RAD * angle0)
  const offset = dist(pin.wrist, pin.socket) * Math.sin(RAD * angle0)
  const limit = dist(arm.s, arm.e) + dist(arm.e, arm.w) - 4
  const lean = -46
  const u = w.p.u
  u.waist = lean * 0.64
  u.chest = lean * 0.36
  u.neck = -lean * 0.63
  const shoulder = R.resolve(id, w.p).solution.limbs.ra.s
  const down = handle[1] - offset - shoulder[1] - Math.sqrt(limit ** 2 - (shoulder[0] - wristX) ** 2)
  u.waist *= t
  u.chest *= t
  u.neck *= t
  u.dy += down * t
  const body = R.resolve(id, w.p).solution
  for (const k of legs) {
    const b = w.base.limbs[k]
    const end = shift(b.w, 0, w.ground)
    const target: RigPoint = [
      end[0] + (k === 'rl' ? -61 : 64),
      Math.max(b.s[1] + w.ground + down - 8, end[1] - 0.92 * dist(b.e, b.w)),
    ]
    const knee = lerp(shift(b.e, 0, w.ground), target, t)
    join(w, k, body.limbs[k].s, knee, end, 0)
    if (k === 'll') {
      const handAt = lerp(shift(w.base.limbs.la.w, 0, w.ground), shift(target, -14, -44), t)
      wrist(w, 'la', body.limbs.la.s, handAt, -18 * t)
    }
  }
  const end: RigPoint = [wristX, handle[1] - offset - (load ? 0 : 22)]
  const start = load ? held.solution.limbs.ra.w : shift(arm.w, 0, w.ground)
  wrist(w, 'ra', body.limbs.ra.s, lerp(start, end, t), 0)
  depth(w, 'ra', true)
  depth(w, 'la', true)
  hand(w, 'la', 'Свободная кисть', 2)
  if (load) {
    hand(w, 'ra', 'Гриф', 5, 2)
    if (closing) {
      const q = R.hand(id, w.p, 'ra')
      const a = [0.17, 0.31, 0.52, 0.79, 1][idx - 30]
      w.p = R.setHand(id, w.p, 'ra', { b: q.b.map((x, j) => Math.round(mix(j === 4 ? 30 : 14, x, a))) })
    }
  } else hand(w, 'ra', 'Свободная кисть', t > 0.48 ? 5 : 2)
  w.p.q.pitch = 42 * t
  w.p.q.gazeY = 66 * t
  w.p.q.gazeX = -25 * t
  return w.p
}
const labels = [
  'К гантели',
  'Подъём с пола',
  'Восемь',
  '',
  'Ещё один последний',
  'Старт в профиль',
  'Пальцы замыкаются',
  'Толчок перед бегом',
  'С бега на шаг',
  'Подход к скамейке',
  'Остановка у скамейки',
  'Представляется',
  'За водой',
  'Сесть на скамейку',
  'Смотрит на часы',
  'У лифта',
  'Пакет с морковью',
  'Счёт продолжается',
]

function make(id: CharacterId, set: Body, i: number) {
  if (set === 'curls' && i < 13) return curl(id, i / 12)
  if (set === 'curlProfile' && i < 3) return profile(id, i)
  if (set === 'sport') {
    if (i <= 2) return rail(id, i / 2)
    if (i >= 6 && i <= 8) return curl(id, (i - 6) / 2)
  }
  if (set !== 'rest' || i > 89) return
  const t = (i % 5) / 4
  switch (Math.floor(i / 5)) {
    case 0:
    case 1:
    case 6:
      return pickup(id, i)
    case 2:
      return curl(id, t)
    case 4:
      return rail(id, t)
    case 5:
      return ready(id, t, 0)
    case 7:
      return ready(id, 1, t)
    case 8:
    case 9:
    case 10:
      return walking(id, i)
    case 11:
      return present(id, t, true)
    case 12:
      return present(id, t, false)
    case 13:
      return bench(id, t, 0)
    case 14:
      return bench(id, 1, t)
    case 15:
    case 16:
    case 17:
      return groceries(id, i)
  }
}

/** Map the original component phase to a fully editable pose on the selected rig. */
export function exercise(id: CharacterId, set: Body, index: number): RigPose | undefined {
  if (!Number.isInteger(index) || index < 0) return
  const key = id + ':' + set + ':' + index
  let p = saved.get(key)
  if (!p) {
    p = make(id, set, index)
    if (!p) return
    if (id === 'ivan' && set === 'rest') p.opt.clock = true
    p.label =
      set === 'rest'
        ? labels[Math.floor(index / 5)]
        : set === 'sport' && index < 3
          ? 'Подтягивание'
          : set === 'curlProfile'
            ? 'Подъём в профиль'
            : 'Подъём на бицепс'
    saved.set(key, p)
  }
  return structuredClone(p)
}
