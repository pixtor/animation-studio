import type {z} from 'zod'
import type base from './baseMotions.json'
import type face from './faceMotions.json'
import type hand from './handMotions.json'
import type arm from './armMotions.json'
import type leg from './legMotions.json'
import type torso from './torsoMotions.json'
import type props from './propMotions.json'
import type dialogue from './dialogueMotions.json'
export type MotionId=keyof typeof base|keyof typeof face|keyof typeof hand|keyof typeof arm|keyof typeof leg|keyof typeof torso|keyof typeof props|keyof typeof dialogue
export type MotionChannel='legs'|'torso'|'arm'|'hand'|'head'|'eyes'|'brows'|'mouth'
export type MotionGroup=MotionChannel|'props'|'dialogue'
export type MotionSide='left'|'right'
export type MotionTrack={motion:MotionId;side?:MotionSide;start?:number;end?:number;repeat?:number;strength?:number;hold?:boolean;muted?:boolean}
export type MotionInfo={id:MotionId;channel:MotionChannel;group:MotionGroup;prop?:number;name:string;hint:string;keywords:string;lane?:string;digits:boolean;sided:boolean;directed:boolean;cyclic:boolean}
export const channelNames:Record<MotionChannel,string>
export const groupNames:Record<MotionGroup,string>
export const motions:MotionInfo[]
export const motionIds:MotionId[]
export const motionInfo:Record<MotionId,MotionInfo>
export const trackLimit:number
export const track:z.ZodType<MotionTrack>
export const tracks:z.ZodType<MotionTrack[]>
export function activeTracks(role:{tracks?:MotionTrack[]}):MotionTrack[]
export function lane(t:MotionTrack):string
export function lanes(t:MotionTrack):string[]
export function sharesLane(a:MotionTrack,b:MotionTrack):boolean
export function laneName(t:MotionTrack):string
export function trackIssue(list?:MotionTrack[]):string
