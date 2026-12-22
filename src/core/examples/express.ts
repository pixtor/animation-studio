import { neutral, projectBone } from '../../rig'
import { blendBone } from '../../rig/choreo/motionMath'
import { project } from '../model'
import type { Actor, Layer, Picture, Project } from '../model'
import { ease, move, picture, shot } from './shot'

// Match the lintel and the threshold of lift-open. Only the visible part
// of a panel moves into the opening, leaving the jamb and button in front.
function elevator(doc: Project) {
  const panel = new Map<number, Picture>()
  const display = picture(doc, 'Табло · третий этаж', 130, 67, (c) => {
    c.fillStyle = '#ffdc96'
    c.beginPath()
    c.roundRect(0, 0, 130, 67, 10)
    c.fill()
    c.fillStyle = '#392721'
    c.beginPath()
    c.roundRect(1, 1, 128, 64, 9)
    c.fill()
    c.fillStyle = '#231c1b'
    c.beginPath()
    c.roundRect(6, 5, 118, 55, 7)
    c.fill()
    c.fillStyle = '#ffb236'
    c.shadowColor = '#ff921b'
    c.shadowBlur = 6
    for (const y of [10, 30, 50]) c.fillRect(51, y, 28, 5)
    for (const y of [15, 35]) c.fillRect(76, y, 5, 15)
  })
  // Each number is the width of one panel as a fraction of its travel.
  function doors(phase: number) {
    if (!phase) return
    if (!panel.has(phase)) {
      const coverage = ease(phase, 0, 8)
      const pair = picture(doc, 'Створки лифта', 309, 768, (c) => {
        c.scale(0.5, 0.5)
        c.beginPath()
        c.moveTo(1, 61)
        c.lineTo(617, 1)
        c.lineTo(617, 1535)
        c.lineTo(1, 1493)
        c.closePath()
        c.clip()
        for (const right of [false, true]) {
          c.save()
          if (right) {
            c.translate(618, 0)
            c.scale(-1, 1)
          }
          const edge = Math.round(coverage * 309)
          const steel = c.createLinearGradient(0, 0, 36, 1510)
          for (const [t, col] of [
            [0, '#705348'],
            [0.11, '#cc9f7e'],
            [0.22, '#ecc098'],
            [0.39, '#b4957e'],
            [0.56, '#857367'],
            [0.78, '#9b897c'],
            [1, '#c7ab8e'],
          ] as const)
            steel.addColorStop(t, col)
          c.fillStyle = steel
          c.fillRect(0, 0, edge, 1536)
          const shine = c.createLinearGradient(edge - 309, 0, edge, 0)
          shine.addColorStop(0, '#37232466')
          shine.addColorStop(0.52, right ? '#ffebc314' : '#ffebc330')
          shine.addColorStop(0.98, '#40272a16')
          shine.addColorStop(1, '#40272a77')
          c.fillStyle = shine
          c.fillRect(0, 0, edge, 1536)
          for (let y = 1; y < 1536; y += 5) {
            c.fillStyle = y % 3 ? '#5c32260a' : '#ffe4b310'
            c.fillRect(0, y, edge, 1)
          }
          c.fillStyle = '#ffedcd'
          c.fillRect(edge - 6, 0, 2, 1536)
          c.fillStyle = '#241719'
          c.fillRect(edge - 3, 0, 3, 1536)
          c.restore()
        }
      })
      panel.set(phase, { ...pair, id: 'doors', x: 598, y: 932, w: 618, h: 1536 })
    }
    return panel.get(phase)
  }
  return (pair: Actor[], phase = 0): Layer[] => {
    const door = doors(phase)
    const layers: Layer[] = [...pair, { ...display, x: 597, y: 142, angle: -8 }]
    if (door) layers.push(door)
    return layers
  }
}

export function express() {
  const doc = project('Экспресс', '9:16', 12, false)
  doc.scenes = []
  const cabin = elevator(doc)
  const left = neutral('ivan', 7),
    right = neutral('vlad', 1)
  left.q.gazeX = 46
  right.q.gazeX = -49
  const driver = [454, 1140, 0.805] as const
  const rider = [755, 1140, 0.8] as const
  const close = { zoom: 1.77, x: 611, y: 1132 }
  {
    const s = shot(doc, 'lift-open', 'Кабина', 18)
    const a = s.role('ivan', left, ...driver, [move('breathe'), move('blink', 0.58, 0.85)])
    const b = s.role('vlad', right, ...rider, [
      move('listenTilt', 0.42, 1, 'left', 0.57),
      move('browLift', 0.52, 0.98),
    ])
    s.record((i) => ({ layers: cabin([a(i), b(i)], Math.min(8, Math.max(0, 11 - i))) }))
  }
  {
    const s = shot(doc, 'lift-open', 'Вам на какой?', 40, [
      [1, 17, 'ivan', 'Вам на какой?'],
      [19, 39, 'vlad', 'На третий, пожалуйста.'],
    ])
    const a = s.role('ivan', left, ...driver, [
      move('present', 0, 0.44, 'right', 0.96),
      move('offerPalm', 0.02, 0.41, 'right'),
      move('oneBrow', 0, 0.46, 'right'),
      move('tilt', 0.03, 0.44, 'right', 0.6),
      move('blink', 0.48, 0.6),
      move('nod', 0.65, 1, undefined, 0.54),
    ])
    const b = s.role('vlad', right, ...rider, [
      move('breathe'),
      move('blink', 0.26, 0.39),
      move('raise', 0.43, 1, 'left'),
      move('three', 0.5, 0.96, 'left'),
      move('nod', 0.51, 0.85, undefined, 0.7),
      move('browLift', 0.46, 0.79),
    ])
    s.record((i) => ({ layers: cabin([a(i), b(i)]), camera: close }))
  }
  {
    const s = shot(doc, 'lift-open', 'Тот же этаж', 24)
    const a = s.role('ivan', left, ...driver, [move('breathe'), move('blink', 0.71, 0.89)])
    const b = s.role('vlad', right, ...rider, [move('breathe'), move('glance', 0.15, 0.85, 'right')])
    s.record((i) => ({ layers: cabin([a(i), b(i)], Math.min(8, i, 23 - i)) }))
  }
  {
    const s = shot(doc, 'lift-open', 'Третий этаж', 24, [[1, 23, 'ivan', 'Мы уже на третьем.']])
    const up = projectBone('ivan', left, 'la', 43, -85, -180).u.la
    const point = (i: number) => {
      const amount = ease(i, 1, 7) * (1 - ease(i, 16, 22))
      const la = blendBone(left.u.la, up, amount)
      return { ...left, u: { ...left.u, la } }
    }
    const a = s.role('ivan', point, ...driver, [
      move('lookUp', 0, 0.83),
      move('chinUp', 0.02, 0.79, undefined, 0.68),
      move('point', 0.12, 0.87, 'left'),
      move('oneBrow', 0.06, 1, 'left'),
    ])
    const b = s.role('vlad', right, ...rider, [
      move('blink', 0.03, 0.21),
      move('lookUp', 0.23, 0.87),
      move('chinUp', 0.28, 0.86),
      move('browLift', 0.42, 1),
      move('gasp', 0.53, 1),
    ])
    s.record((i) => ({ layers: cabin([a(i), b(i)]) }))
  }
  {
    const s = shot(doc, 'lift-open', 'Вот это скорость!', 26, [[1, 19, 'vlad', 'Вот это скорость!']])
    const a = s.role('ivan', left, ...driver, [
      move('recoilHead', 0, 0.46, undefined, 0.5),
      move('blink', 0.14, 0.33),
      move('confusedBrows', 0.06, 0.96),
      move('hesitate', 0.32, 1),
    ])
    const b = s.role('vlad', right, ...rider, [
      move('raise', 0.01, 0.92, 'left'),
      move('thumbsUp', 0.07, 0.84, 'left'),
      move('eyesWide', 0, 0.6),
      move('browLift', 0, 0.93),
      move('nod', 0.22, 0.72),
    ])
    s.record((i) => {
      const t = 1 - ease(i, 12, 23)
      return {
        layers: cabin([a(i), b(i)], Math.max(0, i - 17)),
        camera: { zoom: 1 + 0.77 * t, x: 540 + 71 * t, y: 960 + 172 * t },
      }
    })
  }
  return doc
}
