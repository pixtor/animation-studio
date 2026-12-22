import { podcastSet } from '../art/podcastSet'
import { localFile, readURL } from '../art/resources'
import * as rig from '../rig'
import { compileMotion } from '../rig/choreo/playMotion'
import type { MotionTrack, MotionId, MotionSide } from '../rig/choreo/motions.mjs'
import { castActor, frame, layerText, makeBackground, project, uid } from './model'
import type { Actor, Frame, Layer, Project, Scene } from './model'
import { visemes } from './speech'

const format = '16:9'
const fps = 12
const cast = ['timur', 'askar'] as const
type Speaker = (typeof cast)[number]
type Word = [start: number, end: number, text: string]
type Shot = {
  name: string
  speaker: Speaker
  frames: number
  start: number
  duration: number
  lines: Word[]
  scale?: number
  reaction?: number
} & Record<Speaker, MotionTrack[]>
const move = (motion: MotionId, start = 0, end = 1, side?: MotionSide, strength = 1): MotionTrack => ({
  motion,
  start,
  end,
  side,
  strength,
})

// Times in the spoken phrases are in frames from the beginning of each shot.
// The long pause before the punch line belongs to the original recording.
const script: Shot[] = [
  {
    name: 'День отдыха',
    speaker: 'askar',
    frames: 43,
    start: 3,
    duration: 3.116125,
    lines: [
      [3, 21, 'Тимер, а сколько подходов'],
      [21, 40, 'ты делаешь в день отдыха?'],
    ],
    askar: [
      move('micLean', 0.07, 0.59, 'left', 0.67),
      move('oneBrow', 0.09, 0.86, 'left'),
      move('tableBeat', 0.18, 0.92, 'left'),
      move('point', 0.29, 0.68, 'left'),
      move('blink', 0.78, 0.9),
    ],
    timur: [
      move('blink', 0.25, 0.36),
      move('listenTilt', 0.34, 0.99, 'right', 0.62),
      move('browFlash', 0.63, 0.88),
      move('tableTap', 0.06, 0.54, 'right'),
    ],
  },
  {
    name: 'Восемь. Иногда десять',
    speaker: 'timur',
    frames: 32,
    start: 3,
    duration: 1.876,
    scale: 1.48,
    lines: [
      [3, 11, 'Ну, восемь.'],
      [15, 25, 'Иногда десять.'],
    ],
    timur: [
      move('lookUp', 0.01, 0.44, undefined, 0.62),
      move('ponderNod', 0.21, 0.97, 'right', 0.63),
      move('tableBeat', 0.35, 0.96, 'right', 0.86),
      move('offerPalm', 0.36, 0.92, 'right'),
      move('oneBrow', 0.38, 0.93, 'right'),
      move('blink', 0.31, 0.45),
    ],
    askar: [move('nod', 0.18, 0.8)],
  },
  {
    name: 'К штанге?',
    speaker: 'askar',
    frames: 18,
    start: 2,
    duration: 0.83,
    scale: 1.82,
    lines: [[2, 12, 'К штанге?']],
    askar: [
      move('chinUp', 0.02, 0.92, undefined, 0.55),
      move('eyesWide', 0, 0.82),
      move('confusedBrows', 0.04, 0.98, 'left'),
    ],
    timur: [move('blink', 0.2, 0.48)],
  },
  {
    name: 'Секрет Тимура',
    speaker: 'timur',
    frames: 38,
    start: 3,
    duration: 2.41,
    scale: 1.58,
    reaction: 19,
    lines: [
      [3, 9, 'Нет.'],
      [21, 32, 'К холодильнику.'],
    ],
    timur: [
      move('shake', 0.02, 0.34, 'right', 0.42),
      move('heavyLids', 0.18, 0.53),
      move('micLean', 0.43, 0.95, 'right', 0.68),
      move('oneBrow', 0.41, 0.94, 'right'),
      move('tableTap', 0.23, 0.57, 'right'),
    ],
    askar: [move('lostGaze', 0.12, 0.8, undefined, 0.45), move('browLift', 0.52, 1)],
  },
  {
    name: 'В сборной',
    speaker: 'askar',
    frames: 37,
    start: 4,
    duration: 1.377,
    lines: [[4, 21, 'Так я тогда в сборной!']],
    askar: [
      move('recoilHead', 0, 0.44, undefined, 0.62),
      move('browLift', 0.05, 0.52),
      move('tableBeat', 0.08, 0.86, 'left'),
      move('thumbsUp', 0.21, 0.65, 'left'),
      move('laughToss', 0.55, 1, undefined, 0.58),
      move('squeezeEyes', 0.62, 0.92),
    ],
    timur: [
      move('suppressLaugh', 0, 0.42),
      move('chuckle', 0.42, 0.97),
      move('laughEyes', 0.46, 0.94),
      move('laughToss', 0.45, 1, undefined, 0.64),
    ],
  },
]

function seated(speaker: Speaker, tableId: string) {
  const leftSeat = speaker === cast[0]
  const side = leftSeat ? 'right' : 'left'
  const p = rig.action(speaker, rig.neutral(speaker, leftSeat ? 7 : 1), 'sit', 1)
  // Only the near arm rests on the desk. The far hand stays on the knee.
  const rest = compileMotion(speaker, [
    move('deskRest', 0, 1, side),
    move('tableRest', 0, 1, side),
  ])!.sample(p, 0.5)
  rest.q.gazeX = leftSeat ? 49 : -49
  rest.details = { ...rest.details, support: 'desk' }
  const actor = castActor(format, speaker, rest)
  actor.id = speaker
  actor.shadow = false
  actor.scale = leftSeat ? 1.365 : 1.51
  // Keep Askar’s fingertips outside Timur’s close-up even during the nod.
  actor.x = leftSeat ? 448 : 1516
  actor.y = leftSeat ? 745 : 771
  actor.armsOver = leftSeat ? { ra: tableId } : { la: tableId }
  return actor
}
function performer(shot: Shot, speaker: Speaker, tableId: string) {
  const base = seated(speaker, tableId)
  const speech = shot.speaker === speaker
  const tracks = shot[speaker]
  const program = compileMotion(speaker, tracks, [], speech)!
  const id = uid()
  const mouths = new Map<number, number>()
  if (speech)
    for (const [start, end, text] of shot.lines) {
      // The short question peaks on «а» and the second vowel. Keep the
      // consonant closure between the two audible stresses just one frame.
      const shapes =
        text === 'К штанге?'
          ? [0, 3, 8, 7, 2, 2, 7, 3, 3, 0].map((index) => rig.mouths[index])
          : visemes(text, fps, 1, end - start)
      shapes.forEach((m, i) => mouths.set(start + i, Math.max(0, rig.mouths.indexOf(m))))
    }
  return (i: number): Actor => {
    const at = i / (shot.frames - 1)
    const pose = base.rig!
    const mouth = mouths.get(i)
    const drawing = mouth == null ? pose : rig.setFace(pose, 'mouth', mouth)
    return {
      ...base,
      rig: program.sample(drawing, at),
      movement: { id, at, actor: speaker, tracks, base: drawing, spoken: speech },
    }
  }
}

function buildShot(shot: Shot, set: ReturnType<typeof podcastSet>): Scene {
  const actors = cast.map((speaker) => performer(shot, speaker, set.tabletop.id))
  const caption = {
    ...layerText(format, 'subtitle'),
    name: 'Субтитры',
    font: 'Manrope' as const,
    size: 56,
    y: 949,
    width: 1730,
    back: '#201928',
  }
  const frames: Frame[] = Array.from({ length: shot.frames }, (_, i) => {
    const zoom = (shot.scale ?? 1) + (shot.reaction && i >= shot.reaction ? 0.22 : 0)
    const x = shot.speaker === cast[0] ? 960 / zoom : 1920 - 960 / zoom
    const y = 540 / zoom + 10 * (zoom - 1)
    const layers: Layer[] = [
      ...set.backs,
      zoom === 1 ? set.sign : set.blurred,
      ...actors.map((sample) => sample(i)),
      set.tabletop,
      set.left,
      set.right,
    ]
    const view =
      zoom === 1
        ? layers
        : layers.map((l) => ({
            ...l,
            x: 960 + (l.x - x) * zoom,
            y: 540 + (l.y - y) * zoom,
            scale: l.scale * zoom,
          }))
    const words = shot.lines.find(([from, to]) => i >= from && i < to)
    if (words) {
      const clearHand = shot.speaker === cast[0] && zoom > 1 && zoom < 1.7
      view.push({ ...caption, text: words[2], x: clearHand ? 1590 : caption.x })
    }
    const bg = { ...makeBackground('show-stage'), zoom, x: shot.speaker === cast[0] ? 0 : 1, y: 0.044 }
    return frame(bg, view)
  })
  return { name: shot.name, frames, id: uid() }
}

export function podcast(voices: string[]): Project {
  if (voices.length !== script.length) throw Error('Для подкаста нужны все пять реплик.')
  const doc = project('Общение на подкасте', format, fps, false)
  const set = podcastSet(doc)
  doc.scenes = script.map((s, i) => {
    const scene = buildShot(s, set)
    const id = uid()
    const name = (s.speaker === 'timur' ? 'Тимур' : 'Аскар') + ' · ' + s.lines.map((w) => w[2]).join(' ')
    doc.media[id] = { id, name, kind: 'audio', data: voices[i], duration: s.duration }
    doc.sounds.push({
      id: uid(),
      media: id,
      name,
      sceneId: scene.id,
      start: s.start / fps,
      length: s.duration,
      trim: 0,
      gain: 0.9,
      fadeIn: 0.008,
      fadeOut: 0.025,
      muted: false,
    })
    return scene
  })
  return doc
}
export async function podcastExample() {
  const voices = await Promise.all(
    script.map(async (_, i) => {
      const response = await fetch(localFile('podcast/line-' + (i + 1) + '.mp3'))
      if (!response.ok) throw Error('Не удалось загрузить звук подкаста.')
      return readURL(await response.blob())
    }),
  )
  return podcast(voices)
}
