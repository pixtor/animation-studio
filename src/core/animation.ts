import { action, cycle, directions, mixPose, neutral, pair, setFace, turns } from '../rig'
import { actorName, carryWardrobe, changePhase, preserveFace, turnBody } from './puppets'
import { pushup } from '../rig/choreo/pushup'
import { sampleAction } from '../rig/choreo/actionView'
import { exercise } from '../rig/choreo/exercise'
import {catalog,findVariant,getSlots} from '../art/vector'
import type {Adjustment, Changes, Part} from '../art/vector'
import {clamp,copyFrame,round,uid} from './model'
import type {Actor,Body,Frame,Layer} from './model'

export const motionViews=['Анфас','¾ влево','Профиль влево','Сзади ¾ влево','Сзади','Сзади ¾ вправо','Профиль вправо','¾ вправо']
const actions={
 'Приветствие':{kind:'wave',length:20},
 'Указать рукой':{kind:'point',length:16},
 'Лайк':{kind:'like',length:14},
 'Прыжок':{kind:'jump',length:16},
 'Глоток воды':{kind:'drink',length:24},
 'Смотрит в телефон':{kind:'phone',length:24},
 'Подъём гантели':{kind:'curl',length:20},
} as const
export type Motion=keyof typeof actions|'Бег'|'Ходьба'|'Подтягивание'|'Подъём штанги'|'Отжимание'|'Бицепс'|'Бицепс в профиль'|'Тост'|'Моргание'|'Поворот головы'|'Кивок'
export const motions:Motion[]=['Бег','Ходьба','Отжимание','Подтягивание','Бицепс','Бицепс в профиль','Тост','Поворот головы','Моргание','Кивок']
export const jointMotions: Motion[]=['Бег','Ходьба','Прыжок','Приветствие','Глоток воды','Смотрит в телефон','Подъём гантели','Поворот головы','Моргание','Кивок','Лайк','Указать рукой','Отжимание','Подтягивание','Подъём штанги']
export const isExercise=(name:Motion)=>name==='Подтягивание'||name==='Подъём штанги'
export const viewAction=(name:Motion):name is keyof typeof actions=>Object.hasOwn(actions,name)
export const direction=(a:Actor)=>a.rig?directions[a.rig.view]:a.set==='walk'?catalog(a.set)[a.index]?.values.Ракурс:undefined
export const isStep=(name:string)=>name==='Бег'||name==='Ходьба'
export function lookup(set:Body,props:Record<string,string>){
 const c=findVariant(set,props)
 return c?catalog(set).indexOf(c):0
}
export function stepIndex(name:string,view:string,phase:number){
 return lookup('walk',{Движение:name,Ракурс:view,Фаза:String(phase+1).padStart(2,'0')})
}
export function transformBody(a:Actor,set:Body,index:number,reset=true){
 const before=catalog(a.set)[a.index]
 const after=catalog(set)[index]
 if(!after)return
 if(a.set!==set && before.h!==after.h)a.scale=round(clamp(a.scale*before.h/after.h,.04,6))
 if(a.rig){
  if(a.name===actorName(a.character))a.name='Эмиль'
  a.character='emil'
  delete a.rig
  delete a.motion
 }
 a.set=set;a.index=index
 if(reset){
  // Reset the limbs on changing action while retaining explicit facial choices.
  const prior=a.changes
  const kept:Changes={}
  for(const name of ['eyes','mouth','brows'] as Part[]) if(prior[name]) kept[name]=prior[name]
  const mood=prior.head?.values?.Эмоция
  if(mood)kept.head={values:{Эмоция:mood}}
  a.changes=kept;a.flip=false
 }
}
export function mirrorActor(a:Actor){
 if(a.rig){
  const view=(8-a.rig.view)%8
  if(a.rig.u.pair)return
  if(view===a.rig.view&&a.motion)changePhase(a,a.motion.kind,(a.motion.phase+4)%8)
  else turnBody(a,view)
  if(a.rig.q.turn!==0&&a.rig.q.turn!==6&&view===a.rig.view&&[0,4].includes(view))a.rig=setFace(a.rig,'turn',(12-a.rig.q.turn)%12)
  return
 }
 const current=catalog(a.set)[a.index]
 if(a.set==='poses'||a.set==='actions'){
   const v=current.values
   a.index=lookup(a.set,{...v,Разворот:v.Разворот==='Прямой'?'Зеркальный':'Прямой'})
 }else if(a.set==='walk'){
   const v=current.values
   const target=motionViews[(8-motionViews.indexOf(v.Ракурс))%8]
   const phase=Number(v.Фаза)-1
   a.index=stepIndex(v.Движение,target,target===v.Ракурс?(phase+4)%8:phase)
 }else return
 // The Figma counterpart already moves the watch and jacket insignia.
 const head=a.changes.head
 if(head?.values?.Поворот)head.values.Поворот=head.values.Поворот.replace(/влево|вправо/,s=>s==='влево'?'вправо':'влево')
}
export function setPart(a:Actor,part:Part,change:Adjustment){
 const old=a.changes[part]
 const merged={...old,...change}
 if(change.values)merged.values={...old?.values,...change.values}
 a.changes[part]=merged
}
export function motionSequence(actor:Actor,name:Motion,view=direction(actor)??'¾ влево'):Actor[]{
 if(actor.rig){
  const rig=actor.rig
  // Only facial clips keep props and phase metadata from the current exercise.
  const body:Actor={...actor,set:'poses',index:2,changes:{},motion:undefined}
  if(name==='Отжимание')return Array.from({length:16},(_,i)=>{
   const index=Math.min(i,16-i)
   const pose=pushup(actor.character,index/8)
   return {...body,set:'press',index,shadow:false,rig:carryWardrobe(actor.character,rig,pose)}
  })
  if(viewAction(name)){
   const id=actor.character,{kind,length}=actions[name]
   const angle=directions.indexOf(view),rest=neutral(id,angle<0?rig.view:angle)
   const seated=kind!=='jump'&&rig.label?.startsWith('Сидит')
   const start=seated?(rest.view===rig.view?rig:action(id,rest,'sit')):rest
   const base=carryWardrobe(id,rig,setFace(preserveFace(rig,start),'turn',rest.q.turn))
   return Array.from({length},(_,i)=>({
    ...body,rig:{...sampleAction(id,base,kind,i/length),label:seated?start.label:name}
   }))
  }
  if(name==='Бицепс'||name==='Бицепс в профиль'){
   const profile=name==='Бицепс в профиль'
   const phases=profile?[0,1,2,1]:Array.from({length:24},(_,i)=>Math.min(i,24-i))
   return phases.map(i=>({
    ...body,rig:carryWardrobe(actor.character,rig,exercise(actor.character,profile?'curlProfile':'curls',i)!)
   }))
  }
  if(isExercise(name)){
   const id=actor.character
   const kind=name==='Подтягивание'?'rail':'bar'
   const same=rig.u.pair?.kind===kind
   const base=same?rig:carryWardrobe(id,rig,preserveFace(rig,neutral(id,0)))
   const gap=same?rig.u.pair?.gap:0
   const show=same&&!!rig.u.pair?.show
   return Array.from({length:16},(_,i)=>{
    const level=round(50-50*Math.cos(Math.PI*i/8))
    return {...body,rig:pair(id,base,kind,level,show,gap)}
   })
  }
  if(isStep(name)){
   const kind=name==='Бег'?'run':'walk'
   const angle=directions.indexOf(view)
   return cycle(actor.character,kind,angle<0?rig.view:angle).map((next,phase)=>({
    ...body,rig:carryWardrobe(actor.character,rig,preserveFace(rig,next)),motion:{kind,phase},
   }))
  }
  if(name==='Моргание')return [0,.48,1,.48,0].map(t=>({
    ...actor,rig:{...rig,q:{...rig.q,blinkL:rig.q.blinkL+(100-rig.q.blinkL)*t,blinkR:rig.q.blinkR+(100-rig.q.blinkR)*t}},
  }))
  if(name==='Поворот головы')return frontTurns.map(v=>({...actor,rig:setFace(rig,'turn',turns.indexOf(v))}))
  if(name==='Кивок')return [0,-15,2,37,62,47,19,0].map(y=>({...actor,rig:setFace(rig,'pitch',clamp(rig.q.pitch+y,-100,100))}))
 }

 const variants=(set:Body,list:number[])=>list.map(i=>{
   const a={...actor,changes:{...actor.changes}}
   transformBody(a,set,i)
   return a
 })
 const downAndUp=(n:number)=>Array.from({length:2*(n-1)},(_,i)=>i<n?i:(n-1)*2-i)
 const changes=(parts:Changes[])=>parts.map(ch=>({...actor,changes:{...actor.changes,...ch}}))
 if(isStep(name))return variants('walk',Array.from({length:8},(_,i)=>stepIndex(name,view,i)))
 switch(name){
 case 'Подтягивание':return variants('sport',[0,1,2,1])
 case 'Отжимание':return variants('press',downAndUp(9))
 case 'Бицепс':return variants('curls',downAndUp(13))
 case 'Бицепс в профиль':return variants('curlProfile',[0,1,2,1])
 case 'Тост':return variants('toasts',downAndUp(13))
 case 'Моргание':return changes([{},...['Прикрыты','Закрыты','Прикрыты'].map(v=>({eyes:{values:{Взгляд:v}}})),{}])
 case 'Поворот головы':return changes(['Профиль влево','Почти профиль влево','¾ влево','Чуть влево','Анфас','Чуть вправо','¾ вправо','Почти профиль вправо','Профиль вправо'].map(v=>({head:{...actor.changes.head,values:{...actor.changes.head?.values,Поворот:v}}})))
 case 'Кивок':return changes([0,-3,1,7,10,7,4,0].map(angle=>({head:{...actor.changes.head,angle}})))
 default:return []
 }
}
export interface SequenceOptions {
 name:Motion;view:string;cycles:number;ticks:number;dx:number;dy:number;method:'after'|'replace'|'scene'
}
export function buildFrames(source:Frame,a:Actor,ops:SequenceOptions){
 const loop=motionSequence(a,ops.name,ops.view)
 const count=loop.length*ops.cycles
 return Array.from({length:count},(_,i)=>{
  const phase=loop[i%loop.length]
  const t=count===1?0:i/(count-1)
  const next={...phase,x:round(phase.x+ops.dx*t),y:round(phase.y+ops.dy*t)}
  if(ops.dx||ops.dy||isStep(ops.name)||isExercise(ops.name)||ops.name==='Отжимание'||
   (viewAction(ops.name)&&!next.rig?.label?.startsWith('Сидит')))delete next.dock
  const layerList=source.layers.some(l=>l.id===a.id)?source.layers.map(l=>l.id===a.id?next:l):[...source.layers,next]
  return {...copyFrame(source),ticks:ops.ticks,layers:layerList}
 })
}
export type Easing='linear'|'smooth'|'in'|'out'
export function ease(t:number,mode:Easing){
 switch(mode){
 case 'in':return t*t
 case 'out':return 1-(1-t)**2
 case 'smooth':return t*t*(3-2*t)
 default:return t
 }
}
export const frontTurns=['Профиль влево','Почти профиль влево','¾ влево','Чуть влево','Анфас','Чуть вправо','¾ вправо','Почти профиль вправо','Профиль вправо']
export function betweenLooks(from:string,to:string,t:number){
 const a=frontTurns.indexOf(from),b=frontTurns.indexOf(to)
 if(a>=0&&b>=0)return frontTurns[Math.round(a+(b-a)*t)]
 return ring(headRing,from,to,t)
}
export const headRing=['Анфас','Чуть вправо','¾ вправо','Почти профиль вправо','Профиль вправо','Сзади ¾ вправо','Сзади','Сзади ¾ влево','Профиль влево','Почти профиль влево','¾ влево','Чуть влево']
export interface TweenOptions {variants:boolean;fade:boolean;pairActor:boolean}
export const defaultTween:TweenOptions={variants:true,fade:true,pairActor:true}
export function tweenRange(index:number,anchor:number|null,count:number):[number,number]{
 if(anchor!=null&&anchor!==index)return [Math.min(anchor,index),Math.max(anchor,index)]
 return index===count-1?[Math.max(0,index-1),index]:[index,index+1]
}
function ring<T>(values:T[],a:T,b:T,t:number){
 const i=values.indexOf(a),j=values.indexOf(b),n=values.length
 if(i<0||j<0)return t<.5?a:b
 let delta=j-i
 if(Math.abs(delta)>n/2)delta-=Math.sign(delta)*n
 return values[(i+Math.round(delta*t)+n)%n]
}
function bodyBetween(a:Actor,b:Actor,t:number):[Body,number]{
 const old:[Body,number]=[a.set,a.index]
 const near:[Body,number]=t<.5?old:[b.set,b.index]
 if(a.set!==b.set)return near
 const set=a.set
 if(a.index===b.index)return old
 const index=Math.round(a.index+(b.index-a.index)*t)
 if(['curls','press','toasts','curlProfile'].includes(set))return [set,index]
 if(set==='rest'&&Math.floor(a.index/5)===Math.floor(b.index/5))return [set,index]
 if(set==='sport'&&Math.floor(a.index/3)===Math.floor(b.index/3))return [set,index]
 if(set==='walk'){
  const av=catalog(set)[a.index].values,bv=catalog(set)[b.index].values
  const view=ring(motionViews,av.Ракурс,bv.Ракурс,t)
  const phase=(Number(av.Фаза)-1+Math.round(((Number(bv.Фаза)-Number(av.Фаза)+8)%8)*t))%8
  return [set,stepIndex(t<.5?av.Движение:bv.Движение,view,phase)]
 }
 if(set==='poses'&&a.index<10&&b.index<10){
  const rotations=[0,3,5,7,8,6,4,2]
  const clean=(n:number)=>n===1||n===9?n-1:n
  return [set,ring(rotations,clean(a.index),clean(b.index),t)]
 }
 return near
}
function interpolateLayer(a:Layer,b:Layer,t:number,settings:TweenOptions):Layer{
 if(a.kind!==b.kind||a.locked)return a
 const mix=(x:number,y:number)=>round(x+(y-x)*t)
 const c={...(t<.5?a:b),id:a.id}
 for(const key of ['x','y','scale','opacity'] as const)c[key]=mix(a[key],b[key])
 const rotate=(x:number,y:number)=>round(x+(((y-x)%360+540)%360-180)*t)
 c.angle=rotate(a.angle,b.angle)
 if(c.kind==='text'&&a.kind==='text'&&b.kind==='text'){
  for(const key of ['size','width','tail'] as const)c[key]=mix(a[key],b[key])
 }
 if(c.kind==='shape'&&a.kind==='shape'&&b.kind==='shape'){
  for(const key of ['w','h','round','weight'] as const)c[key]=mix(a[key],b[key])
 }
 if(c.kind==='actor'&&b.kind==='actor'&&a.kind==='actor'){
  if(a.rig||b.rig){
   if(!settings.variants)return {...a,x:c.x,y:c.y,scale:c.scale,angle:c.angle,opacity:c.opacity}
   if(a.rig&&b.rig&&a.character===b.character){
    c.rig=mixPose(a.character,a.rig,b.rig,t)
    delete c.motion
   }
   return c
  }
  if(settings.variants)[c.set,c.index]=bodyBetween(a,b,t)
  else {c.set=a.set;c.index=a.index}
  c.changes={}
  const keys=new Set([...Object.keys(a.changes),...Object.keys(b.changes)] as Part[])
  for(const name of keys){
   const f=a.changes[name],g=b.changes[name]
   const p={...(t<.5||!settings.variants?f:g)}
   for(const k of ['angle','bend','dx','dy','scale'] as const){
    const from=f?.[k]??(k==='scale'?1:0),to=g?.[k]??(k==='scale'?1:0)
    if(from!==to)p[k]=k==='angle'?rotate(from,to):mix(from,to)
   }
   if(Object.keys(p).length)c.changes[name]=p
  }
  if(settings.variants){
   const from=getSlots(catalog(a.set)[a.index],a.changes).head?.values.Поворот
   const to=getSlots(catalog(b.set)[b.index],b.changes).head?.values.Поворот
   if(from&&to&&from!==to)setPart(c,'head',{values:{Поворот:betweenLooks(from,to,t)}})
  }
 }
 return c
}
export function matchesForTween(a:Frame,b:Frame,linkActor=true){
 const matches=new Map<string,Layer>()
 const actors=a.layers.filter(l=>l.kind==='actor'),targets=b.layers.filter(l=>l.kind==='actor')
 for(const l of a.layers){
  const other=b.layers.find(x=>x.id===l.id&&x.kind===l.kind)
  if(other)matches.set(l.id,other)
  else if(linkActor&&l.kind==='actor'&&actors.length===1&&targets.length===1&&l.character===targets[0].character)matches.set(l.id,targets[0])
 }
 return matches
}
export function interpolate(a:Frame,b:Frame,amount:number,mode:Easing,settings:TweenOptions=defaultTween){
 const pairs=matchesForTween(a,b,settings.pairActor)
 const used=new Set([...pairs.values()].map(l=>l.id))
 const incoming=b.layers.filter(x=>!used.has(x.id)&&!a.layers.some(l=>l.id===x.id))
 return Array.from({length:amount},(_,i):Frame=>{
  const t=ease((i+1)/(amount+1),mode)
  const bg={...(t<.5?a.bg:b.bg)}
  if(a.bg.source===b.bg.source)for(const k of ['x','y','zoom'] as const)bg[k]=round(a.bg[k]+(b.bg[k]-a.bg[k])*t)
  const layers=a.layers.map(l=>{
   const dst=pairs.get(l.id)
   if(dst)return interpolateLayer(l,dst,t,settings)
   return settings.fade&&!l.locked?{...l,opacity:round(l.opacity*(1-t))}:l
  })
  if(settings.fade){
   for(const l of incoming){
    const nth=b.layers.indexOf(l)
    layers.splice(nth,0,{...l,opacity:round(l.opacity*t)})
   }
  }
  return {id:uid(),ticks:1,bg,layers}
 })
}
