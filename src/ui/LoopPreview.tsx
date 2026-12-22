import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Pause, Play, StepBack, StepForward } from 'lucide-react'
import type { Format, Frame, Media, Project } from '../core/model'
import { startSound } from '../core/audio'
import { timecode } from '../core/model'
import { Preview } from './Preview'
import type { PreviewOverlay } from './Preview'
import { Icon, Range } from './Atoms'

/** Play the exact generated drawings, including durations, without editing the project. */
export function LoopPreview({
  frames,
  format,
  media,
  fps,
  label = 'Предпросмотр',
  repeatDelay = 0,
  jump,
  overlay,
  extra,
  display,
  firstNumber = 1,
  keepFrame = false,
  onFrame,
  soundtrack,
}: {
  frames: Frame[]
  soundtrack?: Project
  display?: Frame[]
  firstNumber?: number
  keepFrame?: boolean
  onFrame?: (index: number) => void
  format: Format
  media: Record<string, Media>
  fps: number
  label?: string
  repeatDelay?: number
  jump?: { index: number }
  overlay?: PreviewOverlay
  extra?: React.ReactNode
}) {
  const [step, seek] = useState(jump?.index ?? 0),
    [running, run] = useState(!jump)
  const last = frames.length - 1
  const index = Math.min(step, last)
  useLayoutEffect(() => {
    if (index >= 0) onFrame?.(index)
  }, [index, onFrame])
  const ticks = useMemo(() => {
    const t = [0]
    for (const frame of frames) t.push(t.at(-1)! + frame.ticks)
    return t
  }, [frames])
  const length = ticks.at(-1)!
  useLayoutEffect(() => {
    if (jump) {
      run(false)
      seek(Math.max(0, Math.min(jump.index, frames.length - 1)))
    } else if (keepFrame) seek((i) => Math.max(0, Math.min(i, frames.length - 1)))
    else seek(0)
  }, [frames, jump, keepFrame])
  useEffect(() => {
    if (!running || last < 1) return
    let id = 0
    let start = performance.now()
    const offset = ticks[Math.min(step, last)] || 0
    const duration = length + repeatDelay * fps
    let i = Math.min(step, last),
      cycle = 0
    let stop: (() => void) | undefined
    const tick = (now: number) => {
      const elapsed = offset + ((now - start) * fps) / 1000
      const at = elapsed % duration
      if (soundtrack && Math.floor(elapsed / duration) !== cycle) {
        cycle = Math.floor(elapsed / duration)
        stop?.()
        stop = startSound(soundtrack, at / fps)
      }
      if (at < ticks[i]) i = 0
      while (i < last && ticks[i + 1] <= at) i++
      seek(i)
      id = requestAnimationFrame(tick)
    }
    const begin = () => {
      start = performance.now()
      id = requestAnimationFrame(tick)
    }
    if (soundtrack) stop = startSound(soundtrack, offset / fps, begin)
    else begin()
    return () => {
      cancelAnimationFrame(id)
      stop?.()
    }
  }, [ticks, running, fps, length, last, repeatDelay, soundtrack])
  function move(to: number) {
    run(false)
    seek((to + frames.length) % frames.length)
  }
  if (!frames.length) return null
  return (
    <div className="loop-preview">
      <div className="loop-stage">
        <Preview
          overlay={overlay}
          frame={display?.[index] ?? frames[index]}
          format={format}
          media={media}
          label={label}
          pixels={format === '9:16' ? 408 : 820}
        />
      </div>
      <div className="loop-seek">
        <Icon
          icon={StepBack}
          size={15}
          label="Предыдущий рисунок"
          onClick={() => move(index - 1)}
          disabled={!last}
        />
        <Icon
          icon={running && last ? Pause : Play}
          size={15}
          active={running && !!last}
          label={running ? 'Приостановить пример' : 'Проиграть пример'}
          onClick={() => run(!running)}
          disabled={!last}
        />
        <Icon
          icon={StepForward}
          size={15}
          label="Следующий рисунок"
          onClick={() => move(index + 1)}
          disabled={!last}
        />
        <Range
          min={firstNumber}
          max={firstNumber + Math.max(1, last)}
          value={index + firstNumber}
          label="Кадр предпросмотра"
          onChange={(v) => move(v - firstNumber)}
          disabled={!last}
        />
        <small>
          {index + firstNumber} / {last + firstNumber}
        </small>
      </div>
      <div className="loop-info">
        <span>{timecode(length / fps)}</span>
        <span>{fps} к/с</span>
        {extra}
      </div>
    </div>
  )
}
