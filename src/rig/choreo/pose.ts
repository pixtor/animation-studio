import * as rig from '../index'
import type {CharacterId,RigPose} from '../types'
import {clamp,formats} from '../../core/model'
import type {Actor,Background,Format} from '../../core/model'
import {markers,snap,cameraBox} from '../places'
import {poseBody} from './body.mjs'
import {poseHands} from './hands.mjs'
import type {Ease,PoseKey,CameraKey} from './script.mjs'

const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export function tween(v:number,ease:Ease='smooth'){
 const t=clamp(v,0,1)
 return ease==='linear'?t:ease==='in'?t*t:ease==='out'?t*(2-t):ease==='hold'?Number(t>=1):ease==='cut'?Number(t>0):t*t*(3-2*t)
}

export function poseAtKey(id:CharacterId,start:RigPose,key:PoseKey,notes:string[]=[]){
 let p=key.reset?rig.neutral(id,key.view??start.view):key.view!=null&&key.view!==start.view?rig.changeView(id,start,key.view):start
 if((id==='emil'||id==='timur')&&(key.outfit??start.outfit))p={...p,outfit:key.outfit??start.outfit}
 if(key.hands)p=poseHands(rig,id,p,key.hands,notes)
 if(key.body)p=poseBody(rig,id,p,key.body,notes)
 if(key.face){
   const {turn,emo,look,brow,mouth,...values}=key.face
   for(const [name,value]of Object.entries({turn,emo,look,brow,mouth,...values})){
    if(value!==undefined)p=rig.setFace(p,name,value)
   }
 }
 return p
}

export function between(a:Actor,b:Actor,t:number){
 if(t<=0)return a
 if(t>=1)return b
 const p=a.rig===b.rig?a.rig!:rig.mixPose(a.character,a.rig!,b.rig!,t)
 const chosen=t<.5?a:b
 if(chosen.rig?.outfit&&p.outfit!==chosen.rig.outfit)p.outfit=chosen.rig.outfit
 return {...chosen,x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),scale:mix(a.scale,b.scale,t),angle:mix(a.angle,b.angle,t),
   opacity:mix(a.opacity,b.opacity,t),rig:p,motion:undefined,dock:a.dock?.id===b.dock?.id?chosen.dock:undefined}
}

/** Choose authored controls at the closest displayed frame. Reserve a
 * different frame for adjacent finger shapes when the frame rate allows it.
 * The original fractional times stay in the document for retiming. */
export function frameKeys<T extends {at:number}>(keys:T[]|undefined,count:number,notes:string[]=[]){
 if(!keys?.length)return keys
 const last=count-1
 if(keys.length>count){
  const msg='Действие короче числа ключей. Увеличьте длительность или частоту кадров, чтобы показать все позы.'
  if(!notes.includes(msg))notes.push(msg)
  return keys
 }
 if(count<2)return keys
 let before=-1
 return keys.map((k,i)=>{
  const slot=clamp(Math.round(k.at*last),before+1,count-(keys.length-i))
  before=slot
  return {...k,at:slot/last}
 })
}

type Mark={actor:Actor;at:number;ease?:Ease}
export function compileKeys(first:Actor,keys:PoseKey[],bg:Background,format:Format,notes:string[]){
 const id=first.character,[width,height]=formats[format]
 const seq:Mark[]=[{actor:first,at:0}]
 let a=first
 for(const key of keys){
  const pt=key.contact
  if(pt==='free'||key.reset)a={...a,dock:undefined}
  else if(pt){
   const m=markers(bg).find(s=>s.id===pt)
   if(m)a=snap(a,m,bg,format)
   else notes.push('На фоне нет точки «'+pt+'». Сохранено предыдущее положение.')
  }
  const p=poseAtKey(id,a.rig!,key,notes)
  a={...a,rig:p,motion:undefined}
  const move=key.place
  if(move){
   if(move.x!==undefined||move.foot!==undefined||move.height!==undefined||move.angle!==undefined)a.dock=undefined
   if(move.x!==undefined)a.x=width*move.x/100
   if(move.height!==undefined)a.scale=height*move.height/93500
   if(move.foot!==undefined)a.y=height*move.foot/100-a.scale*(466+p.u.dy)
   if(move.angle!==undefined)a.angle=move.angle
   if(move.opacity!==undefined)a.opacity=move.opacity
  }
  if(key.at===0)seq.shift()
  seq.push({actor:a,at:key.at,ease:key.ease})
 }
 return (t:number)=>{
  let i=seq.findIndex(s=>s.at>=t)
  if(i<0)return a
  if(!i||seq[i].at===t)return seq[i].actor
  const p=seq[i-1],q=seq[i]
  return between(p.actor,q.actor,tween((t-p.at)/(q.at-p.at),q.ease))
 }
}

export function lens(keys:CameraKey[]|undefined,from:CameraKey){
 const list=[{...from,at:0}]
 for(const p of keys||[]){
  const q=list.at(-1)!
  if(p.at===0)list.shift()
  list.push({...p,x:p.x??q.x,y:p.y??q.y})
 }
 return (t:number):CameraKey=>{
  const i=list.findIndex(k=>k.at>=t)
  if(i<0)return list.at(-1)!
  if(!i)return list[0]
  const a=list[i-1],b=list[i],d=tween((t-a.at)/(b.at-a.at),b.ease)
  return {at:t,x:mix(a.x??50,b.x??50,d),y:mix(a.y??50,b.y??50,d),zoom:mix(a.zoom,b.zoom,d)}
 }
}

// Actor coordinates stay in world space while keys are compiled. A lens change
// transforms the background and every actor once, leaving screen captions alone.
export function film(bg:Background,format:Format,actors:Actor[],key:CameraKey){
 if(key.zoom===1)return {bg:{...bg},actors}
 const [w,h]=formats[format],base=cameraBox(bg,format)
 const out={...bg,zoom:clamp(bg.zoom*key.zoom,.1,20)}
 const ratio=out.zoom/bg.zoom
 const axis=(at:number,offset:number,span:number,dim:number)=>{
  const denom=dim-span*ratio
  return Math.abs(denom)<.01?.5:clamp((dim*.5+ratio*(offset-dim*at/100))/denom,0,1)
 }
 out.x=axis(bg.flip?100-(key.x??50):key.x??50,base.x,base.w,w)
 out.y=axis(key.y??50,base.y,base.h,h)
 const next=cameraBox(out,format)
 const [x,y]=base.canvas(0,0),[a,b]=next.canvas(0,0)
 return {bg:out,actors:actors.map(n=>({...n,x:a+(n.x-x)*ratio,y:b+(n.y-y)*ratio,scale:clamp(n.scale*ratio,.01,16)}))}
}
