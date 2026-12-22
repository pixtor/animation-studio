import type { Picture, Project, Layer } from '../model'
import { picture } from './shot'

type Brush = CanvasRenderingContext2D
const ink = '#170f24'
function path(c: Brush, d: string, color: string, weight = 0) {
  const shape = new Path2D(d)
  if (color) {
    c.fillStyle = color
    c.fill(shape)
  }
  if (weight) {
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.lineWidth = weight
    c.strokeStyle = ink
    c.stroke(shape)
  }
}
function oval(c: Brush, x: number, y: number, rx: number, ry: number, color: string, line = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
  if (line) {
    c.lineWidth = line
    c.strokeStyle = ink
    c.stroke()
  }
}
function head(c: Brush) {
  path(
    c,
    'M39 68 Q21 12 33 8 Q48 4 88 34 Q122 25 153 34 Q198 2 210 9 Q219 14 202 72 Q219 99 211 122 L220 132 L208 134 L213 143 Q185 177 121 179 Q55 177 27 143 L32 136 L20 132 L30 122 Q22 94 39 68Z',
    '#484560',
    4,
  )
  path(
    c,
    'M34 84 Q46 43 90 38 C97 52 102 56 105 60 L103 35 Q118 32 128 35 L132 57 L142 36 C171 39 192 53 201 78 Q123 58 34 84Z',
    '#66617d',
  )
  path(
    c,
    'M44 59 Q33 20 40 19 Q51 18 76 40 Q54 45 44 59 M167 39 Q191 18 202 19 Q207 24 198 61 Q185 44 167 39Z',
    '#ea947e',
    2.7,
  )
  path(
    c,
    'M32 131 Q39 147 74 148 C97 144 116 118 121 84 C129 118 147 142 166 144 Q191 149 210 131 Q195 174 120 176 Q53 176 32 131',
    '#fff0d3',
  )
  path(c, 'M111 128 Q120 124 130 128 Q131 132 121 137 Q112 134 111 128Z', '#ec8b87', 2.5)
  path(
    c,
    'M121 137 Q119 148 107 142 M121 137 Q123 148 135 142 M56 128 L7 121 M60 137 L11 145 M184 128 L232 121 M184 137 L230 145',
    '',
    2.6,
  )
  path(c, 'M62 67 Q74 59 86 66 M154 66 Q166 58 178 67', '', 3)
}
function eyes(c: Brush) {
  for (const x of [36, 116]) {
    oval(c, x, 30, 25, 26, '#ffcc58', 3.6)
    oval(c, x - 4, 30, 15, 22, '#25192d')
    oval(c, x - 10, 20, 6, 6, '#fff8df')
    oval(c, x + 3, 39, 2.7, 2.7, '#fff8df')
  }
}
function body(c: Brush) {
  path(c, 'M32 127 C7 125 11 92 42 46 L52 5 L121 7 L133 49 C161 76 164 126 147 127Z', '#46425e', 4)
  path(c, 'M41 34 L80 47 L128 32 Q125 77 103 85 L85 112 L73 85 Q49 66 41 34Z', '#ffefd7')
  path(c, 'M55 65 Q54 90 66 117 M115 65 L105 117 M85 94 L86 118', '', 3)
  for (const x of [42, 126, 69, 101]) {
    const y = x === 42 || x === 126 ? 119 : 128
    oval(c, x, y, 18, 11, '#ffeed8', 3)
    path(c, 'M' + (x - 4) + ' ' + (y + 10) + ' q-2 -6 0 -8', '', 2)
  }
  path(c, 'M36 21 Q85 40 132 21 L131 36 Q84 54 36 36Z', '#ed694a', 3)
  oval(c, 84, 46, 9, 10, '#ffc946', 2.5)
  oval(c, 81, 43, 3, 3, '#fff1c6')
}
function tail(c: Brush) {
  path(c, 'M13 163 C106 151 107 74 72 69 C43 65 45 28 72 21 C151 2 178 178 26 195Z', '#46425e', 4)
  path(c, 'M106 93 Q101 75 84 68 Q103 41 121 50 Q138 69 136 101 Q123 95 106 93Z', '#655e77')
  path(c, 'M72 67 C43 62 49 29 73 23 Q99 19 113 40 Q87 39 84 69Z', '#ffefd7')
}

export function kitten(doc: Project) {
  const face = picture(doc, 'Котёнок · голова', 240, 184, head)
  const paws = picture(doc, 'Котёнок · лапы', 172, 144, body)
  const plume = picture(doc, 'Котёнок · хвост', 170, 210, tail)
  const shadow = picture(doc, 'Тень котёнка', 280, 60, (c) => {
    c.shadowBlur = 10
    c.shadowColor = '#080514a8'
    oval(c, 140, 30, 117, 15, '#0c0622aa')
  })
  const pair = picture(doc, 'Глаза в темноте', 152, 60, eyes)
  // Three eyelid drawings share the same silhouette and leafy foreground.
  const hidden = [1, 0.4, 0].map((open) =>
    picture(doc, 'Котёнок в кустах', 228, 166, (c) => {
      path(
        c,
        'M16 123 Q12 91 32 67 Q23 35 33 12 Q61 18 80 37 Q111 24 147 36 Q175 13 193 11 Q207 35 195 69 Q216 91 210 124 L179 140 L61 140Z',
        '#131731',
        4,
      )
      path(
        c,
        'M23 91 Q42 47 80 39 L89 54 L88 37 Q118 28 142 39 L151 50 L156 35 L192 16 L187 39 Q160 72 137 72 Q80 42 23 91',
        '#222b46',
      )
      path(c, 'M46 52 L40 27 L66 42 M162 41 L188 25 L185 56', '#775571')
      if (open) {
        c.save()
        c.translate(38, 93 - 30 * open)
        c.scale(1, open)
        eyes(c)
        c.restore()
      } else path(c, 'M50 92 Q69 105 93 93 M130 93 Q149 106 174 91', '', 6)
      path(c, 'M107 117 L120 117 L113 123Z', '#b88386')
      path(
        c,
        'M4 140 Q1 119 27 127 Q33 109 54 123 Q69 116 88 135 Q105 125 120 135 Q137 114 154 126 Q166 104 192 115 Q214 101 224 133 Q196 164 160 147 Q119 165 80 147 Q40 159 4 140Z',
        '#0e3540',
        4,
      )
      path(
        c,
        'M14 137 Q28 125 46 133 L33 145 M56 129 Q63 121 77 136 L66 139 M160 132 Q173 110 190 130 Q173 128 160 132',
        '#1a5862',
      )
    }),
  )
  const x = 787,
    y = 714,
    scale = 0.8
  function eyesAt(id: string, x: number, y: number, s: number, open: number, angle = 0): Picture {
    return { ...pair, id, x, y, scale: s, h: Math.max(1, pair.h * open), angle }
  }
  return {
    visitor(id: string, x: number, y: number, scale: number, open: number, angle: number) {
      return { ...hidden[open > 0.7 ? 0 : open > 0.15 ? 1 : 2], id, x, y, scale, angle }
    },
    sit(time: number, light: number, angle: number, open: number): Layer[] {
      const sway = 13 * Math.sin(time * 0.22)
      const nod = 2.7 * Math.sin(time * 0.18)
      const rot = (angle * Math.PI) / 180
      const turn = (sway * Math.PI) / 180
      // The tail swings from its root. The head and eyelids pivot together at the neck.
      const pivotY = y + 55 + nod
      const parts: Picture[] = [
        { ...shadow, x: x + 12, y: y + 157, scale },
        {
          ...plume,
          x: x + 42 + 47 * Math.cos(turn) + 57 * Math.sin(turn),
          y: y + 130 + 47 * Math.sin(turn) - 57 * Math.cos(turn),
          angle: sway,
          scale,
        },
        { ...paws, x, y: y + 101, scale },
        { ...face, x: x + 62 * Math.sin(rot), y: pivotY - 62 * Math.cos(rot), angle, scale },
      ]
      return [
        ...parts.map((p) => ({ ...p, opacity: light })),
        eyesAt('kittenEyes', x + 55 * Math.sin(rot), pivotY - 55 * Math.cos(rot), scale, open, angle),
      ]
    },
  }
}
