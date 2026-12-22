import type { z } from 'zod'
import type { CharacterId, RigApi, RigPoint, RigPose } from '../types'

type Landmark='ear'|'otherEar'|'temple'|'forehead'|'crown'|'cheek'|'nose'|'mouth'|'chin'|'neck'|'chest'|'heart'|'waist'|'belt'|'hip'|'otherHip'|'shoulder'|'otherShoulder'|'thigh'|'otherThigh'|'knee'|'otherKnee'|'ankle'|'otherAnkle'|'otherHand'|'otherElbow'|'floor'
type Shoe='native'|'run'|'court'|'il'|'iv'|'an'|'tm'|'tm-resort'|'vl'|'aa'|'ak'
type LimbCue={
 upper?:number
 lower?:number
 roll?:number
 to?:RigPoint|Landmark
 pin?:boolean
 bend?:1|-1
}
type LegCue=LimbCue&{
 shoe?:Shoe
 plant?:'sole'|'heel'|'toe'|'ankle'|'free'
 rock?:number
 flex?:number
 tip?:number
}
export type BodyCue={
 spine?:Partial<Record<'hip'|'waist'|'chest'|'neck'|'x'|'y',number>>
 ra?:LimbCue
 la?:LimbCue
 rl?:LegCue
 ll?:LegCue
}
export const bodySchema:z.ZodType<BodyCue>
export const bodyPrompt:string
export function facePoint(id:CharacterId,p:RigPose,head:RigPoint,side:number,
 tag:'ear'|'otherEar'|'temple'|'forehead'|'crown'|'cheek'|'nose'|'mouth'|'chin'):RigPoint
export function poseBody(
 api:Pick<RigApi,'resolve'|'setPin'|'gripPin'|'setFoot'>,
 id:CharacterId,
 pose:RigPose,
 body?:BodyCue,
 notes?:string[]
):RigPose
