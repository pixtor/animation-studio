import {poseBody} from './body.mjs'
import type {CharacterId,RigPose,HandConfig,RigBone} from '../types'
import * as rig from '../index'
import {activeTracks,motionInfo,lane,trackIssue} from './motions.mjs'
import type {MotionTrack,MotionChannel,MotionId} from './motions.mjs'
import {clamp} from '../../core/model'

const smooth=(t:number)=>{const u=clamp(t,0,1);return u*u*(3-2*u)}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const unit=(t:number)=>clamp(t,0,1)
const wrap=(deg:number)=>((deg+180)%360+360)%360-180
const lerpAngle=(a:number,b:number,t:number)=>wrap(a+wrap(b-a)*t)
const order:MotionChannel[]=['legs','torso','arm','hand','head','eyes','brows','mouth']
const warn=(notes:string[],msg:string)=>{if(!notes.includes(msg))notes.push(msg)}
type Clip={source:MotionTrack;start:number;end:number;group:string;channel:MotionChannel;finish:number}
type Cue={clip:MotionTrack;id:MotionId;t:number;weight:number;power:number;direction:1|-1;phase:number;notes:string[]}
function cue(c:Clip,at:number,notes:string[]): Cue|undefined{
 const clip=c.source, id=clip.motion, repeat=clip.repeat??1
 if(at<c.start || at>c.finish)return
 // Endpoints are the unmodified drawing unless this is a held shape.
 if(at===c.start||at===c.end&&(!clip.hold||motionInfo[id].cyclic))return
 const phase=unit((at-c.start)/(c.end-c.start))
 const pos=phase*repeat
 const t=phase===1?1:pos-Math.floor(pos)
 const stay=clip.hold&&!motionInfo[id].cyclic&&pos>=repeat-1
 const power=clip.strength??1
 const weight=power*smooth(t/.31)*(stay?1:smooth((1-t)/.26))
 return {clip,id,t,weight,power,direction:clip.side==='left'?-1:1,phase,notes}
}
export function compileMotion(actor:CharacterId,list?:MotionTrack[],notes:string[]=[],spoken=false){
 const tracks=activeTracks({tracks:list}).filter(t=>{
   if(!spoken||motionInfo[t.motion].channel!=='mouth')return true
   warn(notes,'Во время реплики рот следует тексту. Вынесите движение рта в паузу.')
   return false
 })
 if(!tracks.length)return
 const issue=trackIssue(tracks)
 if(issue)throw Error(issue)
 const clips:Clip[]=tracks.map(source=>{
   const start=source.start??0,end=source.end??1,group=lane(source)
   let finish=end
   if(source.hold&&!motionInfo[source.motion].cyclic){
     // Ease straight from a held shape into its successor rather than
     // snapping through the rest pose between two adjacent gestures.
     const next=tracks.filter(o=>lane(o)===group&&(o.start??0)>=end).sort((a,b)=>a.start!-b.start!)[0]
     finish=next?next.start!+((next.end??1)-next.start!)*.31/(next.repeat??1):1
   }
   return {source,group,start,end,finish,channel:motionInfo[source.motion].channel}
 }).sort((a,b)=>order.indexOf(a.channel)-order.indexOf(b.channel)||a.group.localeCompare(b.group)||a.start-b.start)
 const memo=new Map<string,RigPose[]>()
 return {
  timing(count:number){
    for(const c of clips)if((c.end-c.start)*(count-1)/(c.source.repeat??1)<2)
      warn(notes,'Для «'+motionInfo[c.source.motion].name+'» мало кадров. Увеличьте длительность или уменьшите число повторов.')
  },
  sample(pose:RigPose,at:number){
    let out=pose
    for(const c of clips){
      const params=cue(c,at,notes)
      if(!params)continue
      out=perform(actor,out,c.channel,params,memo)
    }
    return out
  },
 }
}

type Arm='ra'|'la'
type Memo=Map<string,RigPose[]>
function cached(m:Memo,key:string,load:()=>RigPose[]){
 if(!m.has(key))m.set(key,load())
 return m.get(key)!
}
const sin=(t:number)=>Math.sin(Math.PI*t)
const cycleWeight=(t:number)=>smooth(t/.14)*smooth((1-t)/.14)
function blendBone(base:RigBone,target:RigBone,f:number){
 // Pins own the support, the chain owns its local rotations. Never
 // interpolate a bent elbow through the other side of a 180° arc.
 return {...base,swing:lerpAngle(base.swing,target.swing,f),
  fold:mix(base.fold,target.fold,f),roll:lerpAngle(base.roll,target.roll,f),
  lenA:mix(base.lenA??1,target.lenA??1,unit(f)),
  lenB:mix(base.lenB??1,target.lenB??1,unit(f))}
}
function legs(actor:CharacterId,p:RigPose,q:Cue,memo:Memo){
 const {id,phase,power,weight,notes}=q
 if(p.u.pushup||p.u.pair){
   warn(notes,'Ноги удерживают опору упражнения. Вынесите движение ног в отдельный такт.')
   return p
 }
 if(id==='squat'){
  if(!weight)return p
  let next={...p,u:{...p.u}}
  for(const k of ['rl','ll'] as const){
   if(!p.u[k].pin)next=rig.setPin(actor,next,k,true)
   const v=p.view
   const pole=v===0||v===4?undefined:v<=3?-1:1
   if(pole)next.u[k]={...next.u[k],pole}
  }
  next.u.dy=clamp(p.u.dy+weight*72,-380,380)
  delete next.gait
  return next
 }
 const w=unit(power*cycleWeight(phase))
 if(!w)return p
 if(p.u.rl.pin||p.u.ll.pin){
  warn(notes,'Стопы закреплены. Снимите закрепление перед шагом или бегом.')
  return p
 }
 const kind=id==='jog'?'run':'walk'
 const seq=cached(memo,kind+p.view,()=>rig.cycle(actor,kind,p.view))
 const index=q.t*seq.length,i=Math.floor(index)%seq.length
 const a=seq[i], b=seq[(i+1)%seq.length]
 const step=index-Math.floor(index)
 const target=step<.5?a:b
 const u={...p.u}
 for(const k of ['rl','ll'] as const){
  const bone=blendBone(a.u[k],b.u[k],step)
  u[k]=blendBone(u[k],bone,w)
 }
 for(const axis of ['dy','dx'] as const){
  const origin=p.gait?0:p.u[axis]
  u[axis]=clamp(mix(p.u[axis],origin+mix(a.u[axis],b.u[axis],step),w),-380,380)
 }
 const opt={...p.opt}
 if(w>=.35){
  opt.shoes=target.opt.shoes
  opt.soles=target.opt.soles
  opt.forwardLeg=target.opt.forwardLeg
 }
 return {...p,u,opt,gait:w>=.35?target.gait:p.gait}
}
function torso(p:RigPose,q:Cue){
 if(p.u.pushup||p.u.pair||p.u.ra.pin||p.u.la.pin){
  warn(q.notes,'Сохраняю опору рук. Сначала освободите руки для движения корпуса.')
  return p
 }
 const u={...p.u}
 const n=q.direction
 if(q.id==='breathe'){
   const f=q.power*sin(q.t)**2
   u.waist=clamp(u.waist-1.6*f,-39,39)
   u.chest=clamp(u.chest+4*f,-24,24)
   u.neck=clamp(u.neck-2*f,-25,25)
 }else{
   const f=n*(q.id==='lean'?q.weight*10:q.power*sin(q.t*2)*cycleWeight(q.phase)*6)
   u.waist=clamp(u.waist+f,-39,39)
   u.chest=clamp(u.chest+f*.42,-24,24)
   u.neck=clamp(u.neck-f*.38,-25,25)
 }
 return {...p,u}
}
const direction=(v:number,k:Arm)=>v===0||v===4?(k==='ra'?-1:1)*(v===4?-1:1):v<4?-1:1
function arm(actor:CharacterId,p:RigPose,k:Arm,q:Cue,memo:Memo){
 const {id,weight,t,notes}=q
 if(!weight)return p
 const base=p.u[k]
 if(p.u.pushup||p.u.pair||base.pin){
  warn(notes,(k==='la'?'Левая':'Правая')+' рука закреплена. Освободите её для движения.')
  return p
 }
 const v=p.view, dir=direction(v,k)
 const facing=(a:number)=>dir>0?a:180-a
 const far=v>0&&v<4&&k==='ra'||v>4&&k==='la'
 const rear=v>=3&&v<=5
 const target=id==='chest'?'heart':id==='salute'?'temple':id==='guard'?'chin':undefined
 let goal:RigBone
 if(target){
  const [pose]=cached(memo,id+k+v,()=>[poseBody(rig,actor,rig.neutral(actor,v),{[k]:{to:target,pin:false}})])
  goal=pose.u[k]
 }else{
  const wag=id==='wave'?sin((t-.5)*6):0
  // In a front three-quarter view the near elbow starts across the chest.
  // Leave the face clear by extending the forearm, then lift the palm.
  const across=!far&&(v===1||v===7)
  const clearance=actor==='ivan'?11:0
  const [a,b,roll]=id==='present'?[across?43:58,-12,0]:id==='reach'?[9,-7,0]:
    id==='wave'?(across?[1+clearance,-29+clearance+6*wag,-32+12*wag]:[23,-76+12*wag,11*wag]):
    across?[16+clearance,-30+clearance,-16]:[31,-59,0]
  const lower=facing(b)
  goal=rig.projectBone(actor,p,k,facing(a),lower,lower-90+dir*roll).u[k]
 }
 const bone=blendBone(base,goal,Math.min(1.055,weight))
 const over=!far&&!rear
 const u={...p.u,[k]:bone}
 const opt={...p.opt}
 if(weight>.04){
  bone.layer=over?'over':'far'
  opt.layers={...(opt.layers||{}),[k]:over?'front':'back'}
  opt.front={...(opt.front||{}),[k]:over}
  opt.behind={...(opt.behind||{}),[k]:!over}
  opt.overFace={...(opt.overFace||{}),[k]:over&&(id==='guard'||id==='salute'||id==='wave'||id==='raise')}
 }
 return {...p,u,opt}
}

const gestures:Partial<Record<MotionId,string>>={
 fist:'Кулак',palm:'5',thumbsUp:'Лайк',point:'1',peace:'2',horns:'Кулак',ok:'Окей'
}
function shape(actor:CharacterId,p:RigPose,k:Arm,id:MotionId,memo:Memo){
 const v=p.view
 const view=id==='point'?3:id==='thumbsUp'?((k==='ra')===(direction(v,k)>0)?2:5):v===4?1:v===3||v===5?2:v===2||v===6?4:5
 const [next]=cached(memo,'sign'+id+k+view,()=>[rig.setHand(actor,rig.neutral(actor,v),k,{p:gestures[id],v:view,prop:0})])
 const hand=next.u.fingers![k]!
 return id==='horns'?{...hand,b:[0,100,100,0,90],a:[-6,0,0,7,0],s:60}:hand
}
function blendDigits(a:HandConfig,b:HandConfig,t:number){
 const blend=(v:number[],w:number[])=>v.map((x,i)=>Math.round(mix(x,w[i],t)))
 return {...a,p:t<.5?a.p:b.p,v:t<.28?a.v:b.v,b:blend(a.b,b.b),a:blend(a.a,b.a),
  j:a.j.map((row,i)=>blend(row,b.j[i])),s:Math.round(mix(a.s,b.s,t))}
}
function digits(actor:CharacterId,p:RigPose,k:Arm,q:Cue,memo:Memo){
 const {id,notes,t}=q
 let weight=unit(q.weight)
 if(id==='fingerPlay'){
  const stay=q.clip.hold&&q.phase>=1-1/(q.clip.repeat??1)
  weight=unit(q.power*smooth(t/.15)*(stay?1:smooth((1-t)/.15)))
 }
 if(!weight)return p
 const base=p.u.fingers?.[k]??rig.hand(actor,p,k)
 if(p.u.pair||p.u.pushup||base.prop||base.flat||base.pin||p.u[k].anchor===2&&p.u[k].pin){
  warn(notes,(k==='la'?'Левая':'Правая')+' кисть занята. Уберите предмет или опору перед сменой жеста.')
  return p
 }
 let sign:HandConfig
 if(id==='fingerPlay'){
  const pattern:MotionId[]=['peace','horns','thumbsUp','palm']
  const step=unit((t-.18)/.61)*3, i=Math.floor(step)
  const a=shape(actor,p,k,pattern[i],memo),b=shape(actor,p,k,pattern[Math.min(3,i+1)],memo)
  sign=blendDigits(a,b,smooth((step-i-.34)/.58))
 }else sign=shape(actor,p,k,id,memo)
 const hand=blendDigits(base,sign,weight)
 return {...p,u:{...p.u,fingers:{...p.u.fingers,[k]:hand}}}
}
function expression(p:RigPose,c:Cue){
 const {id,power,weight:w,t,direction:d}=c
 const q={...p.q}
 const pct=(n:number)=>clamp(n,-100,100)
 switch(id){
  case 'nod':
   q.pitch=pct(q.pitch+power*(57*sin(t)**2-14*sin(3*t)**2));break
  case 'turn':
  case 'shake':{
   const turn=id==='turn'?2*w:1.75*power*sin(t*2)
   q.turn=(q.turn-Math.round(d*turn)+12)%12
   break
  }
  case 'tilt':q.roll=clamp(q.roll+d*14*w,-35,35);break
  case 'blink':{
   const closed=unit(power*smooth((t-.21)/.25)*smooth((.79-t)/.27))
   q.blinkL=mix(q.blinkL,100,closed)
   q.blinkR=mix(q.blinkR,100,closed)
   break
  }
  case 'glance':q.gazeX=pct(mix(q.gazeX,d*87,w));break
  case 'browLift':q.browL=pct(q.browL+67*w);q.browR=pct(q.browR+58*w);break
  case 'smile':q.smile=pct(mix(q.smile,88,w));break
  case 'gasp':q.jaw=unit(mix(q.jaw,78,w)/100)*100;q.wide=pct(q.wide-34*w);break
  default:throw Error('Неизвестное движение '+id)
 }
 return {...p,q,u:q.roll!==p.q.roll?{...p.u,head:q.roll}:p.u}
}
function perform(actor:CharacterId,p:RigPose,channel:MotionChannel,c:Cue,memo:Memo){
 const k=c.clip.side==='left'?'la':'ra'
 switch(channel){
  case 'legs':return legs(actor,p,c,memo)
  case 'torso':return torso(p,c)
  case 'arm':return arm(actor,p,k,c,memo)
  case 'hand':return digits(actor,p,k,c,memo)
  default:return expression(p,c)
 }
}
