import {castActor,clamp,formats,frame,layerText,makeBackground,uid} from '../core/model'
import type {Actor,Background,Format,Scene,Frame} from '../core/model'
import {action,cycle,neutral,resolve,setFace,story,changeView} from './index'
import type {CharacterId,RigPose} from './index'
import {cameraBox,focusPoint,markers,snap} from './places'
import type {Spot} from './places'
import dict from './plan.json'
import {castMarks} from './choreo/blocking'
import {cueText} from './choreo/subtitles'
import {pushup} from './choreo/pushup'
import {holdAction,sampleAction} from './choreo/actionView'
import {compileMotion} from './choreo/playMotion'
import {meetingReach} from './choreo/dialogueMotion'
import {activeTracks} from './choreo/motions.mjs'
import type {MotionTrack} from './choreo/motions.mjs'

import type {PoseKey,CameraKey} from './choreo/script.mjs'
import {checkScene,timing,storySource} from './choreo/script.mjs'
import {compileKeys,film,between,lens,frameKeys} from './choreo/pose'

export type Performance={actor:CharacterId;action:keyof typeof dict.actions;view?:number;to?:number;text?:string;mood?:keyof typeof dict.moods;prop?:number;outfit?:'classic'|'resort';note?:string;keys?:PoseKey[];tracks?:MotionTrack[]}
export type Beat=Performance&{seconds:number;parallel?:Performance[];camera?:CameraKey[]}
export type Sample={beat:number;frame:number;t:number;actors:Actor[];world:Actor[];background:Background}
export type StoryPlan={title:string;cast:CharacterId[];location:keyof typeof dict.locations;provider:'local'|'deepseek';beats:Beat[]}
export type StageOptions={format:Format;fps:number;summer?:CharacterId[];subtitles?:boolean;start?:Frame;notes?:string[];inspect?:(sample:Sample)=>void}
const emotions={neutral:0,happy:5,effort:3,doubt:6,surprised:7,tired:4,sad:8,funny:11}
const ease=(t:number)=>t*t*(3-2*t)
const interpolate=(a:number,b:number,t:number)=>a+(b-a)*t
const mounted=(a:Actor)=>a.rig!
const facial=new Set<Beat['action']>(['speak','blink','turn','look','laugh','nod'])
const cache=new Map<string,number>()
function floor(id:CharacterId,p:RigPose){
 const tag=[id,p.view,p.outfit].join('/')
 if(!cache.has(tag)){
  const s=resolve(id,p)
  cache.set(tag,Math.max(s.feet.rl?.low??0,s.feet.ll?.low??0)||972)
 }
 return cache.get(tag)!
}
function nextSeat(points:Spot[],used:Set<string>,x:number){
 const avail=points.filter(p=>p.type==='seat'&&!used.has(p.id))
 const choice=avail.sort((p,q)=>Math.abs(p.x-x)-Math.abs(q.x-x))[0]
 if(choice)used.add(choice.id)
 return choice
}
export const atOnce=(b:Beat):Performance[]=>[b,...(b.parallel||[])]
// Arrange the opening two-shot once, before the first frame. The hands
// then meet in the same world coordinates without moving either shoe.
// Manual blocking, a continued scene and non-matching clips stay intact.
function opensWithGreeting(plan:StoryPlan){
 if(plan.cast.length!==2)return false
 const roles=atOnce(plan.beats[0])
 if(roles.length!==2)return false
 const [a,b]=plan.cast.map((id,i)=>{
   const role=roles.find(r=>r.actor===id)
   if(!role||role.view!==(i?2:6)||role.action!=='pose'||role.keys?.some(k=>k.place||k.view!=null||k.contact))return
   return activeTracks(role).find(t=>['highFive','handshake','fistBump'].includes(t.motion))
 })
 return a&&b&&a.motion===b.motion&&(a.start??0)===(b.start??0)&&(a.end??1)===(b.end??1)&&(a.repeat??1)===(b.repeat??1)
}
function stage(plan:StoryPlan,format:Format,start?:Frame){
 const [w,h]=formats[format]
 let bg:Background=start?{...start.bg}:makeBackground(plan.location)
 const points=markers(bg)
 const stand=points.find(p=>p.type==='stand')
 const seated=new Set(plan.beats.flatMap(atOnce).filter(b=>b.action==='sit').map(b=>b.actor))
 const seat=new Map<CharacterId,Spot>(),used=new Set<string>()
 const initial=castMarks(format,plan.cast.length,h*.86,.74*h)
 const cx=(i:number)=>initial[i].x/w
 let first:Spot|undefined
 plan.cast.forEach((id,i)=>{
  if(!seated.has(id))return
  const p=nextSeat(points,used,cx(i))
  if(p){
   if(!first)first=p
   seat.set(id,p)
  }
 })
 if(first&&!start){
  bg=focusPoint(bg,format,first)
  if(seat.size>1){
   const all=[...seat.values()],left=Math.min(...all.map(x=>x.x)),right=Math.max(...all.map(x=>x.x))
   const ratio=w*.72/Math.max(1,cameraBox(bg,format).w*(right-left))
   bg=focusPoint({...bg,zoom:bg.zoom*Math.min(1,ratio)},format,{...first,x:(left+right)/2})
  }
 }else if(stand&&!start){
  const box=cameraBox(bg,format)
  // Place the marked floor inside the lower safe area, even on a portrait background.
  if(box.h>h)bg.y=clamp((h*.865-stand.y*box.h)/(h-box.h),0,1)
 }
 const box=cameraBox(bg,format)
 const baseY=stand?clamp(box.canvas(stand.x,stand.y)[1],h*.68,h*.925):h*.86
 const C=plan.cast.length
 const size=Math.min(.74*h,w*(C===1?1.12:C===2?.85:.57),stand?Math.max(.49*h,stand.height*box.h):.70*h)
 const marks=castMarks(format,C,baseY,size)
 if(!start&&opensWithGreeting(plan)){
   for(const [i,mark] of marks.entries())mark.x=w/2+(i?1:-1)*meetingReach*mark.height/935
 }
 return {bg,size,seat,cx,baseY,marks}
}

function faceSeries(id:CharacterId,p:RigPose,beat:Performance){
 const list=story(id,p,beat.action==='speak'?'line':beat.action,beat.text)
 let total=0
 const times=list.map(key=>total+=key.len??1)
 return (t:number)=>list[times.findIndex(end=>end>total*t)]??list.at(-1)??p
}


// Preserve a walking cycle's legs and untouched hands while a custom cue drives
// one arm, the face, body lean, or the actor's position on the stage.
function overlay(base:Actor,target:Actor,keys:PoseKey[],t:number){
 const relevant=keys.slice(0,1+keys.filter(k=>k.at<t).length)
 const a=mounted(base),b=mounted(target),u={...a.u}
 const q={...a.q},opt={...a.opt}
 const edited:Actor={...base,rig:{...a,u,q,opt,outfit:b.outfit??a.outfit}}
 const limbs=['ra','la','rl','ll'] as const
 for(const k of relevant){
  if(k.face){
   if(k.face.emo!=null)Object.assign(q,b.q)
   for(const name of Object.keys(k.face))Object.assign(q,{[name]:b.q[name as keyof typeof b.q]})
   if(k.face.roll!=null)u.head=q.roll
  }
  if(k.body?.spine){
   for(const name of Object.keys(k.body.spine)){
    if(a.u.pair&&name!=='neck')continue
    const field=name==='x'?'dx':name==='y'?'dy':name
    Object.assign(u,{[field]:b.u[field as keyof typeof b.u]})
   }
  }
  for(const limb of limbs){
   const right=limb==='ra'||limb==='rl',hand=limb==='ra'||limb==='la'
   if(a.u.pair&&hand)continue
   const change=hand?k.hands?.[right?'right':'left']:undefined
   if(k.body?.[limb]||change?.prop||change?.pin)u[limb]=b.u[limb]
   if(hand&&(change||k.body?.[limb])){
     const fingers=b.u.fingers?.[limb]
     if(fingers)u.fingers={...u.fingers,[limb]:fingers}
     for(const name of ['front','behind','layers','overFace']){
      const flags=b.opt[name] as Record<string,unknown>|undefined
      if(flags?.[limb]!=null)opt[name]={...(opt[name] as object),[limb]:flags[limb]}
     }
   }
   if(!hand&&k.body?.[limb]&&b.u.feet?.[limb])u.feet={...u.feet,[limb]:b.u.feet[limb]}
  }
  if(!a.u.pair&&k.hands?.pair!==undefined){Object.assign(u,{pair:b.u.pair,ra:b.u.ra,la:b.u.la,fingers:b.u.fingers})}
  if(k.place){
    if(k.place.x!=null)edited.x=target.x
    if(k.place.foot!=null)edited.y=target.y
    if(k.place.height!=null)edited.scale=target.scale
    if(k.place.angle!=null)edited.angle=target.angle
    if(k.place.opacity!=null)edited.opacity=target.opacity
  }
 }
 return edited
}

type Stage=ReturnType<typeof stage>
type ActorMove={index:number;sample:(t:number)=>Actor;after:(last:Actor)=>Actor;keyCount:number;setTiming:(count:number)=>PoseKey[]|undefined}
const upperActions=new Set<Performance['action']>(['phone','drink','curl','hold','wave','point','like'])
const mouthFields=['jaw','smile','smirk','wide','mouth','voice','tongue','teeth'] as const
const overlaySpeech=(p:RigPose,spoken:RigPose)=>{
 const q={...p.q}
 for(const k of mouthFields)Object.assign(q,{[k]:spoken.q[k]})
 return {...p,q}
}

export function buildScene(plan:StoryPlan,{format,fps,summer=[],subtitles=true,start,notes=[],inspect}:StageOptions):Scene{
 const problem=checkScene(plan,plan.cast)
 if(problem)throw Error(problem)
 if(!plan.beats.length||plan.beats.length>timing.maxSteps||!plan.cast.length||new Set(plan.cast).size!==plan.cast.length)
   throw Error('Выберите героев и от 1 до 32 действий.')
 if(plan.beats.some(b=>!Number.isFinite(b.seconds)||b.seconds<.25||b.seconds>12||new Set(atOnce(b).map(m=>m.actor)).size!==atOnce(b).length))
   throw Error('Проверьте исполнителей и длительность действий.')
 const [width,height]=formats[format],{bg,cx,marks,seat}:Stage=stage(plan,format,start)
 const make=(id:CharacterId,view:number)=>{
  const p=neutral(id,view)
  if(summer.includes(id))p.outfit='resort'
  return p
 }
 const layout=(a:Actor,p:RigPose,x:number,foot=marks[plan.cast.indexOf(a.character)].foot)=>{
  const scale=marks[plan.cast.indexOf(a.character)].height/935
  return {...a,x,y:foot-scale*(floor(a.character,p)-506),scale,rig:p,motion:undefined,dock:undefined}
 }
 const C=plan.cast.length
 const all=plan.beats.flatMap(atOnce)
 const actors:Actor[]=plan.cast.map((id,i)=>{
  const given=start?.layers.find((l):l is Actor=>l.kind==='actor'&&l.character===id&&!!l.rig&&!l.hidden&&!l.locked)
  if(given)return given
  const init=all.find(b=>b.actor===id)
  const moves=init?.action==='walk'||init?.action==='run'
  const view=init?.view??(moves?(i===C-1&&C>1?2:6):cx(i)>.5?1:cx(i)<.5?7:0)
  const x=moves&&C<=3?(view===1||view===2||view===3?.79:.21):marks[i].x/width
  const p=make(id,view)
  if(init?.outfit&&(id==='emil'||id==='timur'))p.outfit=init.outfit
  return layout(castActor(format,id,p),p,width*x)
 })
 const scene:Scene={id:uid(),name:plan.title.trim()||'Новая сцена',frames:[]}
 const depth=marks.map(m=>m.depth)
 let total=0,previous=0,viewpoint:CameraKey={at:0,zoom:1,x:50,y:50}
 function role(beat:Performance,seconds:number):ActorMove{
  const id=beat.actor,i=plan.cast.indexOf(id),initial=actors[i],kind=beat.action,current=mounted(initial)
  const walk=kind==='walk'||kind==='run'
  const face=facial.has(kind),still=kind==='idle'||kind==='hold'||kind==='pose'
  const sitting=kind==='sit',standing=kind==='stand'
  const point=seat.get(id)
  const resting=current.label?.startsWith('Сидит')||!!initial.dock&&markers(bg).some(s=>s.id===initial.dock?.id&&s.type==='seat')
  const pressing=kind==='pushup'
  const twoHands=kind==='lift'||kind==='pullup'
  const keyedTurn=upperActions.has(kind)||kind==='jump'
  const turnWithProp=kind==='hold'&&beat.keys?.some(k=>k.view!=null)
  const firstView=keyedTurn&&beat.keys?.[0]?.at===0?beat.keys[0].view:undefined
  const requested=firstView??beat.view??(walk?initial.x>width*.5?2:6:current.view)
  if(twoHands&&(requested!==0||beat.keys?.some(k=>k.view))){
    const message=dict.actors[id]+(kind==='lift'?' · штанга':' · турник')+'. Для хвата двумя руками выбран анфас.'
    if(!notes.includes(message))notes.push(message)
  }
  const v=pressing?3:twoHands?0:sitting&&point?point.view:requested
  const seated=resting&&upperActions.has(kind)
  const preserve=(face||kind==='idle'||kind==='pose')&&!walk
  let pose=pressing?pushup(id,0):preserve?(current.view===v||resting?current:changeView(id,current,v)):make(id,v)
  if(seated)pose=current.view===v?current:action(id,pose,'sit')
  if((id==='emil'||id==='timur')&&(beat.outfit||current.outfit))pose={...pose,outfit:beat.outfit||current.outfit}
  if(beat.mood)pose=setFace(pose,'emo',emotions[beat.mood])
  const base:Actor=preserve||seated?{...initial,rig:pose}:layout(initial,pose,initial.x)
  if(pressing){
    base.scale=Math.min(base.scale,width/(948*Math.min(2,C)))
    base.y=marks[i].foot-base.scale*(731-506)
    base.set='press'
    base.shadow=false
  }else if(!preserve&&initial.set==='press'){
    base.set='poses';base.index=2;base.shadow=true
  }
  const expression=face?faceSeries(id,pose,beat):null
  const words=kind==='speak'?expression:beat.text?faceSeries(id,pose,{...beat,action:'speak'}):null
  const gait=walk?cycle(id,kind,v).map(key=>{
    let g=pose.outfit?{...key,outfit:pose.outfit}:key
    if(beat.mood)g=setFace(g,'emo',emotions[beat.mood])
    return g
  }):null
  const sign=v===1||v===2||v===3?-1:1
  const autoX=C===1?(sign===1?.78:.22):C>3?clamp(marks[i].x/width+sign*.055,.08,.92):cx(i)
  const target=width*clamp((beat.to??(100*autoX))/100,.04,.96)
  const held=kind==='hold'?{...base,rig:holdAction(id,pose,beat.prop||3,base.x>width*.5,notes)}:base
  const end=sitting?point?snap(base,point,bg,format):{...base,rig:action(id,pose,'sit')}:base
  const origin=sitting?layout(initial,pose,point?end.x:initial.x,point?.floor?cameraBox(bg,format).canvas(point.x,point.floor)[1]:marks[i].foot):initial
  let track:PoseKey[]|undefined,keys:ReturnType<typeof compileKeys>|undefined
  const movementId=beat.tracks?.length?uid():null
  const animation=compileMotion(id,beat.tracks,notes,!!words)
  const keyCount=animation||beat.keys?.length||beat.text||face?Math.min(fps,24):still?0:Math.min(fps,14)
  return {index:i,keyCount,setTiming(count){
    animation?.timing(count)
    track=frameKeys(beat.keys,count,notes)
    keys=track?.length?compileKeys(held,track,bg,format,notes):undefined
    return track
  },after(last){
    if(!last.movement)return last
    const root=last.movement.base
    const rig=animation?.sample(root,1,true)??root
    return {...last,rig,movement:undefined}
  },sample(t:number){
    let a:Actor=held
    const key=keys?.(t)
    if(gait){
      const phase=Math.floor(t*seconds*(kind==='run'?13:8))%gait.length
      a={...base,x:interpolate(initial.x,target,t),rig:gait[phase],motion:{kind:kind as 'walk'|'run',phase}}
    }else if(expression)a={...base,rig:expression(t)}
    else if(sitting||standing){
      const f=ease(clamp((t-.05)/.88,0,1))
      a=between(origin,end,f)
      if(f>0&&f<1)a={...a,y:a.y+Math.sin(Math.PI*f)*.012*height}
    }else if(pressing){
      const depth=Math.sin(Math.PI*t)**2
      let p=pushup(id,depth)
      if(pose.outfit)p.outfit=pose.outfit
      if(beat.mood)p=setFace(p,'emo',emotions[beat.mood])
      a={...base,rig:p,index:Math.round(8*depth)}
    }else if(!still||turnWithProp){
      const direction=keyedTurn&&key?mounted(key).view:v
      const turned=direction===v?pose:changeView(id,pose,direction)
      const y=seated||direction===v?base.y:base.y+base.scale*(floor(id,pose)-floor(id,turned))
      const rig=turnWithProp?holdAction(id,turned,beat.prop||3,base.x>width*.5,notes,v):sampleAction(id,turned,kind,t,v)
      a={...base,y,rig}
    }
    if(key){
     a=kind==='pose'||kind==='idle'||(kind==='hold'&&!turnWithProp)||kind==='speak'?key:overlay(a,key,track!,t)
    }
    if(words&&(keys||animation||kind!=='speak'))a={...a,rig:overlaySpeech(mounted(a),words(t))}
    if(movementId){
     const root=mounted(a)
     a={...a,rig:animation?.sample(root,t)??root,movement:{id:movementId,actor:id,base:root,tracks:beat.tracks!,at:t,spoken:!!words}}
    }else if(a.movement)a={...a,movement:undefined}
    return a
  }}
 }

 for(const [bi,beat]of plan.beats.entries()){
  // A low-fps import can be shorter than one tick. Keep every beat visible
  // without shortening the next action to pay for the rounded-up frames.
  const duration=Math.round((total+=Math.max(beat.seconds,1/fps))*fps)-previous
  previous+=duration
  const group=atOnce(beat)
  const moves=group.map(s=>role(s,beat.seconds))
  const speed=Math.max(beat.camera?24:0,...moves.map(m=>m.keyCount))
  const count=speed===0?1:Math.min(duration,Math.max(2,Math.round(beat.seconds*speed)))
  const tracks=moves.map(m=>m.setTiming(count))
  const camera=lens(frameKeys(beat.camera,count,notes),viewpoint)
  const lines=group.filter(b=>b.text?.trim())
  const caption=lines.length&&subtitles?{...layerText(format,'subtitle'),name:'Реплика · '+lines.map(l=>dict.actors[l.actor]).join(', '),
    y:height*(lines.length===1?.905:.841),size:Math.min(width<height?43:48,lines.length>1?34:44),width:width*.88}:null
  const gazes=actors.map(()=>new Map<number,Actor>())
  const focus=moves.find(m=>m.index===plan.cast.indexOf(lines[0]?.actor))??moves[0]
  for(let j=0;j<count;j++){
    const t=count===1?1:j/(count-1)
    const world=actors.slice()
    for(const [r,m]of moves.entries()){
      world[m.index]=m.sample(t)
      for(const key of tracks[r]||[])if(key.at<=t&&key.place?.depth!==undefined)depth[m.index]=key.place.depth
    }
    const lead=world[focus.index]
    const observed=world.map((other,index)=>{
      if(C===1||moves.some(m=>m.index===index)||![0,1,7].includes(mounted(other).view))return other
      const gaze=4*Math.round(clamp((lead.x-other.x)*122/width,-62,62)/4)
      let n=gazes[index].get(gaze)
      if(!n){n={...other,rig:setFace(mounted(other),'gazeX',gaze)};gazes[index].set(gaze,n)}
      return n
    })
    const cameraKey=camera(t)
    const view=film(bg,format,observed,cameraKey)
    const order=marks.map((_,i)=>i).sort((a,b)=>depth[a]-depth[b])
    const arranged=order.map(i=>view.actors[i])
    let layers:Frame['layers']=arranged
    if(start){
     const byId=new Map(arranged.map(a=>[a.id,a]))
     const seen=new Set(start.layers.map(l=>l.id))
     layers=start.layers.map(l=>byId.get(l.id)??l)
     layers.push(...arranged.filter(a=>!seen.has(a.id)))
    }
    if(caption){
     const text=lines.map(b=>(lines.length>1?dict.actors[b.actor]+' — ':'')+cueText(b.text!.trim(),j,count,width<height)).join('\n')
     layers=[...layers,{...caption,text}]
    }
    const key=frame(view.bg,layers)
    key.ticks=Math.round((j+1)*duration/count)-Math.round(j*duration/count)
    inspect?.({beat:bi,frame:scene.frames.length,t,actors:view.actors,world,background:view.bg})
    scene.frames.push(key)
    if(j===count-1){
     viewpoint=cameraKey
     for(const m of moves){
       actors[m.index]=m.after(world[m.index])
     }
    }
  }
 }
 if(!start){
  const source=storySource.safeParse({version:1,plan,summer:summer.filter(id=>(id==='emil'||id==='timur')&&plan.cast.includes(id)),subtitles})
  if(source.success)scene.story=source.data
 }
 return scene
}
