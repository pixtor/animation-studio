import * as rig from '../../rig'
import type { CharacterId, RigPose } from '../../rig'
import { compileMotion } from '../../rig/choreo/playMotion'
import type { MotionTrack, MotionId, MotionSide } from '../../rig/choreo/motions.mjs'
import {
  base,
  byLocation,
  castActor,
  clamp,
  formats,
  frame,
  layerText,
  makeBackground,
  uid,
} from '../model'
import type { Actor, Layer, Picture, Project } from '../model'
import { visemes } from '../speech'

export type Cue = [from: number, until: number, speaker: CharacterId | null, text: string]
type Camera = { zoom?: number; x?: number; y?: number }
type Drawing = { layers: Layer[]; camera?: Camera }
type Pose = RigPose | ((i: number) => RigPose)

export function move(
  motion: MotionId,
  start = 0,
  end = 1,
  side?: MotionSide,
  strength = 1,
): MotionTrack {
  return { motion, start, end, side, strength }
}
export function ease(i: number, a: number, b: number) {
  const t = clamp((i - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// Store every prop in the project. Its layer can be moved or removed in a
// saved copy without the example code or a connection to the studio.
export function picture(
  doc: Project,
  name: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): Picture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const source = uid()
  doc.media[source] = { id: source, name, kind: 'image', data: canvas.toDataURL('image/png') }
  return { ...base(name, doc.format), kind: 'image', source, w, h }
}

// Stage positions are in the full shot. Crop the location and all actors
// together. Subtitles use screen coordinates even during a camera push.
export function shot(
  doc: Project,
  location: string,
  name: string,
  count: number,
  lines: Cue[] = [],
  offset = 0.5,
) {
  const [w, h] = formats[doc.format]
  const bg = byLocation.get(location)!
  const cover = Math.max(w / bg.width, h / bg.height)
  const wide = bg.width * cover,
    high = bg.height * cover
  const portrait = h > w
  const caption = {
    ...layerText(doc.format, 'subtitle'),
    name: 'Субтитры',
    font: 'Manrope' as const,
    size: portrait ? 62 : 54,
    y: h * (portrait ? 0.907 : 0.91),
    width: w * 0.91,
    back: '#171729',
  }
  function role(
    id: CharacterId,
    pose: Pose,
    x: number,
    y: number,
    scale: number,
    tracks: MotionTrack[],
  ) {
    const key = uid()
    const mouths = new Map<number, number>()
    for (const [a, b, speaker, text] of lines)
      if (speaker === id) {
        visemes(text, doc.fps, 1, b - a).forEach((m, j) =>
          mouths.set(a + j, Math.max(0, rig.mouths.indexOf(m))),
        )
      }
    const spoken = mouths.size > 0
    const clip = compileMotion(id, tracks, [], spoken)!
    return (i: number): Actor => {
      const at = i / (count - 1)
      const p = typeof pose === 'function' ? pose(i) : pose
      const mouth = mouths.get(i)
      const drawing = mouth == null ? p : rig.setFace(p, 'mouth', mouth)
      return {
        ...castActor(doc.format, id, drawing),
        id,
        x,
        y,
        scale,
        rig: clip.sample(drawing, at),
        movement: { id: key, actor: id, base: drawing, at, tracks, spoken },
      }
    }
  }
  function record(draw: (i: number) => Drawing) {
    const frames = Array.from({ length: count }, (_, i) => {
      const { layers, camera } = draw(i)
      const { zoom = 1, x = w / 2, y = h / 2 } = camera ?? {}
      const left = clamp((x + (wide - w) / 2) * zoom - w / 2, 0, Math.max(0, wide * zoom - w))
      const top = clamp((y + (high - h) * offset) * zoom - h / 2, 0, Math.max(0, high * zoom - h))
      const background = {
        ...makeBackground(location),
        zoom,
        x: wide * zoom > w ? left / (wide * zoom - w) : 0.5,
        y: high * zoom > h ? top / (high * zoom - h) : 0.5,
      }
      const visible = layers.map((l) => ({
        ...l,
        scale: l.scale * zoom,
        x: (l.x + (wide - w) / 2) * zoom - left,
        y: (l.y + (high - h) * offset) * zoom - top,
      }))
      const line = lines.find(([a, b]) => i >= a && i < b)
      if (line) visible.push({ ...caption, text: line[3] })
      return frame(background, visible)
    })
    doc.scenes.push({ id: uid(), name, frames })
  }
  return { role, record }
}
