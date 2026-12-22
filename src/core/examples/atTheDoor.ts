import { neutral, projectBone, setHand } from '../../rig'
import { blendBone } from '../../rig/choreo/motionMath'
import { project, shape } from '../model'
import type { Layer, Project } from '../model'
import { ease, move, picture, shot } from './shot'

// The two halves share a single location. The separator retracts into the
// call button as the camera reveals that the callers are standing together.
function splitScreen(doc: Project) {
  const box = (name: string, color: string, x: number, w: number) => ({
    ...shape(doc.format, 'box'),
    name,
    color,
    x,
    w,
    h: 1350,
    round: 0,
  })
  const warm = box('Тёплый свет', '#ffa955', 270, 540)
  const cool = box('Холодный свет', '#4b78dc', 810, 540)
  const line = box('Разделитель', '#fff9ee', 540, 5)
  const call = picture(doc, 'Звонок', 180, 180, (c) => {
    c.beginPath()
    c.arc(90, 90, 86, 0, Math.PI * 2)
    c.fillStyle = '#168069'
    c.fill()
    c.strokeStyle = '#fff9ee'
    c.lineWidth = 7
    c.stroke()
    c.fillStyle = '#ffffff'
    c.fill(
      new Path2D(
        'M47 46 Q52 41 65 42 Q71 42 73 49 L79 69 Q80 74 75 78 L67 85 Q75 104 96 113 L105 103 Q109 99 115 101 L134 108 Q139 110 139 116 Q139 129 133 135 Q127 141 114 138 C78 131 48 101 42 65 Q40 52 47 46Z',
      ),
    )
  })
  return (actors: Layer[], reveal = 0): Layer[] => {
    if (reveal === 1) return actors
    const light = 1 - reveal
    const top = 285
    return [
      { ...warm, opacity: light * 0.18 },
      { ...cool, opacity: light * 0.24 },
      ...actors,
      { ...line, y: top + (675 - top) * light, h: 1350 * light, opacity: light },
      { ...call, y: top, scale: 0.44 * (1 - 0.65 * reveal), opacity: light },
    ]
  }
}

export function atTheDoor() {
  const doc = project('Я у входа', '4:5', 12, false)
  doc.scenes = []
  const split = splitScreen(doc)
  const left = [350, 739, 0.79] as const
  const right = [730, 739, 0.79] as const
  const close = { zoom: 1.5, y: 596 }
  const caller = (id: 'andrey' | 'alpha-andrey') => {
    const first = id === 'andrey'
    const side = first ? 1 : -1
    const toEar = first ? 'ra' : 'la'
    const free = first ? 'la' : 'ra'
    return (look: number, turn = 0, pivot = false, lower = 0, wave = -1) => {
      const pose = neutral(id, pivot ? (first ? 7 : 1) : 0)
      pose.q.gazeX = (first ? 1 : -1) * look
      pose.q.turn = (12 + (first ? -1 : 1) * turn) % 12
      if (!first && lower > 0.6) {
        pose.q.mouth = 3
        pose.q.smile = 45
        pose.q.cheeks = 48
      }
      const phone = setHand(id, pose, toEar, { prop: 10, v: 2 })
      const up = projectBone(
        id,
        phone,
        toEar,
        90 + 69 * side,
        90 + (pivot && !first ? 212 : 201) * side,
        -side * 104,
      )
      const mid = projectBone(id, phone, toEar, 90 + 43 * side, 90 + 196 * side, -93 * side, 1, 0.57)
      const held = blendBone(up.u[toEar], mid.u[toEar], lower)
      held.layer = 'over'
      const out = {
        ...phone,
        u: { ...phone.u, [toEar]: held },
        opt: { ...phone.opt, overFace: { [toEar]: true } },
      }
      if (wave < 0 || wave >= 23) return out
      // The elbow folds towards the viewer before the palm comes up.
      // Use the short projection at chest height to keep both halves clear.
      const bend = ease(wave, 0.5, 2.5) * (1 - ease(wave, 20.5, 22.5))
      const lift = ease(wave, 3, 7) * (1 - ease(wave, 16, 20))
      const sway = Math.sin(((wave - 5) * Math.PI) / 5)
      const goal = projectBone(
        id,
        out,
        free,
        90 - 45 * side,
        90 - (194 + sway * 4) * side,
        (-180 - sway * 9) * side,
      )
      const chest = projectBone(id, out, free, 90 + 23 * side, 90 - 93 * side, -146 * side, 1, 0.4)
      const waving = blendBone(blendBone(pose.u[free], chest.u[free], bend), goal.u[free], lift)
      waving.layer = 'over'
      return { ...out, u: { ...out.u, [free]: waving } }
    }
  }
  const a = caller('andrey'),
    b = caller('alpha-andrey')
  {
    const s = shot(
      doc,
      'vlad-door',
      'Алло',
      40,
      [
        [1, 18, 'andrey', 'Андрей, ты где?'],
        [20, 40, 'alpha-andrey', 'У входа. А ты?'],
      ],
      1,
    )
    const first = s.role('andrey', a(-54, -1), ...left, [
      move('oneBrow', 0, 0.53, 'left'),
      move('blink', 0.67, 0.81),
      move('breathe'),
    ])
    const second = s.role('alpha-andrey', b(-42, -1), ...right, [
      move('breathe'),
      move('blink', 0.28, 0.4),
      move('browLift', 0.52, 1),
    ])
    s.record((i) => ({ layers: split([first(i), second(i)]), camera: close }))
  }
  {
    const s = shot(doc, 'vlad-door', 'Махни рукой', 24, [[0, 24, 'andrey', 'Я тоже. Махни рукой!']], 1)
    const first = s.role('andrey', (i) => a(-54 + 54 * ease(i, 6, 16), i < 12 ? -1 : 0), ...left, [
      move('eyesWide', 0, 0.44),
      move('browLift', 0.42, 1),
      move('blink', 0.46, 0.61),
    ])
    const second = s.role(
      'alpha-andrey',
      (i) => b(-42 + 42 * ease(i, 11, 20), i < 16 ? -1 : 0),
      ...right,
      [move('oneBrow', 0, 0.67, 'left'), move('blink', 0.61, 0.77), move('breathe')],
    )
    s.record((i) => ({ layers: split([first(i), second(i)]), camera: close }))
  }
  {
    const s = shot(doc, 'vlad-door', 'Один подъезд', 36, [], 1)
    const first = s.role(
      'andrey',
      (i) => a(62 * ease(i, 21, 26), i < 26 ? 0 : i < 29 ? 1 : 2, i >= 31, 0, i - 4),
      ...left,
      [move('palm', 0.13, 0.72, 'left'), move('eyesWide', 0.65, 1)],
    )
    const second = s.role(
      'alpha-andrey',
      (i) => b(62 * ease(i, 19, 24), i < 24 ? 0 : i < 27 ? 1 : 2, i >= 29, 0, i),
      ...right,
      [move('palm', 0.03, 0.61, 'right'), move('browLift', 0.62, 1)],
    )
    s.record((i) => {
      const pull = ease(i, 6, 26)
      return {
        layers: split([first(i), second(i)], ease(i, 7, 18)),
        camera: { zoom: 1 + (close.zoom - 1) * (1 - pull), y: close.y + (675 - close.y) * pull },
      }
    })
  }
  {
    const s = shot(
      doc,
      'vlad-door',
      'В стерео',
      44,
      [
        [1, 21, 'alpha-andrey', 'А так меня слышно?'],
        [24, 43, 'andrey', 'Ага. В стерео.'],
      ],
      1,
    )
    const first = s.role('andrey', (i) => a(62, 2, true, ease(i, 32, 42)), ...left, [
      move('blink', 0.22, 0.34),
      move('oneBrow', 0.45, 0.92, 'left'),
      move('breathe'),
    ])
    const second = s.role('alpha-andrey', (i) => b(62, 2, true, ease(i, 28, 37)), ...right, [
      move('browLift', 0.03, 0.49),
      move('blink', 0.52, 0.63),
      move('laughEyes', 0.72, 1),
    ])
    s.record((i) => ({
      layers: [first(i), second(i)],
      camera: { zoom: 1.23 + 0.05 * ease(i, 3, 37), y: 762 },
    }))
  }
  return doc
}
