import type { KeyboardEvent } from 'react'
import { PersonStanding, Pin } from 'lucide-react'
import { toWorld, toLocal } from '../art/paint'
import { artwork, pivot } from '../art/puppet'
import type { Actor, Point } from '../core/model'
import { poseOf } from '../core/puppets'
import { editActor, selectedActor, toast, toggleJoints, useEditor } from '../core/store'
import { moveJoint, setPin } from '../rig'
import type { Limb, RigPoint, RigPose, RigSolution } from '../rig'
import { Icon } from './Atoms'

const names = {
  hip: 'Таз',
  chest: 'Корпус',
  head: 'Наклон головы',
  ra: 'Правая кисть',
  la: 'Левая кисть',
  rl: 'Правая стопа',
  ll: 'Левая стопа',
  raBend: 'Правый локоть',
  laBend: 'Левый локоть',
  rlBend: 'Правое колено',
  llBend: 'Левое колено',
}
export type Handle = keyof typeof names
export const jointLabel = (key: Handle) => names[key]
const limbs: Limb[] = ['ra', 'la', 'rl', 'll']
function isEnd(key: Handle): key is Limb {
  return key.length === 2
}
function editable(pose: RigPose, key: Handle) {
  return !pose.u.pair || key === 'head' || key.startsWith('rl') || key.startsWith('ll')
}

function pointOf(solution: RigSolution, key: Handle): RigPoint {
  if (key === 'hip' || key === 'chest' || key === 'head') return solution.body[key]
  const bone = solution.limbs[key.slice(0, 2) as Limb]
  return isEnd(key) ? bone.w : bone.e
}

export function shiftedJoint(a: Actor, pose: RigPose, key: Handle, delta: Point): RigPose {
  const { solution, camera } = artwork(a.character, pose)
  const [x, y] = isEnd(key) && pose.u[key].pin ? solution.limbs[key].support : pointOf(solution, key)
  const shift = toLocal(a, { x: a.x + delta.x, y: a.y + delta.y })
  return moveJoint(a.character, pose, key, [x + shift.x / camera.scale, y + shift.y / camera.scale])
}

function changeJoint(key: Handle, update: (actor: Actor, pose: RigPose) => RigPose, group = '') {
  try {
    editActor((a) => {
      const pose = poseOf(a)
      if (!pose || !editable(pose, key)) return
      a.rig = update(a, pose)
      delete a.motion
    }, group)
  } catch (e) {
    toast(e instanceof Error ? e.message : 'Не удалось изменить сустав')
  }
}
export function commitJoint(key: Handle, delta: Point, group = '') {
  changeJoint(key, (actor, pose) => shiftedJoint(actor, pose, key, delta), group)
}

function toggleEnd(key: Limb) {
  changeJoint(key, (actor, pose) => setPin(actor.character, pose, key, !pose.u[key].pin))
}

function adjustJoint(e: KeyboardEvent, key: Handle) {
  const step = e.shiftKey ? 10 : 1
  if (e.key.startsWith('Arrow')) {
    e.preventDefault()
    commitJoint(
      key,
      {
        x: e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0,
        y: e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0,
      },
      'nudge-' + key,
    )
  } else if (isEnd(key) && (e.key === 'Enter' || e.code === 'Space')) {
    e.preventDefault()
    if (!e.repeat) toggleEnd(key)
  }
}

export function JointTool({ mobile = false }: { mobile?: boolean }) {
  const selected = useEditor(selectedActor)
  const active = useEditor((s) => s.tool === 'joints')
  if (!selected?.rig || selected.hidden || selected.locked) return null
  return (
    <Icon
      icon={PersonStanding}
      active={active}
      label={mobile ? 'Суставы' : 'Суставы (K)'}
      className={'joint-tool' + (mobile ? ' mobile' : '')}
      onClick={toggleJoints}
    >
      <span>Суставы</span>
    </Icon>
  )
}

// In profile the far wrist can land directly behind the near one. Separate only
// the buttons in screen space and keep their original anchors for drag deltas.
function separate(keys: Handle[], points: Record<Handle, Point>, distance: number) {
  const result = Object.fromEntries(keys.map((k) => [k, { ...points[k] }])) as Record<Handle, Point>
  for (let i = 0; i < 6; i++)
    for (let a = 0; a < keys.length; a++)
      for (let b = 0; b < a; b++) {
        const p = result[keys[a]],
          q = result[keys[b]]
        const dx = p.x - q.x,
          dy = p.y - q.y,
          d = Math.hypot(dx, dy)
        if (d >= distance) continue
        const gap = (distance - d) / 2
        const x = gap * (d < 0.1 ? 1 : dx / d),
          y = gap * (d < 0.1 ? 0 : dy / d)
        p.x += x
        p.y += y
        q.x -= x
        q.y -= y
      }
  return result
}

export function Joints({
  actor,
  pose,
  k,
  active,
  mobile,
}: {
  actor: Actor
  pose: RigPose
  k: number
  active?: Handle
  mobile: boolean
}) {
  const { solution, camera } = artwork(actor.character, pose)
  const keys = (Object.keys(names) as Handle[]).filter((key) => editable(pose, key))
  const project = ([x, y]: RigPoint) => {
    const world = toWorld(actor, {
      x: x * camera.scale + camera.x - pivot[0],
      y: y * camera.scale + camera.y - pivot[1],
    })
    return { x: world.x * k, y: world.y * k }
  }
  const points = Object.fromEntries(keys.map((key) => [key, project(pointOf(solution, key))])) as Record<
    Handle,
    Point
  >
  const targets = separate(keys, points, mobile ? 26 : 18)
  const lines = (nodes: RigPoint[]) =>
    nodes
      .map(project)
      .map((p) => p.x + ',' + p.y)
      .join(' ')
  const { hip, chest, neck, head } = solution.body
  return (
    <div className="joint-overlay" role="group" aria-label="Суставы персонажа">
      <svg width="100%" height="100%" aria-hidden>
        <polyline points={lines([hip, chest, neck, head])} />
        {limbs.map((key) => {
          const { s, e, w } = solution.limbs[key]
          return (
            <g key={key} className={'side-' + key[0]}>
              <polyline points={lines([key.endsWith('l') ? hip : neck, s, e, w])} />
              <circle cx={project(s).x} cy={project(s).y} r={2.2} />
            </g>
          )
        })}
        {keys.map((key) => {
          const a = points[key],
            b = targets[key]
          if (Math.hypot(a.x - b.x, a.y - b.y) < 3) return null
          return <line key={key} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
        })}
      </svg>
      {keys.map((key) => {
        const end = isEnd(key)
        const pinned = end && pose.u[key].pin
        const name = names[key]
        const { x, y } = targets[key]
        const cls = [
          key.length > 2 && !key.endsWith('Bend') ? 'body-point' : 'side-' + key[0],
          end ? 'end' : '',
          active === key ? 'moving' : '',
          pinned ? 'pinned' : '',
        ].join(' ')
        const hint =
          name + (end ? ' · Двойной щелчок, чтобы ' + (pinned ? 'открепить' : 'закрепить') : '')
        return (
          <button
            type="button"
            className={'joint-point ' + cls}
            key={key}
            aria-label={name}
            aria-pressed={end ? pinned : undefined}
            title={hint}
            data-action={'joint:' + key}
            style={{ left: x, top: y }}
            onDoubleClick={(e) => {
              e.stopPropagation()
              if (isEnd(key)) toggleEnd(key)
            }}
            onKeyDown={(e) => adjustJoint(e, key)}
          >
            <i>{pinned && <Pin size={10} strokeWidth={2.5} />}</i>
          </button>
        )
      })}
    </div>
  )
}
