import type {z} from 'zod'
import type {RigFace} from '../types'
import type {BodyCue} from './body.mjs'
import type {HandsCue} from './hands.mjs'
import type {Beat, Performance, StoryPlan} from '../storyboard'

export type Ease='smooth'|'linear'|'in'|'out'|'hold'|'cut'
export type Placement={x?:number;foot?:number;height?:number;angle?:number;opacity?:number;depth?:number}
export type PoseKey={at:number;ease?:Ease;reset?:boolean;view?:number;outfit?:'classic'|'resort';place?:Placement;contact?:string;body?:BodyCue;hands?:HandsCue;face?:Partial<Omit<RigFace,'voice'|'guide'|'lookFix'>>}
export type CameraKey={at:number;zoom:number;x?:number;y?:number;ease?:Ease}
export const poseKey:z.ZodType<PoseKey>
export const poses:z.ZodType<PoseKey[]>
export const camera:z.ZodType<CameraKey[]>
export const move:z.ZodType<Performance>
export const beat:z.ZodType<Beat>
export const shotPlan:z.ZodType<Pick<StoryPlan,'title'|'location'|'beats'>>
export const timing:{maxSteps:number;maxSeconds:number;maxKeys:number}
export function checkScene(p:{beats:Beat[]},cast:string[]):string

export type StorySource={version:1;plan:StoryPlan;summer:('emil'|'timur')[];subtitles:boolean}
export const storySource:z.ZodType<StorySource>
