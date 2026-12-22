import { base, uid } from '../core/model'
import type { Picture, Project } from '../core/model'

// Rasterise the stationary set once. The saved .slon contains ordinary image
// layers so the microphones and desk can be moved without the example code.
type Ctx = CanvasRenderingContext2D
const ink = '#150f20'
function box(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient,
  stroke = 0,
) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.lineWidth = stroke
    c.strokeStyle = ink
    c.stroke()
  }
}
function ellipse(c: Ctx, x: number, y: number, rx: number, ry: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI)
  c.fill()
}
function line(c: Ctx, color: string, width: number, path: string) {
  c.strokeStyle = color
  c.lineWidth = width
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.stroke(new Path2D(path))
}
function light(c: Ctx, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function plaque(c: Ctx) {
  light(c, 375, 148, 220, '#442e84cc')
  box(c, 94, 58, 562, 188, 42, '#110f1dbb', 3)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.shadowBlur = 22
  c.shadowColor = '#36bbff'
  c.font = '800 86px Manrope, sans-serif'
  c.strokeStyle = '#55c6ff'
  c.lineWidth = 5
  c.strokeText('СЛОНЯТА', 375, 134)
  c.fillStyle = '#ccf6ff'
  c.fillText('СЛОНЯТА', 375, 134)
  c.shadowColor = '#ff8555'
  c.shadowBlur = 16
  c.font = '750 32px Manrope, sans-serif'
  c.fillStyle = '#ffd2a1'
  c.fillText('В ЭФИРЕ', 391, 221)
  ellipse(c, 289, 220, 10, 10, '#ff6948')
  for (const side of [-1, 1]) {
    for (const [i, h] of [5, 11, 7, 17, 28, 12, 23, 9, 15, 5].entries()) {
      const x = 375 + side * (134 + i * 10)
      box(c, x - 2, 220 - h, 4, h * 2, 2, '#ffb768')
    }
  }
  c.shadowBlur = 0
}

// Local origin at the base of the microphone. The second stand is mirrored.
function microphone(c: Ctx) {
  c.translate(215, 399)
  ellipse(c, 5, 7, 97, 20, '#21152f48')
  line(
    c,
    ink,
    8,
    'M 12 3 Q 116 5 54 -38 C 12 -66 4 -78 4 -137 L 4 -181 Q 4 -215 65 -227 Q 94 -235 81 -255',
  )
  ellipse(c, 0, 0, 71, 16, ink)
  box(c, -70, -12, 140, 14, 4, ink)
  ellipse(c, 0, -12, 70, 15, '#343045')
  ellipse(c, 0, -15, 64, 12, '#45405c')
  ellipse(c, 0, -17, 50, 9, '#292336')
  box(c, -11, -246, 22, 225, 9, '#343145', 5)
  box(c, -7, -244, 4, 196, 2, '#8e899a')
  box(c, -18, -65, 36, 49, 6, '#302c40', 5)
  box(c, -18, -62, 36, 7, 3, '#ea9856')
  box(c, -16, -201, 32, 28, 6, '#242333', 4)
  line(c, ink, 13, 'M -46 -292 Q -48 -223 0 -223 Q 50 -223 46 -292')
  line(c, '#585269', 6, 'M -46 -292 Q -48 -223 0 -223 Q 50 -223 46 -292')
  c.translate(0, -288)
  c.rotate(0.42)
  box(c, 60, -11, 28, 22, 6, '#403d55', 4)
  box(c, -75, -39, 149, 78, 20, '#222030', 5)
  box(c, -61, -32, 122, 10, 5, '#443e56')
  box(c, -63, 19, 125, 14, 7, '#191725')
  box(c, -136, -44, 93, 88, 36, '#494259', 5)
  c.save()
  c.clip()
  for (let i = -205; i < 35; i += 9) {
    line(c, '#221e2f', 3, 'M ' + i + ' -45 l 54 92')
    line(c, '#231d30', 3, 'M ' + i + ' 45 l 54 -92')
  }
  box(c, -145, -48, 118, 22, 10, '#f9d2a622')
  box(c, -145, 12, 118, 38, 12, '#120d2044')
  c.restore()
  box(c, -58, -43, 12, 86, 4, '#ffa251', 3)
  box(c, -54, -35, 4, 29, 2, '#ffdb98')
  ellipse(c, 5, 4, 17, 17, ink)
  ellipse(c, 5, 4, 12, 12, '#5d5872')
  ellipse(c, 5, 4, 6, 6, '#252434')
  for (let x = 28; x < 52; x += 9) box(c, x, -8, 4, 22, 2, '#14121f')
}
function desk(c: Ctx) {
  const wood = c.createLinearGradient(0, 0, 0, 410)
  wood.addColorStop(0, '#8c543f')
  wood.addColorStop(0.24, '#ae6944')
  wood.addColorStop(0.72, '#b67349')
  wood.addColorStop(1, '#975637')
  box(c, 0, 4, 1920, 302, 0, wood)
  line(c, ink, 7, 'M0 4H1920')
  for (let i = 0; i < 38; i++) {
    const x = (i * 173) % 1930,
      y = 14 + ((i * 79) % 271)
    line(c, i % 2 ? '#4625312b' : '#ffd79733', 2, 'M ' + x + ' ' + y + ' q 80 -6 210 1 t 155 0')
  }
  box(c, 0, 300, 1920, 15, 0, '#df9f65')
  box(c, 0, 315, 1920, 26, 0, '#673533')
  box(c, 0, 340, 1920, 120, 0, '#221927')
  line(c, ink, 6, 'M0 316H1920M0 340H1920')
  for (let x = 0; x < 1920; x += 30) box(c, x, 346, 15, 114, 1, '#382538')
  light(c, 410, 84, 330, '#ffb15e40')
  light(c, 1530, 94, 380, '#f88b4d40')
}
export function podcastSet(doc: Project) {
  const image = (
    name: string,
    x: number,
    y: number,
    w: number,
    h: number,
    paint: (c: Ctx) => void,
  ): Picture => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    paint(canvas.getContext('2d')!)
    const source = uid()
    doc.media[source] = { id: source, name, kind: 'image', data: canvas.toDataURL('image/webp', 0.94) }
    return { ...base(name, doc.format), kind: 'image', source, x, y, w, h, locked: true }
  }
  const sign = image('Вывеска', 960, 201, 750, 320, plaque)
  const blurred = image('Вывеска в расфокусе', 960, 201, 750, 320, (c) => {
    c.filter = 'blur(8px) brightness(68%)'
    plaque(c)
  })
  const left = image('Микрофон Эмиля', 743, 624, 360, 440, microphone)
  const right = { ...left, id: uid(), name: 'Микрофон Ильи', x: 1177, flip: true }
  const tabletop = image('Стол', 960, 860, 1920, 440, desk)
  const edge = image('Передний край стола', 960, 916, 1920, 328, (c) => {
    c.translate(0, -112)
    desk(c)
  })
  const chair = image('Спинка кресла', 427, 528, 580, 604, (c) => {
    box(c, 8, 7, 564, 586, 90, '#1c1c2a', 7)
    box(c, 20, 19, 540, 554, 85, '#453348', 4)
    box(c, 57, 38, 466, 539, 76, '#2d293b', 4)
    box(c, 76, 53, 428, 519, 68, '#363043')
  })
  const backs = [chair, { ...chair, id: uid(), x: 1493 }]
  return { sign, blurred, left, right, tabletop, edge, backs }
}
