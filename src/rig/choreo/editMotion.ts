import type {Actor,Frame} from '../../core/model'
import {clamp,uid} from '../../core/model'
import type {CharacterId,RigPose} from '../types'
import {retarget} from '../index'
import {compileMotion} from './playMotion'
import type {MotionTrack} from './motions.mjs'
import {tracks as motionSchema,trackIssue} from './motions.mjs'

// A drawing still contains an ordinary, fully editable rig. This compact
// recipe lets us re-sample the original drawing when a clip changes.
export type MotionSource={
 id:string; actor:CharacterId; at:number; tracks:MotionTrack[]
 base:RigPose; spoken?:boolean
}
type Span={start:number;end:number}
export type MotionSelection=Span&{
 actor:Actor; fps:number; duration:number; id:string; tracks:MotionTrack[]
 // true when committing all effects to the current drawings on purpose
 flatten?:boolean
}
export type MotionPreview={
 frames:Frame[]; base:Frame[]; changed:number; skipped:number; notes:string[]
 error?:string; existing:boolean; steps:number[]
}
export function findActor(frame:Frame,target:Actor):Actor|undefined{
 const exact=frame.layers.find(l=>l.id===target.id)
 if(exact)return exact.kind==='actor'&&exact.character===target.character?exact:undefined
 const same=frame.layers.filter((l):l is Actor=>l.kind==='actor'&&l.character===target.character)
 return same.length===1?same[0]:undefined
}
export function movementSpan(frames:Frame[],index:number,target:Actor):Span{
 let start=index,end=index
 const id=target.movement?.id
 if(id){
   const part=(f:Frame)=>findActor(f,target)?.movement?.id===id
   while(start>0&&part(frames[start-1]))start--
   while(end+1<frames.length&&part(frames[end+1]))end++
 }
 return {start,end}
}
const object=(o:unknown):o is Record<string,unknown>=>!!o&&typeof o==='object'&&!Array.isArray(o)
// The same joint can differ in the last decimal places across JS engines.
// Treating that as a manual edit would bake the sampled angle into its
// own base pose, applying the track twice after a save or a cast change.
function same(a:unknown,b:unknown):boolean{
 if(a===b)return true
 if(typeof a==='number'&&typeof b==='number')return Math.abs(a-b)<1e-8
 if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>same(v,b[i]))
 if(!object(a)||!object(b))return false
 for(const key of Object.keys(a))if(!same(a[key],b[key]))return false
 for(const key of Object.keys(b))if(!Object.hasOwn(a,key)&&b[key]!==undefined)return false
 return true
}
// Restore only values that the last bake wrote and the artist left alone.
// For example, a brow edit made in frame 8 survives muting an arm on 1..16.
// Remaining changes are an adjustment of the underlying drawing.
function rebase(original:unknown,drawn:unknown,edited:unknown):unknown{
 if(same(drawn,edited))return original
 if(same(original,drawn))return edited
 if(!object(edited)||!object(drawn))return edited
 const fields=object(original)?original:{}
 const next:Record<string,unknown>={}
 for(const key of new Set([...Object.keys(fields),...Object.keys(drawn),...Object.keys(edited)])){
  if(Object.hasOwn(Object.prototype,key)||key==='prototype')continue
  const value=rebase(fields[key],drawn[key],edited[key])
  if(value!==undefined)next[key]=value
 }
 return next
}
type Program=ReturnType<typeof compileMotion>
function unapply(stamp:MotionSource,actor:CharacterId,pose:RigPose,compiled:Map<string,Program>){
 if(stamp.actor!==actor)return retarget(stamp.actor,actor,stamp.base)
 if(stamp.base.view!==pose.view)return pose
 const key=JSON.stringify([stamp.tracks,stamp.spoken])
 if(!compiled.has(key))compiled.set(key,compileMotion(actor,stamp.tracks,[],stamp.spoken))
 const previous=compiled.get(key)?.sample(stamp.base,stamp.at)??stamp.base
 if(same(previous,pose))return stamp.base
 let root=rebase(stamp.base,previous,pose) as RigPose
 // If a track created the hand, keep the full edited hand rather than a
 // partial object with curls but no wrist or finger articulation.
 for(const arm of ['ra','la'] as const){
  const changed=root.u.fingers?.[arm]
  if(changed&&(!changed.p||!changed.b||!changed.j||!changed.a)){
   root={...root,u:{...root.u,fingers:{...root.u.fingers,[arm]:pose.u.fingers?.[arm]}}}
  }
 }
 return root
}

// Retarget the underlying drawing before evaluating the same clips using
// the recipient's proportions. In particular a palm-to-temple offset from
// Emil does not put Ivan's fingers on the correct side of his forehead.
export function reprojectMovement(stamp:MotionSource,pose:RigPose,to:CharacterId,transform:(base:RigPose)=>RigPose){
 const base=transform(unapply(stamp,stamp.actor,pose,new Map()))
 const clip=compileMotion(to,stamp.tracks,[],stamp.spoken)
 const rig=clip?.sample(base,stamp.at)??base
 return {rig,movement:{...stamp,actor:to,base}}
}
const replace=(f:Frame,a:Actor,next:Actor)=>({...f,layers:f.layers.map(l=>l===a?next:l)})
function extend(frame:Frame,fps:number,seconds:number){
 const ticks=clamp(Math.round(seconds*fps),3,Math.max(3,12*fps))
 const n=Math.min(ticks,Math.max(3,Math.round(seconds*24)))
 return Array.from({length:n},(_,i)=>({...frame,id:i?uid():frame.id,
  ticks:Math.round((i+1)*ticks/n)-Math.round(i*ticks/n)}))
}
export function previewMotion(frames:Frame[],opt:MotionSelection):MotionPreview{
 const {actor:target,start,end,tracks,id,flatten=false}=opt
 const notes:string[]=[]
 const blank:MotionPreview={frames:[],base:[],steps:[],changed:0,skipped:0,notes,existing:false}
 const error=(message:string)=>({...blank,error:message})
 if(!target.rig||target.hidden||target.locked)return error('Выберите видимого героя с доступным скелетом.')
 if(start<0||end<start||end>=frames.length)return error('Проверьте начало и конец диапазона.')
 if(!motionSchema.safeParse(tracks).success)return error(trackIssue(tracks)||'Проверьте время и число движений.')
 const old=target.movement
 const existing=!!old&&(!frames[start-1]||findActor(frames[start-1],target)?.movement?.id!==old.id)&&
  (!frames[end+1]||findActor(frames[end+1],target)?.movement?.id!==old.id)&&
  Array.from({length:end-start+1},(_,i)=>findActor(frames[start+i],target)).every(a=>a?.movement?.id===old.id)
 const expanded=start===end&&!existing&&!flatten
 const source=expanded?extend(frames[start],opt.fps,opt.duration):frames.slice(start,end+1)
 const out:MotionPreview={...blank,existing}
 const total=source.reduce((n,f)=>n+f.ticks,0)-source.at(-1)!.ticks
 const all=compileMotion(target.character,tracks,notes)
 let speaking:ReturnType<typeof compileMotion>
 const compiled=new Map<string,ReturnType<typeof compileMotion>>()
 all?.timing(source.length)
 if(source.length<3&&!existing&&!flatten)return error('Выберите один рисунок для нового движения или хотя бы три для диапазона.')
 const time=existing?source.map(f=>findActor(f,target)!.movement!.at):[]
 const keepTiming=time.length>0&&time[0]===0&&time.at(-1)===1&&time.every((v,i)=>!i||v>time[i-1])
 let elapsed=0,rebuilt=false,stacked=false,custom=false
 for(const [index,f] of source.entries()){
  const a=findActor(f,target)
  const at=keepTiming?time[index]:total?elapsed/total:1
  elapsed+=f.ticks;out.steps.push(at)
  if(!a?.rig||a.hidden||a.locked){
    out.frames.push(f);out.base.push(f);out.skipped++;continue
  }
  const stamp=existing?a.movement:undefined
  if(a.movement&&!stamp)stacked=true
  const root=stamp&&!flatten?unapply(stamp,a.character,a.rig,compiled):a.rig
  if(stamp&&!flatten&&root!==stamp.base){
   if(stamp.actor!==a.character||stamp.base.view!==a.rig.view)rebuilt=true
   else custom=true
  }
  const baseActor={...a,rig:root,movement:undefined}
  const baseFrame=replace(f,a,baseActor)
  out.base.push(baseFrame)
  const retain=tracks.length&&!flatten
  const spoken=stamp?.spoken
  if(spoken&&!speaking)speaking=compileMotion(target.character,tracks,notes,true)
  const pose=retain?((spoken?speaking:all)?.sample(root,at)??root):root
  const movement=retain?{id,actor:a.character,base:root,tracks,at,spoken}:undefined
  out.frames.push(movement?replace(f,a,{...a,rig:pose,movement}):baseFrame)
  if(!same(pose,a.rig)||(flatten&&a.movement))out.changed++
 }
 if(custom)notes.push('Ручные правки сохранены в исходных позах. Движения накладываются поверх них.')
 if(stacked&&!flatten)notes.push('В диапазоне несколько отрезков. Новые дорожки лягут поверх готовых рисунков. Для правки отдельного отрезка выберите один его кадр.')
 if(rebuilt)notes.push('Движения адаптированы к новому герою или ракурсу.')
 if(out.skipped)notes.push('Пропущено кадров — '+out.skipped+'. В них герой скрыт, заблокирован или отсутствует.')
 if(out.skipped===source.length)return error('В выбранном диапазоне нет доступных кадров этого героя.')
 return out
}
