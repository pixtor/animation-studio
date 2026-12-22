import {rehearse} from '../../src/rig/choreo/natural'
import {observeMotion,reviewSamples} from '../../src/rig/choreo/motionReview'
import {castActor,formats,frame,makeBackground,project} from '../../src/core/model'
import type {Actor,Frame,Format} from '../../src/core/model'
import {motionFile,validate} from '../../src/core/validation'
import {atOnce,buildScene} from '../../src/rig/storyboard'
import type {Sample,StoryPlan} from '../../src/rig/storyboard'
import {resolve,neutral,hand,poseGestures} from '../../src/rig'
import type {CharacterId,RigPoint,RigPose} from '../../src/rig'
import {places} from '../../src/rig/catalog'

type Snapshot={id:CharacterId;pose:RigPose;x:number;y:number;scale:number;angle:number;flip:boolean}
type Brief={fps?:number;cast:CharacterId[];format:Format;location?:string;summer:CharacterId[];snapshot?:Snapshot[];mode:'pose'|'continue'|'scene';prompt?:string}
const n=(x:number)=>Math.round(x*1000)/1000
const pct=(p:RigPoint)=>[n(p[0]/854),n(p[1]/1012)]
function control(id:CharacterId,p:RigPose){
 const s=resolve(id,p),arms=s.solution.limbs
 const describe=(side:'la'|'ra')=>{
  const t=hand(id,p,side),h=s.hands[side]
  return {
    wrist:pct(arms[side].w),
    socket:h?pct(h.socket):undefined,
    gesture:poseGestures.includes(t.p)?t.p:undefined,prop:t.prop,view:t.v,
    curl:Array.isArray(t.b)?t.b.map(n):undefined,
    spread:Array.isArray(t.a)?t.a.map(n):undefined,
  }
 }
 return {
  view:p.view,head:p.q.turn,emotion:p.q.emo,outfit:p.outfit,look:[p.q.gazeX,p.q.gazeY],
  spine:{hip:p.u.hip,waist:p.u.waist,chest:p.u.chest,neck:p.u.neck},
  joints:{ra:limbState(p,arms,'ra'),la:limbState(p,arms,'la'),rl:limbState(p,arms,'rl'),ll:limbState(p,arms,'ll')},
  points:{head:pct(s.solution.body.head),hip:pct(s.solution.body.hip),ra:pct(arms.ra.s),la:pct(arms.la.s),
   rl:pct(arms.rl.s),ll:pct(arms.ll.s)},
  right:describe('ra'),left:describe('la'),
  support:{rl:pct(arms.rl.support),ll:pct(arms.ll.support)}
 }
}
function initial(b:Brief):Frame|undefined{
 if(!b.snapshot)return
 const [w,h]=formats[b.format]
 const cast=b.snapshot.map(a=>{
   const clip=motionFile.parse({type:'slonyata-motion',version:1,title:'Поза',character:a.id,fps:24,frames:[{pose:a.pose,ticks:1}]})
   return {...castActor(b.format,a.id,clip.frames[0].pose),x:a.x*w,y:a.y*h,scale:a.scale,angle:a.angle,flip:a.flip}
 })
 return frame(makeBackground(b.location),cast)
}
// Only a small projection of numeric controls, with no free text from the document,
// can enter the external prompt. Background images and artwork stay local.
export function prepare(b:Brief){
 const actors=initial(b)?.layers as Actor[]|undefined
 return {selected:actors?.map((a,i)=>({actor:a.character,screen:[n(b.snapshot![i].x),n(b.snapshot![i].y)],flip:a.flip,angle:a.angle,...control(a.character,a.rig!)}))}
}
export function describe(b:Brief,plan:StoryPlan){
 const list=plan.beats.flatMap(atOnce)
 const snapshot=initial(b)?.layers as Actor[]|undefined
 const refs=b.cast.map((id,i)=>{
  const view=list.find(m=>m.actor===id)?.view??b.snapshot?.find(s=>s.id===id)?.pose.view??(b.cast.length===1?0:i<b.cast.length*.5?7:1)
  const current=snapshot?.find(a=>a.character===id)?.rig
  return {actor:id,...control(id,current||neutral(id,view))}
 })
 return {description:'Доли локального кадра. ra/la это плечи, rl/ll тазобедренные суставы. Точки локации в долях фона.',refs,points:places[plan.location]?.points||[]}
}
function screen(a:Actor,point:RigPoint,w:number,h:number){
 const theta=a.angle*Math.PI/180,u=(point[0]-427)*a.scale*(a.flip?-1:1),v=(point[1]-506)*a.scale
 return [n((a.x+u*Math.cos(theta)-v*Math.sin(theta))/w),n((a.y+u*Math.sin(theta)+v*Math.cos(theta))/h)]
}
function compact<T>(rows:T[],limit:number){
 return rows.length<=limit?rows:Array.from({length:limit},(_,j)=>rows[Math.round(j*(rows.length-1)/(limit-1))])
}
export function inspect(b:Brief,plan:StoryPlan){
 const [w,h]=formats[b.format],notes:string[]=[],checks:any[]=[]
 let score=0,poses=0
 const start=initial(b)
 const seen=new Set<string>()
 function report(msg:string,amount=1){
  if(seen.has(msg))return
  seen.add(msg)
  notes.push(msg)
  score+=amount
 }
 const performance=observeMotion(b,plan,w,h)
 const samples:Sample[][]=plan.beats.map(()=>[])
 const fps=b.fps??12
 const scene=buildScene(plan,{format:b.format,fps,summer:b.summer,notes,start,inspect:s=>samples[s.beat].push(s)})
 validate({...project('Проверка',b.format,fps,false),scenes:[scene]})
 for(const [i,seq]of samples.entries()){
  const roles=atOnce(plan.beats[i])
  const states=[]
  for(const sample of reviewSamples(seq,roles)){
   const heads:{a:Actor;at:RigPoint}[]=[]
   const state:any={beat:i+1,at:n(sample.t),actors:[]}
   for(const a of sample.actors){
    const p=a.rig!,d=resolve(a.character,p),arm=d.solution.limbs
    const head=screen(a,d.solution.body.head,w,h) as RigPoint
    const prefix=(i+1)+' · '+a.name+' · '
    const moving=roles.find(z=>z.actor===a.character)
    const outside=head[0]<-.02||head[0]>1.02||head[1]<-.01||head[1]>1.05
    if(a.opacity>.1&&!outside&&heads.some(({at:k})=>Math.hypot((k[0]-head[0])*w,(k[1]-head[1])*h)<90*a.scale))
     report(prefix+'проверьте перекрытие лиц.',4)
    if(a.opacity>.1&&!outside)heads.push({a,at:head})
    if(!moving)continue
    performance.sample(i,a,d,p=>{
     const [x,y]=screen(a,p,w,h)
     return x>=0&&x<=1&&y>=0&&y<=1
    })
    if(outside&&!moving?.keys?.some(k=>k.place?.opacity===0))report(prefix+'голова за кадром.',5)
    poses++
    for(const text of d.solution.alerts.slice(0,2))report(prefix+text)
    const arms:any={}
    for(const side of ['ra','la'] as const){
     const u=arm[side],r=d.hands[side]
     const wrist=screen(a,u.w,w,h)
     if((wrist[0]<-.03||wrist[0]>1.03||wrist[1]<-.04||wrist[1]>1.06)&&moving?.keys?.some(k=>k.hands))report(prefix+'кисть '+side+' вышла за кадр.',3)
     if(u.drift>25)report(prefix+'цель '+side+' вне досягаемости. Подвиньте ближе к плечу.',2)
     arms[side]={elbow:pct(u.e),wrist:pct(u.w),rotation:n(u.thetaEnd),hand:r?.q.v,curl:r?.q.b?.map(Math.round)}
    }
    state.actors.push({actor:a.character,view:p.view,face:p.q.turn,headScreen:head,...arms})
   }
   performance.facePair(heads)
   states.push(state)
  }
  // Dense hand animation in the opening beat must not crowd the remaining
  // beats out of the review. The penalty uses every inspected pose.
  checks.push(...compact(states,Math.floor((92-checks.length)/(samples.length-i))))
 }
 const motion=performance.finish(report)
 const unique=[...new Set(notes)]
 return {frames:scene.frames.length,poses,score:score+unique.length,notes:unique.slice(0,18),checks,motion}
}

// The acting pass gets the same measurements as the stage, expressed in the
// performer's own unmirrored space. Only solved numbers leave this module.
type Arm='ra'|'la'
type Leg='rl'|'ll'
const distance=(s:RigPoint,e:RigPoint)=>Math.hypot(e[0]-s[0],e[1]-s[1])
const angle=(s:RigPoint,e:RigPoint)=>Math.round(Math.atan2(e[1]-s[1],e[0]-s[0])*1800/Math.PI)/10
function limbState(p:RigPose,joints:ReturnType<typeof resolve>['solution']['limbs'],key:Arm|Leg){
 const joint=joints[key],u=p.u[key]
 const length=distance(joint.s,joint.e)+distance(joint.e,joint.w)
 return {start:pct(joint.s),hinge:pct(joint.e),end:pct(joint.w),
  upper:angle(joint.s,joint.e),lower:angle(joint.e,joint.w),roll:n(((joint.thetaEnd+180)%360+360)%360-180),
  pinned:!!u.pin,reach:[n(length/854),n(length/1012)]}
}
function towardActor(a:Actor,dx:number,dy:number){
 const theta=-a.angle*Math.PI/180
 return [(dx*Math.cos(theta)-dy*Math.sin(theta))*(a.flip?-1:1)/a.scale,(dx*Math.sin(theta)+dy*Math.cos(theta))/a.scale] as RigPoint
}
function asSelf(a:Actor,others:Actor[],w:number,h:number){
 const id=a.character,p=a.rig!
 const me=resolve(id,p),joints=me.solution.limbs
 const partners=others.filter(other=>other.id!==a.id&&!other.hidden&&other.opacity>.05).map(other=>{
   const dx=other.x-a.x,dy=other.y-a.y
   const [x,y]=towardActor(a,dx,dy)
   // A conservative hand target, at chest level in my own frame.
   const reach=(side:Arm)=>{
    const l=joints[side],start=l.s
    const radius=.79*(distance(l.s,l.e)+distance(l.e,l.w))
    const vx=x+427-start[0],vy=y+me.solution.body.chest[1]-start[1]
    const len=Math.max(1,Math.hypot(vx,vy))
    const k=Math.min(1,radius/len)
    return pct([start[0]+k*vx,start[1]+k*vy])
   }
   return {actor:other.character,screen:[n(other.x/w),n(other.y/h)],directionOnScreen:Math.sign(dx),
    directionLocal:Math.sign(x),toward:{ra:reach('ra'),la:reach('la')}}
 })
 return {actor:id,screen:[n(a.x/w),n(a.y/h)],flip:a.flip,angle:a.angle,
  ...control(id,p),partners}
}
// Rehearse the incomplete scene before the next performer enters. Sampling only
// the relevant keys bounds the report and avoids sharing the rest of the film.
export function roleView(b:Brief,plan:StoryPlan,id:CharacterId,played:CharacterId[]){
 const [w,h]=formats[b.format],start=initial(b)
 const slices:Sample[][]=plan.beats.map(()=>[])
 const notes:string[]=[]
 buildScene(plan,{format:b.format,fps:b.fps??12,summer:b.summer,start,notes,inspect:s=>slices[s.beat].push(s)})
 const tasks=plan.beats.flatMap((beat,i)=>atOnce(beat).some(r=>r.actor===id)?[i]:[])
 if(!tasks.length)throw Error('Missing role')
 const view=(s:Sample)=>{
  const self=s.world.find(a=>a.character===id)!
  return asSelf(self,s.world,w,h)
 }
 const events:any[]=[]
 // Every beat gets at least its opening cue. Keep enough slots to include
 // the end of long sequences instead of cutting the last speaker off.
 const limit=Math.max(3,Math.floor(96/tasks.length))
 for(const i of tasks){
  const frames=slices[i]
  const beat=plan.beats[i]
  const partners=atOnce(beat).filter(r=>r.actor!==id&&played.includes(r.actor))
  const samples=compact(reviewSamples(frames,partners),limit)
  const cues=[]
  for(const s of samples){
   const self=s.world.find(a=>a.character===id)!
   const screenMe=s.actors.find(a=>a.character===id)!
   const my=resolve(id,self.rig!)
   const seeing=partners.map(role=>{
    const a=s.world.find(x=>x.character===role.actor)!
    const d=resolve(a.character,a.rig!)
    const project=(point:RigPoint)=>{
      const [x,y]=screen(a,point,w,h)
      const [dx,dy]=towardActor(self,x*w-self.x,y*h-self.y)
      return pct([dx+427,dy+506])
    }
    const palm=(side:Arm)=>{
     const q=d.hands[side]
     return {at:project(q?.socket??d.solution.limbs[side].w),curl:q?.q.b?.map(Math.round),prop:q?.q.prop}
    }
    return {actor:role.actor,head:project(d.solution.body.head),right:palm('ra'),left:palm('la')}
   })
   cues.push({at:n(s.t),headScreen:screen(screenMe,my.solution.body.head,w,h),view:self.rig!.view,
    ra:pct(my.solution.limbs.ra.w),la:pct(my.solution.limbs.la.w),seeing})
  }
  events.push({beat:i+1,cues})
 }
 return {self:view(slices[tasks[0]][0]),events,played,notes:[...new Set(notes)].slice(0,8)}
}

export function polish(b:Brief,p:StoryPlan){
 const r=rehearse(p,{format:b.format,summer:b.summer,start:initial(b),fps:b.fps??12})
 return {plan:r.plan,score:r.score,poses:r.poses,fixes:r.changes,notes:r.warnings.map(x=>x.message)}
}
