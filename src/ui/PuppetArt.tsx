import { memo, useLayoutEffect, useRef } from 'react'
import { paintPreview } from '../art/puppet'
import type { DetailMode } from '../art/puppet'
import { actorComponent } from '../art/paint'
import type { CharacterId, RigPose } from '../rig'
import type { Actor } from '../core/model'
import { Art } from './Atoms'

interface PreviewProps {
  id: CharacterId
  pose: RigPose
  mode?: DetailMode
  pad?: number
  className?: string
}

export const PuppetArt = memo(function PuppetArt({
  id,
  pose,
  mode = 'pose',
  pad = 0.06,
  className = '',
}: PreviewProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current!
    let width = 0,
      height = 0
    const render = () => {
      const ratio = Math.max(1.75, Math.min(2.5, devicePixelRatio || 1))
      const w = Math.round(canvas.clientWidth * ratio)
      const h = Math.round(canvas.clientHeight * ratio)
      if (!w || !h || (w === width && h === height)) return
      canvas.width = width = w
      canvas.height = height = h
      paintPreview(canvas.getContext('2d')!, id, pose, mode, pad)
    }
    const observer = new ResizeObserver(render)
    observer.observe(canvas)
    render()
    return () => observer.disconnect()
  }, [id, pose, mode, pad])
  return <canvas aria-hidden ref={ref} className={'part-art puppet-art ' + className} />
})

export function ActorArt({
  actor,
  whole = false,
  pad = 0.055,
}: {
  actor: Actor
  whole?: boolean
  pad?: number
}) {
  if (actor.rig)
    return <PuppetArt id={actor.character} pose={actor.rig} mode={whole ? 'cycle' : 'pose'} pad={pad} />
  return <Art art={actorComponent(actor)} changes={actor.changes} whole={whole} pad={pad} />
}
