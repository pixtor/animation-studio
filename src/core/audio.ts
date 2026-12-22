import type { Media, Project, Sound } from './model'
import { uid } from './model'
import { readURL } from '../art/resources'
import { audible, clipPeriod, envelope, planAudio } from './sceneAudio'
import type { AudioSlice } from './sceneAudio'

let player: AudioContext | undefined
const buffers = new Map<string, { media: Media; value: Promise<AudioBuffer> }>()
const context = () => (player ??= new AudioContext())
const sourceData = async (m: Media) =>
  context().decodeAudioData(await (await fetch(m.data)).arrayBuffer())
export function audioBuffer(m: Media) {
  if (m?.kind !== 'audio') throw Error('Аудиофайл не найден')
  const known = buffers.get(m.id)
  // A project imported as a copy may reuse IDs for different media.
  if (known && known.media.data === m.data) return known.value
  const value = sourceData(m)
  buffers.set(m.id, { media: m, value })
  return value
}
export function disposeAudio(except: Project) {
  for (const [id, b] of buffers) if (except.media[id]?.data !== b.media.data) buffers.delete(id)
}
export async function makeClip(file: Blob, name: string, start: number, sceneId?: string) {
  if (file.size > 35 * 1024 * 1024) throw Error('Выберите звук меньше 35 МБ')
  const data = await readURL(file)
  const m: Media = { id: uid(), kind: 'audio', name: name.slice(0, 160), data }
  let buf: AudioBuffer
  try {
    buf = await audioBuffer(m)
  } catch {
    buffers.delete(m.id)
    throw Error('Не удалось прочитать запись. Попробуйте WAV или MP3.')
  }
  if (buf.duration > 1800) {
    buffers.delete(m.id)
    throw Error('Максимальная длительность аудиофайла 30 минут')
  }
  m.duration = buf.duration
  const s: Sound = {
    id: uid(),
    media: m.id,
    name: m.name,
    start,
    ...(sceneId ? { sceneId } : {}),
    trim: 0,
    length: buf.duration,
    gain: 1,
    muted: false,
    fadeIn: 0,
    fadeOut: 0,
  }
  return { m, s }
}

// Both live playback and export consume exactly the same range and gain curve.
function connect(
  play: BaseAudioContext,
  src: AudioBuffer,
  slice: AudioSlice,
  offset: number,
  now: number,
) {
  const { clip } = slice
  const skipped = Math.max(0, offset - slice.start)
  const elapsed = slice.elapsed + skipped
  const period = clipPeriod(clip, src.duration)
  const remaining = Math.min(slice.length - skipped, clip.loop ? Infinity : period - elapsed)
  if (!audible(slice) || remaining <= 1e-9 || period <= 0) return
  const gain = play.createGain(),
    node = play.createBufferSource()
  node.buffer = src
  node.connect(gain)
  gain.connect(play.destination)
  const at = now + Math.max(0, slice.start - offset)
  const [first, ...points] = envelope(slice, elapsed, elapsed + remaining)
  gain.gain.setValueAtTime(first.gain, at)
  for (const p of points) gain.gain.linearRampToValueAtTime(p.gain, at + p.time)
  if (clip.loop) {
    node.loop = true
    node.loopStart = clip.trim
    node.loopEnd = clip.trim + period
  }
  node.start(at, clip.trim + (clip.loop ? elapsed % period : elapsed))
  // A grain duration in start() may include the following sample at a cut.
  // Schedule the exclusive stop on the mixer clock instead.
  node.stop(at + remaining)
  return node
}
export function startSound(p: Project, offset: number, ready?: () => void) {
  let ended = false
  const nodes: AudioBufferSourceNode[] = []
  const tracks = planAudio(p).slices.filter((s) => audible(s) && s.start + s.length > offset)
  if (tracks.length) {
    const audio = context()
    void audio.resume().catch(() => {})
    // Don't lose the opening of a shot while decoding a cold file. Only cues
    // about to start hold the animation clock. Later clips decode in parallel.
    const pending = tracks.map((slice) => ({
      slice,
      data: audioBuffer(p.media[slice.clip.media]).catch(() => undefined),
    }))
    const first = pending.filter((c) => c.slice.start < offset + 0.25)
    void Promise.all(first.map((c) => c.data)).then((decoded) => {
      if (ended) return
      const at = audio.currentTime
      function schedule(slice: AudioSlice, buffer: AudioBuffer | undefined, now: number) {
        if (ended || !buffer) return
        const node = connect(audio, buffer, slice, offset + (now - at), now)
        if (node) nodes.push(node)
      }
      first.forEach((c, i) => schedule(c.slice, decoded[i], at))
      for (const cue of pending)
        if (cue.slice.start >= offset + 0.25) {
          void cue.data.then((buffer) => schedule(cue.slice, buffer, audio.currentTime))
        }
      ready?.()
    })
  } else ready?.()
  return () => {
    ended = true
    for (const n of nodes) n.stop()
  }
}
export async function mixdown(p: Project, sceneIndex: number | null = null) {
  const { duration, slices } = planAudio(p, sceneIndex)
  const tracks = slices.filter(audible)
  if (!tracks.length || duration <= 0) return
  const mixer = new OfflineAudioContext(2, Math.max(1, Math.round(duration * 48000)), 48000)
  for (const slice of tracks) {
    const data = await audioBuffer(p.media[slice.clip.media])
    connect(mixer, data, slice, 0, 0)
  }
  return mixer.startRendering()
}

// Preview a single cue or the scene mix without moving the editor playhead.
// A pending decode may finish after the panel closes or the selection changes.
export function listen(cues: { media: Media; slice: AudioSlice }[], done: (failed?: boolean) => void) {
  let stopped = false
  const sources: AudioBufferSourceNode[] = []
  const audio = context()
  void Promise.all([audio.resume(), Promise.all(cues.map((c) => audioBuffer(c.media)))])
    .then(([, data]) => {
      if (stopped) return
      const at = audio.currentTime
      let live = 0
      for (const [i, c] of cues.entries()) {
        const source = connect(audio, data[i], c.slice, 0, at)
        if (!source) continue
        sources.push(source)
        live++
        source.onended = () => {
          live--
          if (!stopped && live === 0) done()
        }
      }
      if (!live) done()
    })
    .catch(() => {
      if (!stopped) done(true)
    })
  return () => {
    stopped = true
    for (const source of sources) source.stop()
  }
}
