import { pivot } from '../art/puppet'
import { localFile, readURL } from '../art/resources'
import * as rig from '../rig'
import type { RigPose } from '../rig'
import { compileMotion } from '../rig/choreo/playMotion'
import type { MotionTrack, MotionId, MotionSide } from '../rig/choreo/motions.mjs'
import { byLocation, castActor, formats, frame, layerText, makeBackground, project, uid } from './model'
import type { Actor, Layer, Project, Scene } from './model'
import { visemes } from './speech'

const format = '16:9'
const fps = 12
const gym = byLocation.get('gym-weights')!
const [width, height] = formats[format]
const sampleRate = 48000
const stage = {
  koresh: { x: 332, floor: 915, sole: 990, scale: 0.84 },
  ilya: { x: 786, floor: 910, sole: 998, scale: 0.835 },
  emil: { x: 1215, floor: 920, sole: 978, scale: 0.86 },
  timur: { x: 1640, floor: 910, sole: 990, scale: 0.83 },
}
type Role = keyof typeof stage
type Staging = { pose: RigPose; x: number }
type Part = {
  role: Role
  pose: (i: number) => Staging
  tracks: MotionTrack[]
  from?: number
  until?: number
}
type Line = [start: number, end: number, text: string]
type Sound = { file: string; name: string; start: number; duration: number }
type Shot = {
  name: string
  frames: number
  zoom?: number
  top?: number
  cast: Part[]
  speech?: { role: Role; file: string; duration: number; lines: Line[] }
  steps?: Sound[]
}
const move = (motion: MotionId, start = 0, end = 1, side?: MotionSide, strength = 1): MotionTrack => ({
  motion,
  start,
  end,
  side,
  strength,
})

function stand(role: Role, view: number, gaze: number, turn?: number): Staging {
  const pose = rig.neutral(role, view)
  pose.q.gazeX = gaze
  if (turn != null) pose.q.turn = turn
  return { pose, x: stage[role].x }
}

// Distance in rig coordinates follows the planted shoe in each of the four
// phases of a step. The two casts have different lengths and timing.
function travel(role: Role, phase: number) {
  const offsets = role === 'emil' ? [0, 50, 132, 198, 243] : [0, 49, 98, 150, 201]
  return Math.floor(phase / 4) * offsets[4] + offsets[phase % 4]
}
function walk(role: Role, phaseAtMark: number) {
  const phases = rig.cycle(role, 'walk', 2)
  const mark = stage[role]
  return (phase: number): Staging => ({
    pose: phases[phase % phases.length],
    x: mark.x + (travel(role, phaseAtMark) - travel(role, phase)) * mark.scale,
  })
}
function enter(role: 'emil' | 'timur', last: number) {
  const step = walk(role, last)
  return (i: number) => {
    if (i < last) return step(i)
    if (i === last) {
      const rest = stand(role, 2, -40, 3)
      return { ...rest, pose: rig.mixPose(role, step(i).pose, rest.pose, 0.5) }
    }
    return stand(role, i === last + 1 ? 2 : 1, -56, i < last + 3 ? 3 : 2)
  }
}
function expression(mark: Staging, mouth: 'Сомнение' | 'Грусть'): Staging {
  return { ...mark, pose: rig.setFace(mark.pose, 'mouth', rig.mouths.indexOf(mouth)) }
}
function exitLeft() {
  const step = walk('koresh', 2)
  return (i: number) => {
    const mark = i < 4 ? stand('koresh', [7, 0, 1, 1][i], -66, [0, 1, 2, 3][i]) : step(i - 2)
    return expression(mark, 'Грусть')
  }
}
function lookAcross(i: number, right: boolean) {
  const t = Math.max(0, Math.min(5, i))
  const phase = right ? t : 5 - t
  return stand('ilya', [1, 1, 1, 0, 7, 7][phase], right ? 58 : -58, [2, 1, 0, 11, 10, 10][phase])
}

// Scene frames are zero-based. Timer crosses the edge of the wide shot on
// «левые», six frames into Emil's line. Keep the reaction completely silent.
const emilSpeech = 15
const timerEntrance = emilSpeech + 6
const script: Shot[] = [
  {
    name: 'Как делим?',
    frames: 22,
    zoom: 1.72,
    top: 46,
    speech: {
      role: 'ilya',
      file: 'question',
      duration: 59424 / sampleRate,
      lines: [[3, 18, 'А пиццу как делим?']],
    },
    cast: [
      {
        role: 'koresh',
        pose: () => stand('koresh', 7, 51),
        tracks: [
          move('breathe'),
          move('listenTilt', 0.27, 1, 'right', 0.65),
          move('blink', 0.12, 0.32),
          move('smirk', 0.35, 1),
        ],
      },
      {
        role: 'ilya',
        pose: () => stand('ilya', 1, -52),
        tracks: [
          move('present', 0.04, 0.98, 'left'),
          move('offerPalm', 0.11, 0.94, 'left'),
          move('oneBrow', 0.12, 0.9, 'left'),
          move('tilt', 0.24, 0.93, 'left', 0.55),
          move('blink', 0.75, 0.98),
        ],
      },
    ],
  },
  {
    name: 'По два куска',
    frames: 31,
    zoom: 1.72,
    top: 46,
    speech: {
      role: 'koresh',
      file: 'answer',
      duration: 101576 / sampleRate,
      lines: [
        [2, 13, 'Ну, нас четверо.'],
        [17, 27, 'По два куска.'],
      ],
    },
    cast: [
      {
        role: 'koresh',
        pose: () => stand('koresh', 7, 51),
        tracks: [
          move('raise', 0, 0.99, 'right'),
          { ...move('four', 0.02, 0.44, 'right'), hold: true },
          move('peace', 0.44, 0.96, 'right'),
          move('oneBrow', 0.04, 0.49, 'right'),
          move('nod', 0.49, 0.92, undefined, 0.72),
          move('blink', 0.37, 0.51),
        ],
      },
      {
        role: 'ilya',
        pose: () => stand('ilya', 1, -52),
        tracks: [
          move('breathe'),
          move('browFlash', 0.17, 0.46),
          move('nod', 0.54, 0.93, undefined, 0.53),
          move('smile', 0.42, 0.94),
          move('blink', 0.34, 0.48),
        ],
      },
    ],
  },
  {
    name: 'Эмиль и Тимер',
    frames: 43,
    speech: {
      role: 'emil',
      file: 'emil',
      duration: 89598 / sampleRate,
      lines: [[emilSpeech, 38, 'Нам тут левые челики не нужны!']],
    },
    steps: [
      { file: 'steps-emil', name: 'Шаги · Эмиль', start: 0, duration: 21 / fps },
      { file: 'steps-timer', name: 'Шаги · Тимер', start: timerEntrance, duration: 15 / fps },
    ],
    cast: [
      {
        role: 'koresh',
        pose: () => stand('koresh', 7, 62),
        tracks: [
          move('breathe', 0, 0.54),
          move('blink', 0.15, 0.26),
          move('browLift', 0.44, 0.78),
          move('recoilHead', 0.62, 0.99, undefined, 0.61),
          move('eyesWide', 0.63, 0.99),
          { ...move('hesitate', 0.66, 1), hold: true },
        ],
      },
      {
        role: 'ilya',
        pose: (i) => (i < 6 ? stand('ilya', 1, -52) : lookAcross(i - 6, true)),
        tracks: [
          move('blink', 0.14, 0.23),
          move('oneBrow', 0.28, 0.63, 'right'),
          move('lean', 0.34, 0.82, 'right', 0.32),
          move('confusedBrows', 0.65, 1, 'left'),
          move('blink', 0.85, 0.96),
        ],
      },
      {
        role: 'emil',
        pose: enter('emil', 18),
        tracks: [
          move('angryBrows', 0.24, 0.99),
          move('speechChop', 0.47, 0.93, 'left'),
          move('palmEdge', 0.49, 0.9, 'left'),
          move('beatHead', 0.63, 0.92, undefined, 0.73),
          move('blink', 0.88, 0.99),
        ],
      },
      {
        role: 'timur',
        from: timerEntrance,
        pose: enter('timur', 10),
        tracks: [
          move('smile', 0.04, 0.64),
          move('wave', 0.5, 1, 'left', 0.93),
          move('palm', 0.53, 0.98, 'left'),
          move('browLift', 0.53, 1),
          move('blink', 0.31, 0.49),
        ],
      },
    ],
  },
  {
    name: 'Это я?',
    frames: 18,
    zoom: 1.92,
    top: 47,
    cast: [
      {
        role: 'koresh',
        pose: (i) =>
          expression(
            stand('koresh', 7, i < 13 ? 52 : -45, i < 14 ? 10 : i < 16 ? 11 : 0),
            i < 12 ? 'Сомнение' : 'Грусть',
          ),
        tracks: [
          move('chest', 0.03, 0.95, 'right'),
          move('confusedBrows', 0, 0.66, 'right'),
          move('tilt', 0.12, 0.72, 'left', 0.77),
          move('blink', 0.68, 0.94),
          { ...move('griefBrows', 0.67, 1), hold: true },
        ],
      },
      {
        role: 'ilya',
        pose: (i) => (i < 3 ? stand('ilya', 7, 58) : lookAcross(i - 3, false)),
        tracks: [
          move('blink', 0.19, 0.42),
          move('shoulderLift', 0.39, 1, undefined, 0.81),
          move('oneBrow', 0.34, 1, 'right'),
          move('pout', 0.5, 1),
        ],
      },
    ],
  },
  {
    name: 'Кореш уходит',
    frames: 30,
    steps: [{ file: 'steps-koresh', name: 'Шаги · Кореш', start: 0, duration: 21 / fps }],
    cast: [
      {
        role: 'koresh',
        until: 19,
        pose: exitLeft(),
        tracks: [
          move('chinDown', 0, 0.99, undefined, 0.69),
          move('griefBrows'),
          move('slouch', 0, 1, undefined, 0.36),
        ],
      },
      {
        role: 'ilya',
        pose: (i) => (i < 18 ? stand('ilya', 1, -56) : lookAcross(i - 18, true)),
        tracks: [
          move('lean', 0.08, 0.68, 'left', 0.6),
          move('blink', 0.58, 0.73),
          move('browLift', 0.65, 0.99),
          move('tilt', 0.73, 1, 'right', 0.65),
        ],
      },
      {
        role: 'emil',
        pose: () => stand('emil', 1, -56),
        tracks: [
          move('breathe'),
          move('sternBrows', 0, 0.49),
          move('blink', 0.4, 0.54),
          move('oneBrow', 0.5, 1, 'left'),
          move('recoilHead', 0.57, 1, undefined, 0.47),
        ],
      },
      {
        role: 'timur',
        pose: () => stand('timur', 1, -55),
        tracks: [
          move('confusedBrows', 0, 0.92, 'right'),
          move('blink', 0.2, 0.36),
          move('shoulderLift', 0.45, 0.99),
          move('pout', 0.53, 1),
          move('listenTilt', 0.11, 0.83, 'right', 0.65),
        ],
      },
    ],
  },
]

function performer(shot: Shot, part: Part) {
  const { role, tracks, from = 0, until = shot.frames } = part
  const { scale, floor, sole } = stage[role]
  const zoom = shot.zoom ?? 1
  const y = (floor - (sole - pivot[1]) * scale - (shot.top ?? 0)) * zoom
  const speech = shot.speech?.role === role ? shot.speech : undefined
  const spoken = Boolean(speech)
  const program = compileMotion(role, tracks, [], spoken)!
  const id = uid()
  const mouths = new Map<number, number>()
  if (speech) {
    for (const [start, end, text] of speech.lines) {
      visemes(text, fps, 1, end - start).forEach((shape, i) =>
        mouths.set(start + i, Math.max(0, rig.mouths.indexOf(shape))),
      )
    }
  }
  return (i: number): Actor | undefined => {
    if (i < from || i >= until) return
    const at = (i - from) / (until - from - 1)
    const { pose, x } = part.pose(i - from)
    const mouth = mouths.get(i)
    const base = mouth == null ? { ...pose } : rig.setFace(pose, 'mouth', mouth)
    // Keep the same clothes in the gait, the turn and the editable track base.
    if (role === 'emil') base.outfit = 'resort'
    return {
      ...castActor(format, role, base),
      id: role,
      x: x * zoom,
      y,
      scale: scale * zoom,
      rig: program.sample(base, at),
      movement: { id, actor: role, at, tracks, base, spoken },
    }
  }
}

function buildShot(shot: Shot): Scene {
  // Pan the gym backdrop and the cast together, using the wide shot as the stage.
  const zoom = shot.zoom ?? 1
  const y = ((1330 + (shot.top ?? 0)) * zoom) / (((width * gym.height) / gym.width) * zoom - height)
  const bg = { ...makeBackground(gym.id), x: 0, y, zoom }
  const actors = shot.cast.map((part) => performer(shot, part))
  const caption = {
    ...layerText(format, 'subtitle'),
    name: 'Субтитры',
    font: 'Manrope' as const,
    size: 54,
    y: 988,
    width: 1720,
    back: '#1d1b28',
  }
  const frames = Array.from({ length: shot.frames }, (_, i) => {
    const layers: Layer[] = []
    for (const sample of actors) {
      const actor = sample(i)
      if (actor) layers.push(actor)
    }
    const line = shot.speech?.lines.find(([start, end]) => i >= start && i < end)
    if (line) layers.push({ ...caption, text: line[2] })
    return frame({ ...bg }, layers)
  })
  return { id: uid(), name: shot.name, frames }
}

function sounds(shot: Shot): Sound[] {
  const { speech, steps = [] } = shot
  if (!speech) return steps
  const name =
    rig.characters.find((c) => c.id === speech.role)!.name +
    ' · ' +
    speech.lines.map((l) => l[2]).join(' ')
  return [{ name, file: speech.file, duration: speech.duration, start: speech.lines[0][0] }, ...steps]
}

export function twoSlices(clips: Record<string, string>): Project {
  const doc = project('По два куска', format, fps, false)
  doc.scenes = script.map((shot) => {
    const scene = buildShot(shot)
    for (const { file, name, start, duration } of sounds(shot)) {
      if (!clips[file]) throw Error('Нет записи «' + name + '».')
      const id = uid()
      doc.media[id] = { id, name, kind: 'audio', data: clips[file], duration }
      doc.sounds.push({
        id: uid(),
        media: id,
        name,
        sceneId: scene.id,
        start: start / fps,
        length: duration,
        trim: 0,
        gain: file === shot.speech?.file ? 0.9 : 0.65,
        fadeIn: 0.008,
        fadeOut: 0.025,
        muted: false,
      })
    }
    return scene
  })
  return doc
}

export async function twoSlicesExample() {
  const clips = await Promise.all(
    script.flatMap(sounds).map(async ({ file }) => {
      const response = await fetch(localFile('two-slices/' + file + '.mp3'))
      if (!response.ok) throw Error('Не удалось загрузить звук примера.')
      return [file, await readURL(await response.blob())]
    }),
  )
  return twoSlices(Object.fromEntries(clips))
}
