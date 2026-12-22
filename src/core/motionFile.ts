import { resolve } from '../rig'
import type { CharacterId, RigPoint, RigPose } from '../rig'
import { castActor, frame, uid } from './model'
import type { Actor, Background, Project, Scene } from './model'
import { motionFile } from './validation'

// A key always receives at least one tick. Round the cumulative duration, while
// reserving a tick for every remaining key, to avoid drift across the scene.
function timing(keys: { ticks: number }[], rate: number) {
  const end = Math.max(keys.length, Math.round(keys.reduce((sum, k) => sum + k.ticks, 0) * rate))
  let source = 0,
    target = 0
  return keys.map(({ ticks }, i) => {
    source += ticks
    const next = Math.min(end - (keys.length - i - 1), Math.max(target + 1, Math.round(source * rate)))
    const span = next - target
    target = next
    return span
  })
}

const point = (p: RigPoint) => p.length === 2 && p.every(Number.isFinite)

function renderable(id: CharacterId, pose: RigPose) {
  try {
    const { layers, solution, feet } = resolve(id, pose)
    return (
      layers.some((l) => l.paths.some((p) => p.d)) &&
      layers.every((l) => l.paths.every((p) => !/(?:NaN|Infinity|undefined)/.test(p.d))) &&
      Object.values(solution.body).every(point) &&
      Object.values(solution.limbs).every(({ s, e, w }) => point(s) && point(e) && point(w)) &&
      Object.values(feet).every((foot) => Number.isFinite(foot.low) && foot.contacts.every(point))
    )
  } catch {
    return false
  }
}

/** Read the portable Figma keys without changing the open document. */
export async function readMotionScene(
  file: Blob,
  doc: Project,
  background: Background,
  selected?: Actor,
): Promise<Scene> {
  if (file.size > 2 * 1024 * 1024) throw Error('Файл движения больше 2 МБ')
  let raw: unknown
  try {
    raw = JSON.parse(await file.text())
  } catch {
    throw Error('Не удалось прочитать JSON. Выберите файл движения из Figma.')
  }
  if (
    raw &&
    typeof raw === 'object' &&
    'frames' in raw &&
    Array.isArray(raw.frames) &&
    raw.frames.length > 64
  )
    throw Error('В одном файле может быть до 64 ключей')
  const parsed = motionFile.safeParse(raw)
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.path
    if (first?.[0] === 'frames' && typeof first[1] === 'number')
      throw Error('Проверьте позу и длительность ключа №' + (first[1] + 1))
    throw Error('Выберите файл .motion.json с движением из Figma')
  }
  const { character: source, title, frames, fps } = parsed.data
  const character = source === 'timur' && frames.every((key) => key.pose.outfit !== 'resort')
    ? 'koresh'
    : source
  const count = doc.scenes.reduce((n, s) => n + s.frames.length, 0)
  if (count + frames.length > 5000 || doc.scenes.length >= 1000)
    throw Error('С новой сценой проект превысит предел в 5 000 кадров или 1 000 сцен')

  // Only the solver may generate paths. Validate all keys before adding the scene.
  for (const [index, key] of frames.entries()) {
    if (!renderable(character, key.pose))
      throw Error('Не удалось отрисовать позу в ключе №' + (index + 1))
    if (index % 6 === 5) await new Promise<void>((done) => setTimeout(done, 0))
  }

  const spans = timing(frames, doc.fps / fps)
  const id = uid()
  return {
    id: uid(),
    name: title,
    frames: frames.map(({ pose }, i) => {
      const actor = castActor(doc.format, character, pose)
      actor.id = id
      if (selected?.rig && !selected.hidden) {
        actor.x = selected.x
        actor.y = selected.y
        actor.scale = selected.scale
        if (selected.character === character && selected.name.trim()) actor.name = selected.name
      }
      return { ...frame(background, [actor]), ticks: spans[i] }
    }),
  }
}
