import * as R from '../index'
import type { CharacterId, RigPoint, RigPose } from '../types'
import { poseHands } from './hands.mjs'

type Arm = 'ra' | 'la'
const rad = Math.PI / 180
const near = (view: number): Arm => (view < 4 ? 'la' : 'ra')
const facing = (view: number, k: Arm) =>
  view === 0 ? (k === 'ra' ? -1 : 1) : view === 4 ? (k === 'ra' ? 1 : -1) : view < 4 ? -1 : 1
const visible = (view: number, k: Arm) => view === 0 || (view !== 4 && k === near(view))
const dorsal = (dir: number, k: Arm) => (k === 'ra' ? dir > 0 : dir < 0)
function activeArm(kind: string, view: number): Arm {
  if (kind === 'wave' || kind === 'like' || kind === 'point') {
    if (view === 0 || view === 1) return 'ra'
    if (view === 7) return 'la'
  }
  return kind === 'curl' && view === 0 ? 'ra' : near(view)
}
const profile = (view: number) => view === 2 || view === 6
const dist = (a: RigPoint, b: RigPoint) => Math.hypot(a[0] - b[0], a[1] - b[1])
const angle = (a: RigPoint, b: RigPoint) => Math.atan2(b[1] - a[1], b[0] - a[0]) / rad
const norm = (a: number) => (((a % 360) + 540) % 360) - 180
const ease = (t: number, a: number, b: number) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}
const pulse = (t: number, a: number, b: number, c: number, d: number) =>
  ease(t, a, b) * (1 - ease(t, c, d))

// Use the principal arm only on an unobstructed side of the silhouette.
// A rear drawing needs the hand in front of the actor, behind the jacket.
function depth(p: RigPose, k: Arm, front: boolean, overFace = false) {
  const o = p.opt
  p.u[k].layer = front ? 'over' : 'far'
  o.layers = { ...(o.layers || {}), [k]: front ? 'front' : 'back' }
  o.front = { ...(o.front || {}), [k]: front }
  o.behind = { ...(o.behind || {}), [k]: !front }
  o.overFace = { ...(o.overFace || {}), [k]: front && overFace }
  return p
}

export function holdAction(
  id: CharacterId,
  p: RigPose,
  prop: number,
  right: boolean,
  notes: string[],
  startView = p.view,
) {
  const k = startView ? near(startView) : right ? 'ra' : 'la'
  return poseHands(R, id, p, k === 'ra' ? { right: { prop } } : { left: { prop } }, notes)
}

// The two summer drinks have a dedicated drawing for the near profile hand.
// Never silently swap the hand the user selected in the inspector.
export function gripHint(p: RigPose, k: Arm, prop: number) {
  if (p.u[k].pin) return 'Снимите закрепление кисти, чтобы подобрать положение руки.'
  if ((prop === 8 || prop === 9) && profile(p.view) && near(p.view) !== k)
    return (
      'В профиль этот напиток удобнее держать в ближней руке. Выберите ' +
      (near(p.view) === 'la' ? 'левую' : 'правую') +
      ' кисть.'
    )
  return ''
}

export function fitHeldProp(id: CharacterId, p: RigPose, k: Arm) {
  const hand = R.hand(id, p, k)
  if (!hand.prop || p.u.pair || gripHint(p, k, hand.prop)) return p
  // Picking an object alone changes only the fingers. Re-select its native
  // projection when the author explicitly asks to fit the whole arm.
  const base = R.setHand(id, p, k, { prop: 0 })
  const cue = { prop: hand.prop, auto: true }
  const fit = poseHands(R, id, base, k === 'ra' ? { right: cue } : { left: cue })
  if (fit.view !== p.view || R.hand(id, fit, k).prop !== hand.prop) return p
  return R.setHand(id, fit, k, { a: hand.a, b: hand.b, j: hand.j, s: hand.s })
}

function gesture(id: CharacterId, p: RigPose, kind: 'wave' | 'point' | 'like', t: number, k: Arm) {
  const v = p.view,
    dir = facing(v, k)
  const wave = kind === 'wave',
    point = kind === 'point'
  const rise = ease(Math.min(t, 1 - t), 0, wave ? 1 / 3.5 : 1 / 4.2)
  const wag = wave ? Math.sin((t - 0.5) * Math.PI * 6) * rise : 0
  const handView = point ? 3 : !dorsal(dir, k) ? 5 : v === 4 ? 1 : wave && profile(v) ? 4 : 2
  const across = wave && (v === 1 || v === 7) && visible(v, k)
  const sideWave = wave && (profile(v) || across)
  const upper = 90 - dir * (6 + rise * (sideWave ? 74 : wave ? 66 : point ? 86 : 23))
  const lower =
    90 -
    dir *
      (4 +
        rise * (across ? 115 : sideWave ? 132 : wave ? 159 : point ? 93 : 106) +
        (sideWave ? 6 : 11) * wag)
  const turn = wave ? -dir * (160 * rise + 21 * wag) : lower - 90
  let r = R.projectBone(id, p, k, upper, lower, turn)
  if (rise > 0.22)
    r = R.setHand(id, r, k, { p: wave ? '5' : point ? '1' : 'Лайк', v: handView, prop: 0 })
  r.q.roll = r.u.head = Math.max(-35, Math.min(35, p.q.roll - dir * 2 * Math.sin(Math.PI * t)))
  if (!p.label?.startsWith('Сидит')) r.label = wave ? 'Приветствие' : point ? 'Показывает' : 'Лайк'
  return depth(r, k, visible(v, k))
}

// Borrow facial timing (blink, swallowing, effort) from the authored clip.
// Joint angles and placement come from the selected view and its own arm.
function withExpression(
  id: CharacterId,
  p: RigPose,
  kind: 'curl' | 'drink' | 'phone',
  t: number,
  k: Arm,
) {
  const ref = R.action(id, { ...R.neutral(id, 0), q: p.q }, kind, t)
  const sign = facing(p.view, k) * (kind === 'curl' ? -1 : 1)
  const q = {
    ...ref.q,
    turn: p.q.turn,
    gazeX: Math.max(-100, Math.min(100, p.q.gazeX + sign * (ref.q.gazeX - p.q.gazeX))),
    roll: Math.max(-35, Math.min(35, p.q.roll + sign * (ref.q.roll - p.q.roll))),
  }
  return { ...p, q, u: { ...p.u, head: q.roll }, opt: { ...p.opt } }
}

function curl(id: CharacterId, p: RigPose, t: number, k: Arm) {
  const dir = facing(p.view, k),
    front = visible(p.view, k)
  const lift = pulse(t, 0.035, 0.43, 0.528, 0.972)
  const flex = (5 + 130 * lift) * rad
  const projection = profile(p.view) ? 1 : p.view === 4 || p.view === 0 ? 0.31 : 0.74
  const dx = projection * Math.sin(flex),
    dy = Math.cos(flex)
  const turn = (-dir * Math.atan2(dx, dy)) / rad
  const v = profile(p.view) ? (front ? 3 : 7) : p.view === 4 ? 1 : front ? 2 : 6
  const r = R.setHand(id, withExpression(id, p, 'curl', t, k), k, { prop: 2, v })
  // Foreshorten only the forearm. The elbow stays at the side of the body.
  return depth(R.projectBone(id, r, k, 90 - dir * 4, 90 + turn, turn, 1, Math.hypot(dx, dy)), k, front)
}

function phone(id: CharacterId, p: RigPose, t: number, k: Arm) {
  const v = p.view,
    dir = v === 0 ? -facing(v, k) : facing(v, k)
  const up = pulse(t, 0.065, 0.361, 0.697, 0.984)
  const skim = pulse(t, 0.331, 0.446, 0.519, 0.627)
  const r = R.setHand(id, withExpression(id, p, 'phone', t, k), k, {
    prop: 10,
    v: dorsal(dir, k) ? 2 : 4,
  })
  const upper = 90 + dir * (5 - 22 * up),
    lower = 90 - dir * (84 + 47 * up - 2 * skim)
  const turn = -dir * (90 + 13 * up + 3 * skim)
  const reach = v === 4 ? 0.68 : profile(v) ? 1 : 0.88
  return depth(R.projectBone(id, r, k, upper, lower, turn, 1, reach), k, visible(v, k))
}

// Solve the two bone chain for an exact mouth contact. Choose the low elbow
// branch on either side. A small allowance covers actors with a broad head.
function drink(id: CharacterId, p: RigPose, t: number, k: Arm) {
  const v = p.view,
    dir = facing(v, k)
  const lift = pulse(t, 0.045, 0.385, 0.623, 0.964)
  const tip = pulse(t, 0.335, 0.483, 0.54, 0.674)
  const r = R.setHand(id, withExpression(id, p, 'drink', t, k), k, {
    prop: 4,
    v: dorsal(dir, k) ? 2 : 4,
  })
  // For rear three-quarters the adjacent profile has the first visible mouth.
  if ((v === 3 || v === 5) && visible(v, k) && lift > 0.14) r.q.turn = v === 3 ? 4 : 8
  const { mouth, offset, upright } = R.drinkAnchors(id, r, k)
  const sol = R.kinematics(id, r)
  const { s } = sol.limbs[k]
  const rest = R.kinematics(id, R.neutral(id, v)).limbs[k]
  const target = mouth || sol.body.head
  const tilt = -dir * (88 + 13 * tip)
  const theta = (upright + tilt) * rad,
    c = Math.cos(theta),
    sn = Math.sin(theta)
  const aim: RigPoint = [
    target[0] - offset[0] * c + offset[1] * sn,
    target[1] - offset[0] * sn - offset[1] * c,
  ]
  const d = dist(s, aim),
    a = dist(rest.s, rest.e),
    b = dist(rest.e, rest.w)
  const scale = Math.max(1, d / (0.995 * (a + b)))
  const bend =
    Math.acos(
      Math.max(-1, Math.min(1, ((a * a - b * b) * scale * scale + d * d) / (2 * d * a * scale))),
    ) / rad
  const alpha = angle(s, aim) + dir * bend
  const elbow: RigPoint = [
    s[0] + a * scale * Math.cos(alpha * rad),
    s[1] + a * scale * Math.sin(alpha * rad),
  ]
  const upper = 90 + norm(alpha - 90) * lift,
    lower0 = 90 - dir * 92
  const lower = lower0 + norm(angle(elbow, aim) - lower0) * lift
  const len = 1 + (scale - 1) * lift
  return depth(
    R.projectBone(id, r, k, upper, lower, upright + tilt * lift, len, len),
    k,
    visible(v, k),
    true,
  )
}

function jump(id: CharacterId, p: RigPose, t: number) {
  if (t === 0 || t === 1) return { ...p, label: 'Прыжок' }
  const v = p.view,
    side = v !== 0 && v !== 4,
    dir = facing(v, near(v))
  const fly = Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 0.23) / 0.54)))
  const dip = Math.sin(Math.PI * Math.min(1, Math.min(t, 1 - t) / 0.23)) ** 2
  const rise = pulse(t, 0.12, 0.48, 0.52, 0.88)
  const rest = R.kinematics(id, p)
  const drop = 34 * dip,
    shift = side ? -dir * 28 * dip : 0
  const len = 1 - (side ? 0 : 0.061 * dip)
  let r: RigPose = {
    ...p,
    u: { ...p.u, dx: p.u.dx + shift, dy: p.u.dy + drop - 117 * fly, waist: p.u.waist - shift * 0.31 },
    label: 'Прыжок',
  }
  for (const k of ['ra', 'la'] as const) {
    const leg = k === 'ra' ? 'rl' : 'll'
    const out = (k === 'ra' ? -1 : 1) * (v >= 3 && v <= 5 ? -1 : 1)
    const forward = side ? dir : out
    const leading = k === near(v)
    // Keep both ankles at their original coordinates during load and landing.
    const { s, e, w } = rest.limbs[leg],
      a = dist(s, e) * len,
      b = dist(e, w) * len
    const root: RigPoint = [s[0] + shift, s[1] + drop]
    const d = dist(root, w),
      axis = angle(root, w)
    const bend = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))) / rad
    const thigh = axis - forward * bend
    const knee: RigPoint = [root[0] + a * Math.cos(thigh * rad), root[1] + a * Math.sin(thigh * rad)]
    const shin = angle(knee, w)
    r = R.projectBone(
      id,
      r,
      leg,
      thigh - forward * (leading ? 21 : 12) * fly,
      shin + forward * 19 * fly,
      forward * 9 * fly,
      len,
      len,
    )
    const spread = !profile(v)
    const armDir = spread ? out : dir
    const swing = spread ? 119 : leading ? 115 : 93
    const reach = side && !leading ? 0.84 : 1
    const windup = spread ? 5 : 20
    const arm = rest.limbs[k]
    const upper = angle(arm.s, arm.e),
      lower = angle(arm.e, arm.w)
    r = R.projectBone(
      id,
      r,
      k,
      upper + (90 - upper - armDir * swing) * rise + armDir * windup * dip,
      lower + (90 - lower - armDir * (swing + 17)) * rise + armDir * 8 * dip,
      -armDir * (swing + 12) * rise,
      1,
      1 - (1 - reach) * rise,
    )
  }
  return r
}

export function sampleAction(
  id: CharacterId,
  p: RigPose,
  kind: string,
  t: number,
  startView = p.view,
): RigPose {
  if (kind === 'jump') return jump(id, p, t)
  // Keep the anatomical hand chosen on the first frame across keyed turns.
  const k = activeArm(kind, startView)
  if (!p.view && k === activeArm(kind, 0)) return R.action(id, p, kind, t)
  if (kind === 'wave' || kind === 'like' || kind === 'point') return gesture(id, p, kind, t, k)
  if (kind === 'drink') return drink(id, p, t, k)
  if (kind === 'curl') return curl(id, p, t, k)
  if (kind === 'phone') return phone(id, p, t, k)
  return R.action(id, p, kind, t)
}
