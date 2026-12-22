import { z } from 'zod'

// The shared gesture names belong to the five-finger rig. English identifiers
// refer to individual actors' existing contact drawings in the same rig.
const common = [
  'Ладонь',
  'Свободная кисть',
  'Полукулак',
  'Кулак',
  'Лайк',
  'Гриф',
  'Хват',
  'За ручку',
  'Телефон',
  'На поясе',
  'Щепоть',
  'Окей',
  'Предлагает',
  'Манит',
  'Позвони',
  '1',
  '2',
  '3',
  '4',
  '5',
]
const fallback = {
  free: 'Свободная кисть',
  fist: 'Кулак',
  open: '5',
  one: '1',
  offer: 'Предлагает',
  phone: 'Телефон',
  text: 'Телефон',
  grip: 'Гриф',
  watch: 'Полукулак',
  spread: '5',
  run: 'Кулак',
  listen: '5',
  quiet: '1',
  cross: 'На поясе',
  wheel: 'Гриф',
  cup: 'За ручку',
  type: 'Свободная кисть',
  strap: 'Гриф',
  coffee: 'Хват',
  bottle: 'Хват',
  pad: 'Хват',
  receipt: 'Гриф',
  wallet: 'Хват',
  key: 'Гриф',
  tool: 'Гриф',
  cloth: 'Хват',
}
const digits = ['index', 'middle', 'ring', 'pinky', 'thumb']
const joints = ['base', 'mid', 'tip']
const percent = z.number().finite().min(0).max(100)
const angle = z.number().finite().min(-54).max(54)
const fraction = z.number().finite().min(-0.2).max(1.2)
const digit = z.union([
  percent,
  z.strictObject({
    bend: percent.optional(),
    splay: z.number().finite().min(-24).max(24).optional(),
    base: angle.optional(),
    mid: angle.optional(),
    tip: angle.optional(),
  }),
])
const hand = z.strictObject({
  gesture: z.enum([...common, ...Object.keys(fallback)]).optional(),
  view: z.int().min(1).max(18).optional(),
  prop: z.int().min(0).max(39).optional(),
  auto: z.boolean().optional(),
  flat: z.boolean().optional(),
  spread: percent.optional(),
  fingers: z.strictObject(Object.fromEntries(digits.map((k) => [k, digit.optional()]))).optional(),
  pin: z.union([z.boolean(), z.tuple([fraction, fraction])]).optional(),
})
const pair = z.strictObject({
  type: z.enum(['bar', 'rail']).optional(),
  level: percent.optional(),
  gap: z.number().finite().min(-24).max(24).optional(),
  show: z.boolean().optional(),
})
export const handsSchema = z.strictObject({
  right: hand.optional(),
  left: hand.optional(),
  pair: pair.nullable().optional(),
})

export const handsPrompt = `hands задаёт кисти самого героя. Поля right и left независимы, указывай только изменения. Пример {"right":{"gesture":"Ладонь","view":5,"spread":36,"fingers":{"index":0,"thumb":{"bend":25,"splay":8,"tip":-5}}},"left":{"prop":4,"auto":false,"pin":[0.56,0.44]}}.
gesture — строго одно из ${common.join(', ')} (цифры строкой). view от 1 до 8 по кругу: тыл, тыл ¾, ребро большого, ладонь ¾, ладонь, ладонь ¾ у мизинца, ребро мизинца, тыл ¾ у мизинца. 9/10 к нам/от нас, 11/12 тыл ¾ к нам/от нас, 13/14 ладонь ¾, 15/16 тыл слегка, 17/18 ладонь слегка. flat:true для упора ладонью (2,3,7,8).
spread 0..100 разводит пальцы. fingers содержит index,middle,ring,pinky,thumb по выбору. Число или bend от 0 (прямой) до 100 (согнут), splay ±24° вбок, base/mid/tip ±54° поправки фаланг.
prop — номер предмета, 0 отпустить. Хват подбирается сам. В профиль предметы 8 и 9 давай ближней руке (герой смотрит влево — левой, вправо — правой). Для собственной позы руки ставь auto:false. pin:true закрепляет точку хвата, [x,y] в долях рамки героя от левого верхнего угла задаёт цель, false снимает опору.
hands.pair для обеих рук анфас {"type":"bar","level":45,"gap":6}. bar штанга, rail турник, level подъём 0..100, gap ширина ±24, show:true метки опор. Дальше меняй только level или пальцы. Сними снаряд через pair:null перед отдельным жестом.`

const flatViews = [2, 3, 7, 8]
const sideName = (k) => (k === 'ra' ? 'Правая кисть' : 'Левая кисть')
function note(notes, msg) {
  if (!notes.includes(msg)) notes.push(msg)
}

function chooseView(want, allowed, key, notes) {
  if (allowed.includes(want)) return want
  const face = want <= 8 ? want : [1, 1, 2, 8, 4, 6, 2, 8, 4, 6][want - 9]
  const score = (v) => Math.min(Math.abs(v - face), 8 - Math.abs(v - face))
  const best = allowed.reduce((x, v) => (score(v) < score(x) ? v : x))
  note(notes, `${sideName(key)}. Ракурс ${want} заменён на ${best} для этого хвата.`)
  return best
}

// The preset for a new object is the base. Merge only the named digits and
// joint offsets, including zeros. Never regenerate the four unaffected fingers.
function adjustFingers(api, id, state, k, cue) {
  if (cue.spread === undefined && !cue.fingers) return state
  const q = api.hand(id, state, k)
  const b = q.b.slice(),
    a = q.a.slice(),
    j = q.j.map((row) => row.slice())
  for (const [i, name] of digits.entries()) {
    const f = cue.fingers?.[name]
    if (f === undefined) continue
    if (typeof f === 'number') b[i] = f
    else {
      b[i] = f.bend ?? b[i]
      a[i] = f.splay ?? a[i]
      for (const [s, key] of joints.entries()) j[i][s] = f[key] ?? j[i][s]
    }
  }
  return api.setHand(id, state, k, { a, b, j, s: cue.spread ?? q.s })
}

function pairPose(api, id, state, cue, notes) {
  const old = state.u.pair
  if (cue === undefined) return state
  if (cue === null) return old ? api.pair(id, state, null, 0, false, 0) : state
  const kind = cue.type ?? old?.kind
  if (!kind) {
    note(notes, 'Для нового снаряда нужны bar или rail. Поза сохранена.')
    return state
  }
  const prev = old?.kind === kind ? old : undefined
  let front = state
  if (state.gait) {
    const rest = api.neutral(id, 0)
    front = {
      ...rest,
      q: state.q,
      outfit: state.outfit,
      u: { ...rest.u, head: state.u.head, feet: state.u.feet },
    }
    note(notes, 'Для снаряда персонаж остановился и встал анфас.')
  } else if (state.view !== 0) {
    front = api.changeView(id, state, 0)
    note(notes, 'Для хвата двумя руками корпус повёрнут анфас.')
  }
  return api.pair(
    id,
    front,
    kind,
    cue.level ?? prev?.level ?? 0,
    cue.show ?? prev?.show ?? false,
    cue.gap ?? prev?.gap ?? 0,
  )
}

function pinGrip(api, id, state, k, pin, notes) {
  const point = Array.isArray(pin) ? [pin[0] * 854, pin[1] * 1012] : undefined
  const out = pin ? api.gripPin(id, state, k, point) : state
  const arm = out.u[k]
  if (!arm.pin || arm.anchor !== 2 || !arm.aim) return out
  // IK projects unreachable contact points onto the reach circle. Keep the
  // actual attainable point, so scrubbing or unpinning cannot produce a pop.
  const actual = api.resolve(id, out).hands[k]?.socket
  if (!actual || Math.hypot(actual[0] - arm.aim[0], actual[1] - arm.aim[1]) < 0.45) return out
  note(notes, `${sideName(k)}. Точка хвата перенесена в пределы досягаемости.`)
  return api.gripPin(id, out, k, actual)
}

const dorsal = (v) => [1, 2, 8, 9, 10, 11, 12, 15, 16].includes(v)
const nearSide = (view, k) => (k === 'la') === view < 4
function profileView(view, k, n, allowed) {
  if (!view) return undefined
  if (n === 7) return 4
  const near = nearSide(view, k)
  if (n <= 2 && (view === 2 || view === 6)) return near ? 3 : 7
  if (view === 4) return n <= 2 ? 1 : allowed.includes(5) ? 5 : 2
  if (near) return 2
  return allowed.includes(6) ? 6 : allowed.includes(4) ? 4 : 2
}

// Props 1–7 only supply head-on presets. In a turn borrow the matching arm
// from a cross-body grip or an outward open palm, keeping the real prop's art.
function posedGrip(api, id, state, k, n, v) {
  const view = state.view
  const outward = n <= 2 || n === 7 ? !nearSide(view, k) : !dorsal(v)
  const proxy = outward ? 24 : n === 5 || n === 6 ? 10 : 16
  const source = view && n <= 7 ? proxy : n
  let out = api.grip(id, state, k, source)
  if (source !== n) {
    out = api.setHand(id, out, k, { prop: n, v })
    if (state.label === undefined) delete out.label
    else out.label = state.label
  }
  const q = api.hand(id, out, k)
  if (v && n > 2 && n !== 7 && dorsal(q.v) !== dorsal(v)) {
    const align = view ? proxy : outward ? 5 : 4
    const { hfPreset, ...arm } = api.grip(id, state, k, align).u[k]
    out = { ...out, u: { ...out.u, [k]: arm } }
  }
  if (view === 4 || (view >= 2 && view <= 6 && !nearSide(view, k))) {
    // All actors use layer for the hand itself. Some sleeves also consult
    // the front/behind switches, others read layers directly.
    const opt = out.opt
    out.u[k].layer = 'far'
    opt.layers = { ...opt.layers, [k]: 'back' }
    opt.behind = { ...opt.behind, [k]: true }
    opt.front = { ...opt.front, [k]: false }
  }
  return out
}

function setItem(api, id, state, k, cue, old, notes) {
  const n = cue.prop ?? old.prop
  const allowed = api.handAllowed(n)
  const same = old.prop === n
  const automatic = cue.auto ?? !same
  const want = cue.view ?? (same ? old.v : automatic ? profileView(state.view, k, n, allowed) : undefined)
  const v = want && chooseView(want, allowed, k, notes)
  const flip = same && n > 2 && n !== 7 && dorsal(old.v) !== dorsal(v)
  const active = cue.auto ?? (!same || flip)
  const fit = active && !state.u[k].pin
  if (active && !fit) note(notes, `${sideName(k)}. Сохранена точка фиксации.`)
  let out = fit ? posedGrip(api, id, state, k, n, v) : api.setHand(id, state, k, { prop: n })
  const base = api.hand(id, out, k)
  const desired = cue.gesture && (fallback[cue.gesture] ?? cue.gesture)
  if ((desired && desired !== base.p) || cue.flat) {
    note(
      notes,
      `${sideName(k)}. Для «${api.props[n]}» сохранён жест «${base.p}». Отпустить предмет можно через prop:0.`,
    )
  }
  if (fit && same) {
    out = api.setHand(id, out, k, { v, a: old.a, b: old.b, j: old.j, s: old.s })
  } else if (v && v !== base.v) out = api.setHand(id, out, k, { v })
  return out
}

const drawnItems = new Set([
  'phone',
  'text',
  'cup',
  'strap',
  'coffee',
  'bottle',
  'pad',
  'receipt',
  'wallet',
  'key',
  'tool',
  'cloth',
  'wheel',
])
function holdsItem(state, k, q) {
  return q.prop || (!q.flat && drawnItems.has(state.opt.hands[k]))
}

function freeHand(api, id, state, k, cue, old, notes) {
  const requested = cue.gesture
  const useNative =
    requested &&
    fallback[requested] &&
    !cue.flat &&
    cue.prop === undefined &&
    api.gestures(id).some((g) => g.id === requested)
  let out = state
  if (useNative) out = api.setGesture(id, out, k, requested)
  let p = useNative ? undefined : (fallback[requested] ?? requested)
  if (p && fallback[requested] && !cue.flat && cue.prop === undefined) {
    note(notes, `${sideName(k)}. Для этого персонажа выбран общий жест «${p}».`)
  }
  if (cue.flat) p = 'Ладонь'
  // Custom actor gestures can include a drawn prop even when q.prop is zero.
  // Switching back to the shared hand removes the actor-specific artwork too.
  const drop = cue.prop === 0 && holdsItem(state, k, old)
  if (p || drop) {
    const special = out.opt.hands[k] && out.opt.hands[k] !== 'free'
    if (special || old.prop) out = { ...out, opt: { ...out.opt, hands: { ...out.opt.hands, [k]: 'free' } } }
    if (!p && (old.prop || special)) p = 'Свободная кисть'
  }
  const patch = {}
  if (p) patch.p = p
  if (drop || p) patch.prop = 0
  if (cue.flat !== undefined) patch.flat = cue.flat
  if (cue.view !== undefined || cue.flat) {
    const want = cue.view ?? (flatViews.includes(old.v) ? old.v : 2)
    patch.v = cue.flat ? chooseView(want, flatViews, k, notes) : want
  }
  if (Object.keys(patch).length) out = api.setHand(id, out, k, patch)
  return out
}

function poseSide(api, id, state, k, cue, notes) {
  if (state.u.pair) {
    if (
      cue.prop ||
      cue.flat ||
      cue.pin !== undefined ||
      (cue.view && cue.view !== 1) ||
      (cue.gesture && cue.gesture !== 'Гриф')
    ) {
      note(notes, `${sideName(k)} держит общий гриф. Для отдельного жеста снимите снаряд через pair:null.`)
    }
    return adjustFingers(api, id, state, k, cue)
  }
  const old = api.hand(id, state, k)
  const release =
    cue.prop === 0 && holdsItem(state, k, old) && state.u[k].anchor === 2 && cue.pin === undefined
  if ((cue.pin === false || release) && state.u[k].pin) state = api.gripPin(id, state, k, false)
  let next = state
  if (cue.prop ?? old.prop) {
    if (cue.prop || cue.gesture || cue.view || cue.flat || cue.auto)
      next = setItem(api, id, state, k, cue, old, notes)
  } else next = freeHand(api, id, state, k, cue, old, notes)
  next = adjustFingers(api, id, next, k, cue)
  return pinGrip(api, id, next, k, cue.pin, notes)
}

export function poseHands(api, id, pose, hands, notes = []) {
  let out = { ...pose }
  const parsed = handsSchema.safeParse(hands ?? {})
  if (!parsed.success) {
    note(notes, 'Пропущены неизвестные параметры кистей или значения вне диапазона.')
    return out
  }
  const cue = parsed.data
  try {
    out = pairPose(api, id, out, cue.pair, notes)
  } catch {
    note(notes, 'Не удалось закрепить снаряд. Сохранена прежняя поза.')
  }
  for (const [side, k] of [
    ['right', 'ra'],
    ['left', 'la'],
  ]) {
    if (!cue[side]) continue
    try {
      out = poseSide(api, id, out, k, cue[side], notes)
    } catch {
      note(notes, `${sideName(k)}. Сохранено предыдущее положение из-за несовместимых параметров.`)
    }
  }
  return out
}
