// A rehearsal in local rig units. It is also used by the offline editor.
// Corrections are made on a copy of the key track, never on a painted frame.
import {kinematics} from '../index'
import type {CharacterId,RigPoint,RigSolution} from '../types'
import type {Actor} from '../../core/model'
import {atOnce,buildScene} from '../storyboard'
import type {Sample,StageOptions,StoryPlan} from '../storyboard'
import {frameKeys} from './pose'
import type {PoseKey} from './script.mjs'
import dict from '../plan.json'

const wrap=(angle:number)=>((angle+180)%360+360)%360-180
const dist=(a:RigPoint,b:RigPoint)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const heading=(a:RigPoint,b:RigPoint)=>Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI
const rounded=(a:number)=>Math.round(a*10)/10
const sides={ra:'Правая рука',la:'Левая рука',rl:'Правая нога',ll:'Левая нога'}
const legs=['rl','ll'] as const
const arms=['ra','la'] as const
const limbs=[...arms,...legs] as const
const still=new Set(['pose','idle','speak','hold'])
type Warning={actor:CharacterId;beat:number;at:number;frame:number;reason:string;weight:number;message:string}
type SamplePose={layer:Actor;joints:RigSolution;time:number}
type Options=Pick<StageOptions,'fps'|'format'|'summer'|'start'>
function stance(p:SamplePose,k:'rl'|'ll'){
 const a=p.layer,b=p.joints.limbs[k],c=a.rig!.u[k]
 const point=c.pin&&c.anchor?b.support:b.w
 const x=(a.flip?-1:1)*(point[0]-427),y=point[1]-506
 const r=a.angle*Math.PI/180
 return [a.x+a.scale*(x*Math.cos(r)-y*Math.sin(r)),a.y+a.scale*(x*Math.sin(r)+y*Math.cos(r))] as RigPoint
}
function move(k:PoseKey,limb:'rl'|'ll'){
 const q=k.body?.[limb]
 return q&&(q.to||q.upper!=null||q.lower!=null||q.rock!=null||q.plant==='free'||q.pin===false)
}
function inspectTracks(plan:StoryPlan,options:Options){
 const samples:Sample[][]=plan.beats.map(()=>[])
 const scene=buildScene(plan,{...options,inspect:s=>samples[s.beat].push(s)})
 const issues=new Map<string,Warning>()
 const adjusted=structuredClone(plan)
 let fixes=0,poses=0
 for(const [bi,beat]of plan.beats.entries()){
  const seq=samples[bi]
  for(const [ri,track]of atOnce(beat).entries()){
   if(!track.keys?.length)continue
   const id=track.actor
   const keys=frameKeys(track.keys,seq.length)!
   const edits=atOnce(adjusted.beats[bi])[ri].keys!
   const custom=still.has(track.action)
   const keepFeet=custom&&!keys.some(k=>k.place||k.contact||legs.some(side=>move(k,side)))
   const handleSpine=keepFeet&&keys.some(k=>k.body?.spine?.hip||k.body?.spine?.x||k.body?.spine?.y)
   const freeing=new Set<'ra'|'la'>()
   let prev:SamplePose|undefined,start:SamplePose|undefined
   for(const sample of seq){
    const a=sample.world.find(a=>a.character===id)
    if(!a?.rig||a.hidden||a.opacity<.1){prev=undefined;start=undefined;continue}
    const p=a.rig,sol=kinematics(id,p)
    poses++
    const current={layer:a,joints:sol,time:sample.t}
    const ki=keys.findIndex(k=>Math.abs(k.at-sample.t)<1e-6)
    const key=keys[ki],edit=edits[ki]
    const instant=key?.ease==='cut'||key?.ease==='hold'||key?.reset
    if(!start||start.layer.rig?.view!==p.view||instant)start=current
    function flag(reason:string,description:string,weight:number){
     const key=bi+'/'+id+'/'+reason,old=issues.get(key)
     if(old&&old.weight>=weight)return
     const message=(bi+1)+' · '+dict.actors[id]+' · '+Math.round(100*sample.t)+'% · '+description
     issues.set(key,{beat:bi,at:sample.t,frame:sample.frame,actor:id,reason,weight,message})
    }
    const dt=prev?(sample.t-prev.time)*beat.seconds:0
    const abrupt=prev&&prev.layer.rig?.view===p.view&&!instant&&dt>0
    const pair=!!p.u.pair
    for(const side of arms){
     const c=p.u[side],j=sol.limbs[side],cue=key?.body?.[side],q=edit?.body?.[side]
     if(pair)continue
     const palm=p.u.fingers?.[side]
     const occupied=palm?.prop||palm?.flat
     // A pinned key displays the old elbow, so its wrist angle is stale.
     // Release that grip once, then remeasure before attempting a roll fix.
     if(key?.reset||cue?.to||cue?.pin!=null)freeing.delete(side)
     const touch=track.keys.some(k=>k.hands?.[side==='ra'?'right':'left']?.pin)
     if(!occupied&&!touch&&track.keys.some(k=>k.body?.[side])){
      const roll=wrap(j.roll)
      if(q&&cue&&c.pin&&cue.pin===undefined&&!cue.to&&(cue.upper!=null||cue.lower!=null)&&!freeing.has(side)){
       flag(side+'-aim',sides[side]+' · прошлая фиксация мешает свободному жесту.',4)
       q.pin=false
       freeing.add(side)
       fixes++
      }
      if(Math.abs(roll)>70){
       flag(side+'-roll',sides[side]+' · резкий залом запястья ('+Math.round(Math.abs(roll))+'°).',4)
       if(q&&cue&&cue.roll!==undefined&&!freeing.has(side)){
        if(cue.to)delete q.roll
        else q.roll=rounded(wrap(j.thetaEnd-roll+Math.sign(roll)*18))
        fixes++
       }
      }
     }
    }
    for(const k of limbs){
     const j=sol.limbs[k]
     if(!track.keys.some(c=>c.body?.[k]))continue
     const high=k==='ra'||k==='la'
     if(high&&pair)continue
     const fold=wrap(heading(j.e,j.w)-heading(j.s,j.e))
     if(Math.abs(fold)>150&&key?.body?.[k]?.lower!==undefined&&!p.u[k].pin){
      flag(k+'-fold',sides[k]+' · слишком острый сгиб.',3)
      const q=edit?.body?.[k]
      if(q&&!q.to&&q.lower!==undefined){
       q.lower=rounded(wrap(heading(j.s,j.e)+Math.sign(fold)*(high?140:138)))
       fixes++
      }
     }
     if(abrupt&&prev){
      const z=prev.joints.limbs[k]
      const len=Math.max(1,dist(z.s,z.e)+dist(z.e,z.w))
      // Relative to the shoulder/hip so a camera move never counts as a jerk.
      const speed=Math.hypot(j.w[0]-j.s[0]-z.w[0]+z.s[0],j.w[1]-j.s[1]-z.w[1]+z.s[1])/len/dt
      const delta=Math.abs(wrap(heading(z.s,z.e)-heading(j.s,j.e)))
      if(speed>12||delta/dt>950)flag(k+'-speed',sides[k]+' · резкий скачок. Смягчите переход или добавьте промежуточную позу.',2)
     }
     if(j.drift>12)flag(k+'-target',sides[k]+' · опора потеряна.',4)
    }
    if(keepFeet&&start!==current){
     for(const side of legs){
      const was=start.layer.rig!.u[side],now=p.u[side]
      if(!!was.pin!==!!now.pin||was.anchor!==now.anchor||was.pin&&now.pin&&was.aim&&now.aim&&dist(was.aim,now.aim)>1)continue
      const slip=dist(stance(current,side),stance(start,side))/a.scale
      if(slip>13){
       flag(side+'-slide',sides[side]+' · стопа сдвигается во время жеста.',3)
       const initial=edits[0]
       if(!initial.body?.[side]&&!was.pin&&handleSpine){
        initial.body??={}
        initial.body[side]={plant:'sole'}
        fixes++
       }
      }
     }
    }
    if(custom&&Math.abs(p.u.neck+p.u.head)>60)
     flag('neck','Проверьте общий наклон головы и шеи.',2)
    prev=current
   }
  }
 }
 const warnings=Array.from(issues.values())
 return {adjusted,fixes,poses,frames:scene.frames.length,warnings,score:warnings.reduce((n,w)=>n+w.weight,0)}
}

export function rehearse(plan:StoryPlan,options:Options){
 let result=inspectTracks(plan,options)
 const before=result.score
 let current=plan,changes=0
 const original=result.warnings
 // A released grip can reveal a hidden angle on the next pass. Accept only
 // strict improvements, without adding, removing or retiming any keys.
 for(let round=0;round<2&&result.fixes;round++){
  const next=inspectTracks(result.adjusted,options)
  if(next.score>=result.score)break
  current=result.adjusted
  changes+=result.fixes
  result=next
 }
 return {plan:current,before,changes,original,score:result.score,poses:result.poses,warnings:result.warnings}
}
