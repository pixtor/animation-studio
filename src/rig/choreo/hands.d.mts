import type { z } from 'zod'
import type { RigApi, RigPoint, RigPose } from '../types'

type Gesture =
  | 'Ладонь'
  | 'Свободная кисть'
  | 'Полукулак'
  | 'Кулак'
  | 'Лайк'
  | 'Гриф'
  | 'Хват'
  | 'За ручку'
  | 'Телефон'
  | 'На поясе'
  | 'Щепоть'
  | 'Окей'
  | 'Предлагает'
  | 'Манит'
  | 'Позвони'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | 'free'
  | 'fist'
  | 'open'
  | 'one'
  | 'offer'
  | 'phone'
  | 'text'
  | 'grip'
  | 'watch'
  | 'spread'
  | 'run'
  | 'listen'
  | 'quiet'
  | 'cross'
  | 'wheel'
  | 'cup'
  | 'type'
  | 'strap'
  | 'coffee'
  | 'bottle'
  | 'pad'
  | 'receipt'
  | 'wallet'
  | 'key'
  | 'tool'
  | 'cloth'

type FingerCue =
  | number
  | {
      bend?: number
      splay?: number
      base?: number
      mid?: number
      tip?: number
    }
type HandCue = {
  gesture?: Gesture
  view?: number
  prop?: number
  auto?: boolean
  flat?: boolean
  spread?: number
  fingers?: Partial<Record<'index' | 'middle' | 'ring' | 'pinky' | 'thumb', FingerCue>>
  pin?: boolean | RigPoint
}
export type HandsCue = {
  right?: HandCue
  left?: HandCue
  pair?: { type?: 'rail' | 'bar'; level?: number; gap?: number; show?: boolean } | null
}

export const handsSchema: z.ZodType<HandsCue>
export const handsPrompt: string
export function poseHands(api: RigApi, id: string, pose: RigPose, hands?: HandsCue, notes?: string[]): RigPose
