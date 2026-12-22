import type { Actor } from '../../core/model'
import type { CharacterId, RigPoint, RigRender } from '../types'
import type { Performance, Sample, StoryPlan } from '../storyboard'
import dictionary from '../plan.json'
import { frameKeys } from './pose'
import { activeTracks, lane, motionInfo } from './motions.mjs'
import { motionIntent } from './motionIntent.mjs'

// Inspect the displayed keys, not just their requested time. A short hold or
// a repeated nod may return to its starting pose at 0, 0.5 and 1.
export function reviewSamples(seq: Sample[], roles: Performance[]) {
  if (seq.length < 2) return seq
  const picks = new Set<number>()
  const last = seq.length - 1
  const add = (t: number) => picks.add(Math.round(t * last))
  for (const t of [0, 0.5, 1]) add(t)
  for (const role of roles) {
    for (const key of frameKeys(role.keys, seq.length) ?? []) add(key.at)
    for (const track of activeTracks(role)) {
      const begin = track.start ?? 0,
        end = track.end ?? 1,
        period = (end - begin) / (track.repeat ?? 1)
      // A cycle is sampled at most nine times irrespective of frame rate. Also
      // examine the last cycle, where a held end can differ from the first one.
      for (let i = 0; i <= 8; i++) {
        add(begin + (period * i) / 8)
        if ((track.repeat ?? 1) > 1) add(end - (period * i) / 8)
      }
    }
  }
  return [...picks].sort((a, b) => a - b).map((i) => seq[i])
}

type Brief = { cast: CharacterId[]; prompt?: string; mode: string }
type Reading = { value: number[]; scale?: number; finger?: number[] }
type Head = { a: Actor; at: RigPoint }
const sides = ['ra', 'la'] as const
const offset = (p: RigPoint, o: RigPoint) => [p[0] - o[0], p[1] - o[1]]
function spread(a: number[], b: number[]) {
  let peak = 0
  for (let i = 0; i < Math.min(a.length, b.length); i++) peak = Math.max(peak, Math.abs(a[i] - b[i]))
  return peak
}
function fingerShape(d: RigRender, k: 'ra' | 'la', scale: number) {
  const hand = d.hands[k]
  if (!hand) return
  const q = hand.q,
    angle = (-d.solution.limbs[k].thetaEnd * Math.PI) / 180
  const c = Math.cos(angle),
    s = Math.sin(angle)
  // Measure the phalanges in the palm's local frame. Moving the arm, zooming
  // or twisting the wrist must not count as a second finger shape.
  const value = hand.fingers.flatMap((f) =>
    f.points.slice(1).flatMap((p) => {
      const [x, y] = offset(p, hand.wrist)
      return [x * c - y * s, x * s + y * c]
    }),
  )
  const finger = [...q.b, q.s, ...q.a.map((x) => 2 * x), ...q.j.flat().map((x) => 2 * x)]
  return { value, scale, finger }
}
function variation(a: Reading, b: Reading) {
  const movement = spread(a.value, b.value) * Math.min(a.scale ?? 1, b.scale ?? 1)
  return a.finger && b.finger ? Math.min(movement / 3, spread(a.finger, b.finger) / 8) : movement
}

// A channel that was easy to read in the draft must still be discernible
// after review. Use separate thresholds, so a modest reduction of amplitude
// is not treated as removal of a motion. No penalty for a still facial pose.
export function observeMotion(brief: Brief, plan: StoryPlan, w: number, h: number) {
  const intent = motionIntent(brief)
  const roles = plan.beats.map((beat) => [beat, ...(beat.parallel ?? [])])
  const all = roles.flat()
  const targets = intent.signs
    ? intent.together
      ? brief.cast.slice(0, 2)
      : [
          intent.performer ?? all.find(
            (r) =>
              activeTracks(r).some((t) => motionInfo[t.motion].digits) ||
              r.keys?.some((k) => k.hands?.left?.fingers || k.hands?.right?.fingers),
          )?.actor,
        ].filter((v): v is CharacterId => !!v)
    : []
  const start = new Map<string, Reading>()
  const amplitudes = new Map<string, number>()
  let together = false,
    aligned = false
  function record(key: string, reading: Reading | undefined) {
    if (!reading) return
    const initial = start.get(key)
    if (!initial) {
      start.set(key, reading)
      return
    }
    const amount = variation(initial, reading)
    if (amount > (amplitudes.get(key) ?? 0)) amplitudes.set(key, amount)
  }
  function facePair(heads: Head[]) {
    if (!intent.facing || heads.length !== 2 || aligned) return
    together = true
    aligned = heads.every(({ a, at }, i) => {
      const [x, y] = offset(heads[1 - i].at, at)
      const angle = (a.angle * Math.PI) / 180
      const dx = (x * w * Math.cos(angle) + y * h * Math.sin(angle)) * (a.flip ? -1 : 1)
      const q = a.rig!.q
      const direction = q.turn >= 1 && q.turn <= 5 ? -1 : q.turn >= 7 ? 1 : 0
      if (direction) return direction * dx > 0
      return intent.facing === 'gaze' && q.turn === 0 && Math.abs(q.gazeX) >= 12 && q.gazeX * dx > 0
    })
  }
  function sample(index: number, a: Actor, d: RigRender, inFrame: (p: RigPoint) => boolean) {
    if (a.hidden || a.opacity <= 0.1) return
    const role = roles[index].find((r) => r.actor === a.character)
    if (!role) return
    const prefix = index + 1 + '.' + a.character + '.'
    const lanes = new Set(activeTracks(role).map(lane))
    const p = a.rig!,
      q = p.q
    // Compare physical displacements at the same short edge in every format.
    const px = (a.scale * 720) / Math.min(w, h)
    const signs = targets.includes(a.character)
    for (const k of sides) {
      const side = k === 'ra' ? 'right' : 'left'
      const j = d.solution.limbs[k]
      const wantedHand =
        role.keys?.some((key) => key.hands?.[side]?.fingers) || lanes.has('hand.' + side)
      const wantedArm = role.keys?.some((key) => key.body?.[k]) || lanes.has('arm.' + side)
      if (wantedHand && inFrame(d.hands[k]?.socket ?? j.w)) {
        const shape = fingerShape(d, k, px)
        record(prefix + 'hand.' + side, shape)
        if (signs) record(a.character + '.fingers.' + side, shape)
      }
      if (wantedArm && inFrame(j.w)) {
        const reach = { value: [...offset(j.w, j.s), ...offset(j.e, j.s)], scale: px / 10 }
        record(prefix + 'arm.' + side, reach)
        if (signs) record(a.character + '.wrist.' + side, reach)
      }
    }
    if (lanes.has('legs')) {
      const { rl, ll } = d.solution.limbs
      if ([rl, ll].some((l) => inFrame(l.e) || inFrame(l.w)))
        record(prefix + 'legs', {
          value: [rl, ll].flatMap((l) => [...offset(l.e, l.s), ...offset(l.w, l.s)]),
          scale: px / 10,
        })
    }
    if (lanes.has('torso') && inFrame(d.solution.body.chest))
      record(prefix + 'torso', { value: [p.u.chest, p.u.hip, p.u.waist, p.u.dx, p.u.dy], scale: 0.5 })
    if (!inFrame(d.solution.body.head)) return
    if (lanes.has('head'))
      record(prefix + 'head', { value: [q.turn * 15, q.roll, q.pitch, p.u.neck], scale: 0.25 })
    if (q.turn === 6) return // direct rear view hides the brows, eyes and mouth
    if (lanes.has('glance'))
      record(prefix + 'glance', { value: [q.look * 20, q.gazeX, q.gazeY, q.converge, q.pupil], scale: 0.1 })
    if (lanes.has('blink')) record(prefix + 'blink', { value: [q.blinkL, q.blinkR], scale: 0.05 })
    if (lanes.has('brows'))
      record(prefix + 'brows', { value: [q.brow * 20, q.browL, q.browR, q.tiltL, q.tiltR, q.arch], scale: 0.1 })
    if (lanes.has('mouth') && !role.text)
      record(prefix + 'mouth', {
        value: [q.mouth * 20, q.smile, q.jaw, q.wide, q.smirk, q.cheeks, +q.tongue * 20, +q.teeth * 20],
        scale: 0.1,
      })
  }
  function finish(report: (msg: string, amount: number) => void) {
    const missing: string[] = [],
      visible: string[] = [],
      clear: string[] = []
    for (const [key, amount] of amplitudes) {
      // Cross-beat peaks below are for interpreting the request, not extra
      // animation lanes to send back to the reviewer.
      if (!/^\d+\./.test(key)) continue
      if (amount >= 0.5) visible.push(key)
      if (amount >= 1.5) clear.push(key)
    }
    if (together && !aligned) {
      missing.push('facing')
      report(
        intent.facing === 'gaze'
          ? 'Взгляды героев не встречаются. Направьте их друг на друга.'
          : 'Герои не повернулись лицом друг к другу. Проверьте повороты головы с учётом отражения и позиций в кадре.',
        5,
      )
    }
    for (const id of targets) {
      const name = dictionary.actors[id]
      const peak = (part: string) =>
        Math.max(...['right', 'left'].map((s) => amplitudes.get(id + '.' + part + '.' + s) ?? 0))
      if (peak('fingers') < (intent.gentle ? 0.05 : 1)) {
        missing.push(id + '.fingers')
        report(
          name +
            ' · смена знаков пальцами не видна. Задайте разные сгибы пальцев и покажите кисть в кадре.',
          6,
        )
      }
      if (!intent.onlyDigits && peak('wrist') < (intent.gentle ? 0.05 : 1)) {
        missing.push(id + '.wrist')
        report(name + ' · при смене знаков рука почти неподвижна. Добавьте движение предплечья.', 3)
      }
    }
    return { missing, visible, clear }
  }
  return { facePair, sample, finish }
}
