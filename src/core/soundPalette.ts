import { uid } from './model'
import type { Media, Project, Scene, Sound } from './model'

export const themes = {
  stroll: { name: 'Прогулка', bpm: 108 },
  drive: { name: 'Разминка', bpm: 128 },
  dusk: { name: 'Сумерки', bpm: 84 },
  comic: { name: 'На цыпочках', bpm: 120 },
}
export type Theme = keyof typeof themes
type Choice = { sceneId?: string; theme: Theme }
const names = Object.keys(themes) as Theme[]
export function suggestTheme(scene: Scene, index = 0): Theme {
  const frame = scene.frames[0]
  const clue = [scene.name, frame?.bg.source, scene.story?.plan.location].join(' ').toLowerCase()
  if (
    /gym|track|(^|[^а-яё])зал[ауе]?($|[^а-яё])|тренир|гантел|бег|спорт|зарядк|пробежк/.test(clue) ||
    frame?.layers.some((l) => l.kind === 'actor' && l.motion?.kind === 'run')
  )
    return 'drive'
  if (/night|sofa|вечер|ночь|закат|уснул|спит|диван|sunset/.test(clue)) return 'dusk'
  if (/lift|store|лифт|игруш|сме[хш]|сюрприз|шутк/.test(clue)) return 'comic'
  if (/park|forest|shore|улиц|парк|пляж|прогулк|аллея/.test(clue)) return 'stroll'
  return names[index % names.length]
}
export function unscoredScenes(doc: Project) {
  const filled = new Set(doc.sounds.map((c) => c.sceneId))
  return doc.scenes.flatMap((s, i) =>
    s.frames.length && !filled.has(s.id) ? [{ sceneId: s.id, theme: suggestTheme(s, i) }] : [],
  )
}

// Original, self-contained 16-beat loops. Render only on demand; the resulting
// WAV becomes ordinary editable project media, including on offline devices.
const rate = 24000,
  tau = 2 * Math.PI
const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)
function renderLoop(style: Theme) {
  const beat = 60 / themes[style].bpm,
    size = Math.round(rate * beat * 16)
  const pcm = new Float32Array(size)
  const soft = style === 'dusk',
    sport = style === 'drive',
    comic = style === 'comic'
  let seed = 12769 + names.indexOf(style)
  function stroke(at: number, duration: number, osc: (seconds: number, t: number) => number) {
    const first = Math.round(at * beat * rate),
      length = Math.max(2, Math.round(duration * rate))
    for (let i = 0; i < length; i++) {
      const k = (first + i) % size
      pcm[k] += osc(i / rate, i / (length - 1))
    }
  }
  function tone(
    at: number,
    note: number,
    beats: number,
    level: number,
    voice: 'pluck' | 'bass' | 'pad' | 'bell',
  ) {
    const f = hz(note) * tau,
      period = beat * beats
    const pad = voice === 'pad',
      low = voice === 'bass'
    const attack = pad ? 0.12 : low ? 0.012 : 0.004
    stroke(at, period, (s, t) => {
      const a = f * s
      const env = Math.min(s / attack, 1) * Math.pow(1 - t, pad ? 1.1 : low ? 1.75 : 2.9)
      const overtone = pad
        ? 0.55 * Math.sin(a * 1.003)
        : low
          ? 0.24 * Math.sin(a * 2) + 0.08 * Math.sin(a * 3)
          : voice === 'bell'
            ? 0.3 * Math.sin(a * 2.013) + 0.16 * Math.sin(a * 3.96)
            : (0.48 * Math.sin(a * 2) + 0.19 * Math.sin(3 * a)) * Math.exp(-14 * s)
      return (Math.sin(a) + overtone) * level * env
    })
  }
  function drum(at: number, kind: 'kick' | 'rim' | 'hat', gain: number) {
    let prev = 0
    stroke(at, kind === 'kick' ? 0.21 : kind === 'rim' ? 0.11 : 0.056, (s, t) => {
      if (kind === 'kick')
        return (
          gain *
          Math.sin(tau * (52 * s + 2.9 * (1 - Math.exp(-45 * s)))) *
          Math.min(1, s * 400) *
          (1 - t) ** 3
        )
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const n = seed / 2147483648 - 1
      const noise = n - prev
      prev = n
      const wave = kind === 'rim' ? 0.6 * Math.sin(2 * tau * 182 * s) + 0.43 * noise : noise
      return gain * Math.min(1, s * 800) * (1 - t) ** 4 * wave
    })
  }
  const harmonies = {
    stroll: [
      [43, 59, 62, 69],
      [40, 55, 59, 62],
      [36, 55, 59, 64],
      [38, 54, 60, 64],
    ],
    drive: [
      [38, 53, 57, 60],
      [34, 53, 57, 62],
      [41, 57, 60, 64],
      [36, 55, 60, 62],
    ],
    dusk: [
      [40, 55, 59, 66],
      [36, 55, 59, 64],
      [43, 54, 59, 62],
      [38, 54, 57, 64],
    ],
    comic: [
      [41, 57, 60, 62],
      [38, 53, 57, 60],
      [43, 58, 62, 65],
      [36, 52, 58, 62],
    ],
  }[style]
  for (let j = 0; j < 4; j++) {
    const n = j * 4,
      [bass, ...chord] = harmonies[j]
    if (soft) {
      tone(n, bass, 4.2, 0.165, 'bass')
      chord.forEach((v, i) => tone(n + 0.08 * i, v, 4.9, 0.064, 'pad'))
      tone(n + 0.5, chord[1] + 12, 3, 0.091, 'bell')
      tone(n + 2.25, chord[j % 3] + 12, 2.4, 0.077, 'bell')
      if (j === 3) tone(n + 3.5, 66, 2, 0.07, 'bell')
      continue
    }
    tone(n, bass, sport ? 0.87 : 1.55, 0.23, 'bass')
    tone(n + 2, bass + (comic ? 7 : 0), sport ? 0.8 : 1.1, 0.19, 'bass')
    if (sport) {
      tone(n + 1.5, bass + 12, 0.44, 0.155, 'bass')
      tone(n + 3.25, bass + 7, 0.6, 0.18, 'bass')
    }
    for (const off of comic ? [1, 3] : sport ? [0.5, 1.75, 2.5, 3.5] : [0.5, 1.62, 3]) {
      chord.forEach((v, i) =>
        tone(n + off + i * 0.014, v, comic ? 0.42 : sport ? 0.53 : 0.91, 0.061, 'pluck'),
      )
    }
    const motif = comic ? [0, 1.5, 1.75, 2, 3.5] : sport ? [0, 0.75, 2.5, 3.25] : [0, 0.62, 1, 2.5, 3.12]
    motif.forEach((off, i) => {
      if ((i === 4 || (i === 3 && sport)) && j % 2 === 0) return
      const note = chord[[0, 2, 1, 2, 0][(i + j) % 5]] + 12
      tone(
        n + off,
        note,
        comic ? 0.35 : sport ? 0.54 : 0.91,
        comic ? 0.15 : 0.102,
        comic ? 'pluck' : 'bell',
      )
    })
    for (let i = 0; i < 4; i++) {
      if (sport || i % 2 === 0) drum(n + i, 'kick', sport ? 0.39 : 0.18)
      if (i % 2 === 1) drum(n + i, 'rim', comic ? 0.077 : sport ? 0.19 : 0.09)
      drum(n + i + (sport ? 0.5 : 0.58), 'hat', sport ? 0.08 : 0.046)
      if (sport) drum(n + i + 0.75, 'hat', 0.029)
    }
  }
  return pcm
}

function wav(samples: Float32Array) {
  const data = new Uint8Array(44 + samples.length * 2)
  const view = new DataView(data.buffer)
  const tag = (i: number, s: string) => data.set(new TextEncoder().encode(s), i)
  const u32 = (i: number, n: number) => view.setUint32(i, n, true)
  const u16 = (i: number, n: number) => view.setUint16(i, n, true)
  tag(0, 'RIFF')
  u32(4, data.length - 8)
  tag(8, 'WAVEfmt ')
  u32(16, 16)
  u16(20, 1)
  u16(22, 1)
  u32(24, rate)
  u32(28, rate * 2)
  u16(32, 2)
  u16(34, 16)
  tag(36, 'data')
  u32(40, data.length - 44)
  let peak = 0.0001
  for (const x of samples) peak = Math.max(peak, Math.abs(x))
  for (const [i, x] of samples.entries()) view.setInt16(44 + 2 * i, Math.round((28600 * x) / peak), true)
  let binary = ''
  for (let i = 0; i < data.length; i += 8192)
    binary += String.fromCharCode(...data.subarray(i, i + 8192))
  return 'data:audio/wav;base64,' + btoa(binary)
}
const bank = new Map<Theme, Media>()
function soundtrack(theme: Theme) {
  const preset = bank.get(theme)
  if (preset) return preset
  const samples = renderLoop(theme)
  const m: Media = {
    id: uid(),
    kind: 'audio',
    name: themes[theme].name,
    data: wav(samples),
    duration: samples.length / rate,
  }
  bank.set(theme, m)
  return m
}
export function musicClips(doc: Project, picks: Choice[]) {
  const pool = new Map<Theme, Media>()
  const sounds = picks.map(({ sceneId, theme }): Sound => {
    let source = pool.get(theme)
    if (!source) {
      const item = soundtrack(theme)
      source = Object.values(doc.media).find((m) => m.kind === 'audio' && m.data === item.data) ?? {
        ...item,
        id: uid(),
      }
      pool.set(theme, source)
    }
    return {
      id: uid(),
      media: source.id,
      name: source.name,
      ...(sceneId ? { sceneId } : {}),
      start: 0,
      length: source.duration!,
      trim: 0,
      gain: 0.45,
      muted: false,
      loop: true,
      fadeIn: 0.05,
      fadeOut: 0.24,
    }
  })
  return { sounds, media: [...pool.values()] }
}
export function musicSample(theme: Theme) {
  const media = soundtrack(theme),
    duration = media.duration!
  const clip: Sound = {
    id: media.id,
    media: media.id,
    name: media.name,
    start: 0,
    length: duration,
    trim: 0,
    gain: 0.45,
    muted: false,
    fadeIn: 0.05,
    fadeOut: 0.35,
  }
  return { media, slice: { clip, start: 0, length: duration, duration, period: duration, elapsed: 0 } }
}
