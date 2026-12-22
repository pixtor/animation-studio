import { pivot } from '../../art/puppet'
import { kinematics, neutral, projectBone } from '../../rig'
import { prepareProp } from '../../rig/choreo/propMotion'
import type { Actor, Layer, Picture } from '../model'
import { project } from '../model'
import { kitten } from './kitten'
import { ease, move, picture, shot } from './shot'

const night = 'forest-road'
const position = [247, 496, 0.79] as const
const rad = Math.PI / 180
function blink(i: number, at: number) {
  return 1 - ease(i, at - 2, at) * (1 - ease(i, at, at + 2))
}

export function nightWatch() {
  const doc = project('Ты один?', '1:1', 12, false)
  doc.scenes = []
  const cat = kitten(doc)
  const shade = picture(doc, 'Сумерки', 540, 540, (c) => {
    const tint = c.createRadialGradient(246, 282, 75, 275, 287, 374)
    tint.addColorStop(0, '#10142648')
    tint.addColorStop(0.8, '#080c28a4')
    tint.addColorStop(1, '#060720df')
    c.fillStyle = tint
    c.fillRect(0, 0, 540, 540)
  })
  shade.scale = 2
  const glow = picture(doc, 'Свет на тропинке', 320, 100, (c) => {
    c.scale(1, 0.31)
    const g = c.createRadialGradient(160, 160, 1, 160, 160, 160)
    g.addColorStop(0, '#ffec93c4')
    g.addColorStop(0.62, '#ffda655c')
    g.addColorStop(1, '#fbeb8700')
    c.fillStyle = g
    c.fillRect(0, 0, 320, 320)
  })
  const beam = picture(doc, 'Луч фонарика', 900, 500, (c) => {
    // A soft edge from several transparent cones with the same origin.
    const light = c.createLinearGradient(0, 0, 790, 0)
    light.addColorStop(0, '#fff6b42a')
    light.addColorStop(0.55, '#ffe89915')
    light.addColorStop(1, '#ffe89900')
    c.fillStyle = light
    for (let i = 0; i < 8; i++) {
      const end = 146 + i * 12
      c.beginPath()
      c.moveTo(0, 231)
      c.lineTo(898, 250 - end)
      c.lineTo(898, 250 + end)
      c.lineTo(0, 269)
      c.closePath()
      c.fill()
    }
  })
  const lens = picture(doc, 'Свет фонарика', 112, 112, (c) => {
    const glow = c.createRadialGradient(56, 56, 4, 56, 56, 56)
    glow.addColorStop(0, '#ffffe8da')
    glow.addColorStop(0.37, '#ffe19f93')
    glow.addColorStop(1, '#ffdb8d00')
    c.fillStyle = glow
    c.fillRect(0, 0, 112, 112)
  })
  const source = prepareProp('askar', neutral('askar', 7), 'ra', 'flashlightSweep')
  source.q.gazeX = 69
  source.u.ra.layer = 'over'
  const torch = (tilt: number) => {
    const pose = projectBone('askar', source, 'ra', 49, tilt - 7, tilt)
    pose.q.gazeY = tilt * 3.35
    return pose
  }
  // The lens sits 84 units beyond the grip in pkTorch, which is rotated
  // with the hand. Locate it after torso, elbow and wrist animation.
  function shine(a: Actor) {
    const { w, thetaEnd } = kinematics(a.character, a.rig!).limbs.ra
    const cos = Math.cos(thetaEnd * rad),
      sin = Math.sin(thetaEnd * rad)
    const x = a.x + (w[0] - pivot[0] + 0.95 * (84 * cos - 46 * sin)) * a.scale
    const y = a.y + (w[1] - pivot[1] + 0.95 * (84 * sin + 46 * cos)) * a.scale
    return [
      { ...beam, x: x + (beam.w / 2) * cos, y: y + (beam.w / 2) * sin, angle: thetaEnd },
      { ...lens, x, y },
    ]
  }
  const visitors = [
    [921, 538, 0.67, -9],
    [626, 615, 0.43, 6],
    [116, 552, 0.51, 10],
    [411, 665, 0.49, -11],
    [937, 303, 0.57, 8],
    [533, 738, 0.36, 0],
    [101, 745, 0.66, 9],
    [901, 143, 0.4, -9],
  ]
  function company(i: number): Picture[] {
    return visitors.flatMap(([x, y, size, tilt], k) => {
      const t = i - 2 * k
      if (t < 0) return []
      const open = blink(t, k % 2 ? 17 : 26)
      const peek = ease(t, 0, 4)
      return [
        {
          ...cat.visitor('visitor' + k, x, y + size * 55 * (1 - peek), size, open, tilt),
          opacity: peek,
        },
      ]
    })
  }
  function stage(
    a: Actor,
    time: number,
    light: number,
    angle = 0,
    open = 1,
    behind: Layer[] = [],
  ): Layer[] {
    return [
      shade,
      ...behind,
      { ...glow, x: 794, y: 866, opacity: light, scale: 1.55 },
      a,
      ...shine(a),
      ...cat.sit(time, light, angle, open),
    ]
  }
  {
    const s = shot(doc, night, 'Шорох', 30, [[9, 26, 'askar', 'Кто здесь?']], 0.3)
    const a = s.role('askar', (i) => torch(13 - 24 * ease(i, 0, 13)), ...position, [
      move('breathe'),
      move('blink', 0.1, 0.24),
      move('oneBrow', 0.16, 0.81, 'right'),
      move('listenTilt', 0.18, 0.88, 'right', 0.68),
      move('eyesWide', 0.72, 1),
    ])
    s.record((i) => {
      const t = ease(i, 19, 29)
      return {
        layers: stage(a(i), i, 0, 0, ease(i, 13, 17)),
        camera: { zoom: 1 + 0.105 * t, x: 540 + 34 * t, y: 540 + 12 * t },
      }
    })
  }
  {
    const s = shot(doc, night, 'Кто в кустах', 18, [[6, 18, null, 'Мяу?']], 0.3)
    s.record((i) => ({
      layers: [shade, ...cat.sit(30 + i, 0, 8 * ease(i, 5, 12), blink(i, 4))],
      camera: { zoom: 2.6 + 0.24 * ease(i, 0, 17), x: 787, y: 710 },
    }))
  }
  {
    const s = shot(doc, night, 'В луче света', 32, [[12, 31, 'askar', 'Фух… Котёнок.']], 0.3)
    const a = s.role('askar', (i) => torch(-11 + 35 * ease(i, 0, 11)), ...position, [
      move('chinDown', 0.08, 0.91, undefined, 0.62),
      move('blink', 0.35, 0.49),
      move('browFlash', 0.14, 0.47),
      move('breathe', 0.4, 1),
      move('oneBrow', 0.51, 0.94, 'right'),
    ])
    s.record((i) => ({
      layers: stage(a(i), 48 + i, ease(i, 6, 10), 8 - 15 * ease(i, 14, 24), blink(i, 16)),
    }))
  }
  {
    const s = shot(doc, night, 'Ты один?', 24, [[3, 20, 'askar', 'Ты один?']], 0.3)
    const a = s.role('askar', () => torch(24), ...position, [
      move('lean', 0, 1, 'right', 0.49),
      move('tilt', 0.05, 0.94, 'right', 0.62),
      move('browLift', 0.12, 0.88),
      move('blink', 0.68, 0.87),
    ])
    s.record((i) => ({
      layers: stage(a(i), 80 + i, 1, -7 + 17 * ease(i, 6, 16), blink(i, 19)),
      camera: { zoom: 1.16, x: 536, y: 484 },
    }))
  }
  {
    const s = shot(doc, night, 'Вся компания', 40, [[19, 39, 'askar', 'Ладно. Беру всех.']], 0.3)
    const a = s.role(
      'askar',
      (i) => torch(24 - 36 * ease(i, 1, 11) + 36 * ease(i, 17, 29)),
      ...position,
      [
        move('startle', 0.08, 0.51, undefined, 0.45),
        move('eyesWide', 0.04, 0.46),
        move('browLift', 0.13, 0.53),
        move('recoilHead', 0.13, 0.52, undefined, 0.58),
        move('blink', 0.47, 0.58),
        move('nod', 0.61, 1),
        move('oneBrow', 0.6, 1, 'right'),
      ],
    )
    s.record((i) => ({
      layers: stage(
        a(i),
        104 + i,
        1 - 0.15 * ease(i, 1, 11) + 0.15 * ease(i, 18, 28),
        10 - 10 * ease(i, 13, 24),
        blink(i, 32),
        company(i),
      ),
    }))
  }
  return doc
}
