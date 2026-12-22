import { tickCount } from './model'
import type { Project, Sound } from './model'

type Span = { start: number; duration: number }
export interface AudioSlice {
  clip: Sound
  // Seconds in the displayed/exported range, not necessarily the project.
  start: number
  length: number
  // Position, effective duration and loop period in the original clip.
  // These preserve a global clip's phase and fades across scene cuts.
  elapsed: number
  duration: number
  period: number
}

export function clipPeriod(clip: Sound, mediaDuration?: number) {
  return Math.max(0, Math.min(clip.length, mediaDuration == null ? Infinity : mediaDuration - clip.trim))
}

// Edit points live on the owner's clock. Calculate all offsets from integer
// ticks each time so that rearranging, retiming or copying a scene cannot
// silently move the sound inside it or permanently trim the user's source.
export function planAudio(doc: Project, sceneIndex: number | null = null) {
  const windows = new Map<string, Span>()
  let ticks = 0
  for (const scene of doc.scenes) {
    const n = tickCount(scene)
    windows.set(scene.id, { start: ticks / doc.fps, duration: n / doc.fps })
    ticks += n
  }
  const whole = { start: 0, duration: ticks / doc.fps }
  const selected = sceneIndex === null ? undefined : doc.scenes[sceneIndex]
  const target =
    sceneIndex === null ? whole : (windows.get(selected?.id ?? '') ?? { start: 0, duration: 0 })
  const slices: AudioSlice[] = []
  for (const clip of doc.sounds) {
    if (selected && clip.sceneId && clip.sceneId !== selected.id) continue
    const owner = clip.sceneId ? windows.get(clip.sceneId) : whole
    if (!owner) continue
    const period = clipPeriod(clip, doc.media[clip.media]?.duration)
    if (!period) continue
    const duration = Math.min(owner.duration - clip.start, clip.loop ? Infinity : period)
    const offset = owner.start - target.start + clip.start
    const start = Math.max(0, offset)
    const elapsed = Math.max(0, -offset)
    const length = Math.min(duration - elapsed, target.duration - start)
    // An exact cut can have floating point residue. Keep even a single PCM sample.
    if (length > 1e-9) slices.push({ clip, start, length, elapsed, duration, period })
  }
  return { ...target, slices }
}
export const audible = (s: AudioSlice) => !s.clip.muted && s.clip.gain > 0

// A clip can start before this range and end after it. Don't restart its
// envelope at either boundary when mixing a single scene or resuming playback.
export function envelope(s: AudioSlice, elapsed: number, end: number) {
  const fadeIn = Math.min(s.duration / 2, s.clip.fadeIn)
  const fadeOut = Math.min(s.duration / 2, s.clip.fadeOut)
  const knots = [elapsed]
  for (const t of [fadeIn, s.duration - fadeOut]) {
    if (t > elapsed && t < end && t !== knots.at(-1)) knots.push(t)
  }
  knots.push(end)
  return knots.map((t) => ({
    time: t - elapsed,
    gain:
      s.clip.gain *
      Math.min(fadeIn ? t / fadeIn : 1, fadeOut ? Math.max(0, s.duration - t) / fadeOut : 1, 1),
  }))
}

export function removeSounds(doc: Project, match: (clip: Sound) => boolean) {
  const media = new Set(doc.sounds.filter(match).map((c) => c.media))
  if (!media.size) return
  doc.sounds = doc.sounds.filter((s) => !match(s))
  for (const clip of doc.sounds) media.delete(clip.media)
  for (const id of media) if (doc.media[id]?.kind === 'audio') delete doc.media[id]
}
