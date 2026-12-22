import { changeView, foot, hand, mixPose, setHand } from '../rig'
import type { CharacterId, Limb, RigBone, RigFace, RigPose } from '../rig'
import { ease } from './animation'
import type { Easing } from './animation'
import type { Actor, Frame } from './model'

// Arm/leg keys drive the joint chain, including the angle at the wrist/ankle.
// The drawing attached at its end is a separate, optional animation channel.
const tips = { ra: 'rh', la: 'lh', rl: 'rf', ll: 'lf' } as const
const joints = Object.keys(tips) as Limb[]
const faceKeys = {
  head: ['turn', 'pitch', 'roll'],
  eyes: ['look', 'lookFix', 'gazeX', 'gazeY', 'blinkL', 'blinkR', 'converge', 'pupil'],
  brows: ['brow', 'browL', 'browR', 'tiltL', 'tiltR', 'arch'],
  mouth: ['mouth', 'jaw', 'smile', 'smirk', 'wide', 'voice', 'teeth', 'tongue'],
  expression: ['emo', 'sweat', 'cheeks'],
} as const satisfies Record<string, readonly (keyof RigFace)[]>
export const partNames = {
  ra: 'Правая рука',
  la: 'Левая рука',
  rh: 'Правая кисть',
  lh: 'Левая кисть',
  rl: 'Правая нога',
  ll: 'Левая нога',
  rf: 'Правая стопа',
  lf: 'Левая стопа',
  hip: 'Таз',
  torso: 'Корпус',
  head: 'Голова',
  view: 'Ракурс',
  eyes: 'Глаза',
  brows: 'Брови',
  mouth: 'Рот',
  expression: 'Эмоция',
}
export type BodyPart = keyof typeof partNames
export const allParts = Object.keys(partNames) as BodyPart[]
export interface PartTween {
  start: number
  end: number
  actor: string
  parts: readonly BodyPart[]
  mode: Easing
  link?: boolean
  keepContacts?: boolean
}

export function channels(parts: readonly BodyPart[]) {
  const selected = new Set(parts)
  const move = joints.filter((k) => selected.has(k))
  const limbs = joints.filter((k) => selected.has(k) || selected.has(tips[k]))
  const hands = (['ra', 'la'] as const).filter((k) => selected.has(tips[k]))
  const feet = (['rl', 'll'] as const).filter((k) => selected.has(tips[k]))
  const face = (Object.keys(faceKeys) as (keyof typeof faceKeys)[]).filter((k) => selected.has(k))
  const body = selected.has('hip') || selected.has('torso')
  return { selected, move, limbs, hands, feet, face, body }
}
type Channels = ReturnType<typeof channels>
type KeyActor = Actor & { rig: RigPose }
export type PartPreview = {
  frames: Frame[]
  changed: number
  error?: string
  canLink?: boolean
  contacts?: number
  source?: Frame[]
  options?: PartTween
}
export function partRange(index: number, anchor: number | null, length: number): [number, number] {
  if (anchor != null && anchor !== index) return [Math.min(anchor, index), Math.max(anchor, index)]
  // With no selection use up to five intervening drawings. From the last
  // two frames, look backwards so the current pose can still be an endpoint.
  if (index + 2 >= length) return [Math.max(0, length - 7), length - 1]
  return [index, Math.min(index + 6, length - 1)]
}

function patchBody(p: RigPose, sample: RigPose, c: Channels, face: RigFace) {
  const u = { ...p.u }
  let q = p.q
  if (c.selected.has('torso')) {
    u.waist = sample.u.waist
    u.chest = sample.u.chest
  }
  if (c.selected.has('hip')) {
    u.hip = sample.u.hip
    u.dx = sample.u.dx
    u.dy = sample.u.dy
  }
  if (c.face.length) {
    q = { ...q }
    for (const name of c.face)
      for (const k of faceKeys[name]) {
        if (face[k] === undefined) delete q[k]
        else Object.assign(q, { [k]: face[k] })
      }
    if (c.selected.has('head')) {
      u.neck = sample.u.neck
      u.head = q.roll
    }
  }
  const next: RigPose = { ...p, q, u }
  if (c.body && p.u.pair && sample.u.pair) u.pair = sample.u.pair
  if (c.body && p.u.pushup && sample.u.pushup)
    next.opt = { ...p.opt, pushupDepth: sample.opt.pushupDepth, pushupMix: sample.opt.pushupMix }
  return next
}

// Keep per-frame clipping and depth on the untouched side. Interpolated
// keys may explicitly move just one sleeve in front of the face.
function armDepth(p: RigPose, sample: RigPose, k: 'ra' | 'la') {
  let opt = p.opt
  for (const key of ['layers', 'front', 'behind', 'overFace']) {
    const src = sample.opt[key] as Record<string, unknown> | undefined
    const dst = opt[key] as Record<string, unknown> | undefined
    if (src?.[k] === dst?.[k]) continue
    if (opt === p.opt) opt = { ...p.opt }
    const order = { ...dst }
    if (src?.[k] === undefined) delete order[k]
    else order[k] = src[k]
    if (Object.keys(order).length) opt[key] = order
    else delete opt[key]
  }
  return opt
}
// The solver materializes optional defaults even for two identical poses.
// Avoid adding empty overrides and undo entries for a still drawing.
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)
function sameBone(a: RigBone, b: RigBone) {
  if (a.pin !== b.pin || a.layer !== b.layer || a.reverse !== b.reverse) return false
  if (a.pin) return same(a, b)
  return (
    Math.abs(a.swing - b.swing) < 1e-8 &&
    Math.abs(a.fold - b.fold) < 1e-8 &&
    Math.abs(a.roll - b.roll) < 1e-8 &&
    Math.abs((a.lenA ?? 1) - (b.lenA ?? 1)) < 1e-8 &&
    Math.abs((a.lenB ?? 1) - (b.lenB ?? 1)) < 1e-8
  )
}
function applyChannels(
  id: CharacterId,
  p: RigPose,
  sample: RigPose,
  c: Channels,
  face: RigFace,
): RigPose {
  const next = patchBody(p, sample, c, face)
  for (const k of c.move) {
    const bone = sample.u[k],
      original = p.u[k]
    if (!sameBone(bone, original)) next.u[k] = { ...bone }
    if (k === 'ra' || k === 'la') next.opt = armDepth(next, sample, k)
  }
  for (const k of c.hands) {
    const before = hand(id, p, k),
      shape = hand(id, sample, k)
    const target = { ...shape, guides: before.guides, pin: before.pin }
    if (same(before, target)) continue
    const joint = setHand(id, next, k, target)
    next.u.fingers = { ...next.u.fingers, [k]: joint.u.fingers?.[k] }
    if (k === 'la' && joint.details?.watch !== next.details?.watch)
      next.details = { ...next.details, watch: joint.details?.watch }
  }
  // The wrist goal uses the socket of the hand actually present on this
  // drawing. A gesture on the opposite side must retain its own socket.
  for (const k of c.limbs) {
    if (next.u.pair || (k !== 'ra' && k !== 'la')) continue
    const joint = next.u[k]
    const socket =
      joint.pin && joint.anchor === 2
        ? setHand(id, next, k, hand(id, next, k)).u.gripOffsets?.[k]
        : undefined
    if (socket) next.u.gripOffsets = { ...next.u.gripOffsets, [k]: socket }
    else if (next.u.gripOffsets?.[k]) {
      next.u.gripOffsets = { ...next.u.gripOffsets }
      delete next.u.gripOffsets[k]
      if (!Object.keys(next.u.gripOffsets).length) delete next.u.gripOffsets
    }
  }
  for (const k of c.feet) {
    const before = foot(id, p, k),
      target = foot(id, sample, k)
    // Never copy an endpoint's footwear, support lock or debug guides.
    if (
      (['rock', 'flex', 'tip', 'phase', 'dir', 'view'] as const).every(
        (name) => before[name] === target[name],
      )
    )
      continue
    const { rock, flex, tip, phase, dir, view } = target
    next.u.feet = {
      ...next.u.feet,
      [k]: {
        ...p.u.feet?.[k],
        rock,
        flex,
        tip,
        phase,
        dir,
        view,
        model: before.model,
        guide: before.guide,
      },
    }
  }
  return next
}

export function previewPart(frames: Frame[], opts: PartTween): PartPreview {
  const { start, end, actor, mode } = opts
  const list = frames.slice(start, end + 1)
  const fail = (error: string, canLink = false): PartPreview => ({
    frames: list,
    changed: 0,
    error,
    canLink,
  })
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end >= frames.length ||
    end - start < 2
  ) {
    return fail('Выберите два ключевых кадра и хотя бы один кадр между ними.')
  }
  const first = list[0].layers.find((l) => l.kind === 'actor' && l.id === actor)
  if (!first || first.kind !== 'actor') return fail('Выберите персонажа в начальном кадре.')
  const id = first.character,
    c = channels(opts.parts)
  if (!c.selected.size) return fail('Отметьте хотя бы одну часть тела.')
  const action = first.rig?.u.pair?.kind ?? (first.rig?.u.pushup ? 'pushup' : null)
  const track: KeyActor[] = []
  let relink = false
  for (const [i, frame] of list.entries()) {
    const error = (message: string) => fail(`Кадр ${start + i + 1}. ${message}`)
    let layer = frame.layers.find((l) => l.id === actor)
    if (!layer) {
      const same = frame.layers.filter((l) => l.kind === 'actor' && l.character === id)
      if (
        same.length !== 1 ||
        list[0].layers.filter((l) => l.kind === 'actor' && l.character === id).length !== 1
      )
        return error(
          same.length
            ? 'Несколько одинаковых персонажей. Выберите диапазон с одним и тем же слоем.'
            : 'Здесь нет выбранного персонажа.',
        )
      relink = true
      layer = same[0]
    }
    if (layer.kind !== 'actor' || layer.character !== id) return error('На этом слое другой персонаж.')
    if (layer.hidden) return error('Персонаж скрыт. Покажите его или измените диапазон.')
    if (layer.locked && i !== 0 && i !== list.length - 1)
      return error('Слой заблокирован. Разблокируйте его или измените диапазон.')
    const p = layer.rig
    if (!p)
      return error(
        'У этой позы нет скелета. Выделите отрезок и выберите «Суставы» → «Включить суставы» в свойствах героя.',
      )

    const exercise = p.u.pair?.kind ?? (p.u.pushup ? 'pushup' : null)
    if (c.limbs.length || c.body || c.selected.has('view')) {
      if (exercise !== action)
        return error(
          'Здесь начинается или заканчивается упражнение. Выберите ключи в пределах одного упражнения.',
        )
      // Two-handed equipment and the four floor contacts are solved as
      // one constraint. Face and finger-only edits can remain independent.
      if (
        exercise &&
        (c.body || c.move.some((k) => k === 'ra' || k === 'la' || exercise === 'pushup'))
      ) {
        const required: BodyPart[] =
          exercise === 'pushup' ? ['hip', 'torso', 'ra', 'la', 'rl', 'll'] : ['hip', 'torso', 'ra', 'la']
        const missing = required.filter((k) => !c.selected.has(k))
        if (missing.length)
          return error(
            'Для этого упражнения также отметьте ' +
              missing.map((k) => '«' + partNames[k] + '»').join(', ') +
              ' или нажмите «Выбрать всё».',
          )
      }
    }
    for (const k of c.hands)
      if (i && hand(id, p, k).prop !== hand(id, track[0].rig, k).prop)
        return error(
          'В руке меняется предмет. Выберите отрезок с одним предметом или меняйте только руку.',
        )
    track.push(layer as KeyActor)
  }
  if (relink && !opts.link)
    return fail('У персонажа разные слои в этих кадрах. Проверьте их перед объединением движения.', true)

  const ticks = [0],
    last = track.length - 1
  for (let i = 1; i <= last; i++) ticks.push(ticks[i - 1] + list[i - 1].ticks)

  // Give a planted foot or fixed grip its own key interval. The head,
  // opposite limb and face continue along their original paths.
  const contact = new Set<number>()
  const main = new Set(c.selected)
  const passes: { mask: Channels; stops: number[] }[] = []
  for (const k of c.selected.has('view') ? joints : c.move) {
    if (action === 'pushup' || (action && (k === 'ra' || k === 'la'))) continue
    const stops = [0]
    for (let i = 1; i < last; i++)
      if (fixed(track[i], k)) {
        stops.push(i)
        contact.add(i)
      }
    if (stops.length === 1 || opts.keepContacts === false || !c.move.includes(k)) continue
    const bound: BodyPart[] = [k]
    if (c.selected.has(tips[k])) bound.push(tips[k])
    for (const name of bound) main.delete(name)
    passes.push({ mask: channels(bound), stops: [...stops, last] })
  }
  if (main.size) passes.unshift({ mask: channels([...main]), stops: [0, last] })
  const result = list.slice()
  for (const { mask, stops } of passes) {
    for (let block = 1; block < stops.length; block++) {
      const a = stops[block - 1],
        b = stops[block]
      const from = track[a].rig,
        to = track[b].rig
      const views = new Map<number, [RigPose, RigPose]>()
      for (let i = a + 1; i < b; i++) {
        const frame = result[i]
        const target = frame.layers.find((l) => l.id === track[i].id) as KeyActor
        const pose = target.rig
        const t = ease((ticks[i] - ticks[a]) / (ticks[b] - ticks[a]), mode)
        try {
          const sample = samplePose(id, from, to, pose, t, mask, views, opts.keepContacts !== false)
          if (!same(sample, pose))
            result[i] = {
              ...frame,
              layers: frame.layers.map((l) => (l === target ? { ...target, rig: sample } : l)),
            }
        } catch (e) {
          return fail(
            `Кадр ${start + i + 1}. ${e instanceof Error ? e.message : 'Не удалось соединить эти позы.'}`,
            relink,
          )
        }
      }
    }
  }
  return {
    frames: result,
    changed: result.filter((frame, i) => frame !== list[i]).length,
    canLink: relink,
    contacts: contact.size,
    source: frames,
    options: opts,
  }
}

function fixed(actor: KeyActor, k: Limb) {
  const bone = actor.rig.u[k]
  return bone.pin && bone.anchor > 0
}

// Face angles are relative to the viewer. Limb angles are relative to the
// existing projection unless a change of body view was explicitly selected.
function samplePose(
  id: CharacterId,
  from: RigPose,
  to: RigPose,
  p: RigPose,
  t: number,
  c: Channels,
  views: Map<number, [RigPose, RigPose]>,
  keepContacts: boolean,
) {
  const turn =
    c.selected.has('view') && !(keepContacts && joints.some((k) => p.u[k].pin && p.u[k].anchor > 0))
  const project = !turn && (c.limbs.length || c.body) && (p.view !== from.view || p.view !== to.view)
  let sample: RigPose
  let face: RigFace
  let base = p
  if (project) {
    const v = p.view
    if (!views.has(v))
      views.set(v, [
        from.view === v ? from : changeView(id, from, v),
        to.view === v ? to : changeView(id, to, v),
      ])
    const keys = views.get(v)!
    sample = mixPose(id, keys[0], keys[1], t)
    face = c.face.length ? mixPose(id, from, to, t).q : sample.q
  } else {
    sample = mixPose(id, from, to, t)
    face = sample.q
    if (turn && sample.view !== p.view) {
      const turned = changeView(id, p, sample.view)
      base = { ...turned, q: p.q, u: { ...turned.u, head: p.q.roll } }
    }
  }
  return applyChannels(id, base, sample, c, face)
}
