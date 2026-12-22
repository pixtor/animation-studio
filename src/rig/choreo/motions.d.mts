import type {z} from 'zod'
export type MotionId='march'|'jog'|'squat'|'breathe'|'lean'|'sway'|'raise'|'reach'|'wave'|'present'|'chest'|'salute'|'guard'|'fist'|'palm'|'thumbsUp'|'point'|'peace'|'horns'|'ok'|'fingerPlay'|'nod'|'shake'|'tilt'|'turn'|'blink'|'glance'|'browLift'|'smile'|'gasp'
export type MotionChannel='legs'|'torso'|'arm'|'hand'|'head'|'eyes'|'brows'|'mouth'
export type MotionSide='left'|'right'
export type MotionTrack={motion:MotionId;side?:MotionSide;start?:number;end?:number;repeat?:number;strength?:number;hold?:boolean;muted?:boolean}
export type MotionInfo={id:MotionId;channel:MotionChannel;name:string;hint:string;digits:boolean;sided:boolean;directed:boolean;cyclic:boolean}
export const channelNames:Record<MotionChannel,string>
export const motions:MotionInfo[]
export const motionIds:MotionId[]
export const motionInfo:Record<MotionId,MotionInfo>
export const trackLimit:number
export const track:z.ZodType<MotionTrack>
export const tracks:z.ZodType<MotionTrack[]>
export function activeTracks(role:{tracks?:MotionTrack[]}):MotionTrack[]
export function lane(t:MotionTrack):string
export function laneName(t:MotionTrack):string
export function trackIssue(list?:MotionTrack[]):string
