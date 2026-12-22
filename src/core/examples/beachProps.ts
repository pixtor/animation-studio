import type { Layer, Project } from '../model'
import { picture } from './shot'

export function beachProps(doc: Project) {
  const ball = picture(doc, 'Пляжный мяч', 512, 512, (c) => {
    c.beginPath()
    c.arc(256, 256, 251, 0, Math.PI * 2)
    c.fillStyle = '#fffae5'
    c.fill()
    c.save()
    c.clip()
    // Curved seams converge on a cap on the near hemisphere.
    for (const [fill, path] of [
      ['#f65a43', 'M176 154 Q154 54 300 -14 L525 -31 L536 118 Q415 21 176 154Z'],
      ['#00b3c5', 'M176 154 C343 118 496 207 518 325 L425 511 L293 521 C367 384 322 252 176 154Z'],
      ['#ffbd23', 'M176 154 Q56 248 74 481 L-34 343 L-42 162 Q0 96 176 154Z'],
    ]) {
      c.fillStyle = fill
      c.fill(new Path2D(path))
    }
    const depth = c.createRadialGradient(161, 133, 54, 213, 181, 345)
    depth.addColorStop(0, '#ffffff2e')
    depth.addColorStop(0.58, '#ffffff00')
    depth.addColorStop(0.85, '#2524592d')
    depth.addColorStop(1, '#18103e85')
    c.fillStyle = depth
    c.fillRect(0, 0, 512, 512)
    c.beginPath()
    c.ellipse(174, 151, 46, 38, -0.64, 0, Math.PI * 2)
    c.fillStyle = '#fffbea'
    c.fill()
    c.strokeStyle = '#21244252'
    c.lineWidth = 4
    c.stroke()
    c.beginPath()
    c.ellipse(117, 93, 42, 12, -0.73, 0, Math.PI * 2)
    c.fillStyle = '#ffffffaa'
    c.fill()
    c.restore()
    c.beginPath()
    c.arc(256, 256, 251, 0, Math.PI * 2)
    c.strokeStyle = '#251829'
    c.lineWidth = 9
    c.stroke()
  })
  const shadow = picture(doc, 'Тень мяча', 192, 50, (c) => {
    c.scale(1, 0.25)
    const shade = c.createRadialGradient(96, 96, 24, 96, 96, 94)
    shade.addColorStop(0, '#452725c0')
    shade.addColorStop(1, '#45272500')
    c.fillStyle = shade
    c.fillRect(0, 0, 192, 200)
  })
  const sails = picture(doc, 'Парусник', 240, 172, (c) => {
    c.lineJoin = 'round'
    c.lineWidth = 3
    c.strokeStyle = '#283047'
    for (const [color, d] of [
      ['#ffefd0', 'M103 10 Q37 71 20 130 L103 130Z'],
      ['#f59750', 'M114 9 Q179 75 188 130 L114 130Z'],
      ['#fff8df', 'M5 141 L226 140 Q209 153 197 160 L32 161Z'],
    ]) {
      const shape = new Path2D(d)
      c.fillStyle = color
      c.fill(shape)
      c.stroke(shape)
    }
    c.fillStyle = '#364566'
    c.fillRect(107, 2, 4, 139)
    c.fillStyle = '#fcfcf7'
    c.fillRect(4, 162, 210, 4)
  })
  const corner = picture(doc, 'Видоискатель', 94, 94, (c) => {
    c.lineWidth = 6
    c.lineCap = 'round'
    c.strokeStyle = '#ffffffda'
    c.shadowColor = '#17203888'
    c.shadowBlur = 6
    c.stroke(new Path2D('M8 85 L8 8 L85 8'))
  })
  const corners: Layer[] = [
    [88, 87, 0],
    [1832, 87, 90],
    [1832, 993, 180],
    [88, 993, 270],
  ].map(([x, y, angle], i) => ({ ...corner, id: 'corner' + i, x, y, angle, locked: true }))
  const rec = picture(doc, 'Запись', 44, 44, (c) => {
    c.beginPath()
    c.arc(22, 22, 17, 0, Math.PI * 2)
    c.fillStyle = '#ff463b'
    c.fill()
    c.strokeStyle = '#fff9ed'
    c.lineWidth = 4
    c.stroke()
  })
  function camera(i: number) {
    return [...corners, { ...rec, x: 88, y: 86, locked: true, opacity: i % 18 < 13 ? 1 : 0.36 }]
  }
  function boat(i: number) {
    return {
      ...sails,
      x: 1180 - i * 1.6,
      y: 144 + 3 * Math.sin(i * 0.27),
      scale: 0.43,
      angle: 2 * Math.sin(i * 0.24),
      opacity: 0.86,
    }
  }
  return { ball, shadow, camera, boat }
}
