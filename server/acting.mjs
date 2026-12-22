import {z} from 'zod'
import dictionary from '../src/rig/plan.json' with {type:'json'}
import {poses,checkScene} from '../src/rig/choreo/script.mjs'
import {motionError,soloMotionPrompt} from './movement.mjs'
import {tracks as motions} from '../src/rig/choreo/motions.mjs'

const contributions=z.strictObject({
 actor:z.enum(Object.keys(dictionary.actors)),
 tracks:z.array(z.strictObject({beat:z.int().min(1).max(32),keys:poses.optional(),motions:motions.optional()})
  .refine(row=>row.keys?.length||row.motions?.some(t=>!t.muted),'Задайте keys или motions.')).min(1).max(32)
})
const roles=beat=>[beat,...(beat.parallel||[])]

// Give the first speaker the lead. The next actor sees only the current scene
// with those movements already staged. Inactive extras cost no extra request.
export function castOrder(p){
 return [...new Set(p.beats.flatMap(roles).map(r=>r.actor))]
}
export function assigned(plan,id){
 return plan.beats.flatMap((beat,i)=>{
  const r=roles(beat).find(row=>row.actor===id)
  return r?[{beat:i+1,seconds:beat.seconds,action:r.action,note:r.note,text:r.text}]:[]
 })
}
export function readPerformance(brief,pass,value){
 const out=contributions.safeParse(value)
 if(!out.success)return {issue:'Жду JSON {actor,tracks:[{beat,keys,motions}]} для одного исполнителя. '+out.error.issues.slice(0,6).map(e=>e.path.join('.')+' '+e.message).join(' / ')}
 const {actor,tracks}=out.data
 const need=assigned(pass.plan,pass.id)
 if(actor!==pass.id||tracks.length!==need.length||need.some((role,i)=>role.beat!==tracks[i].beat))
   return {issue:'Поставь только '+pass.id+' один раз в каждом из указанных тактов по порядку. Номера тактов '+need.map(a=>a.beat).join(', ')+'.'}
 const plan=structuredClone(pass.plan)
 for(const track of tracks){
  const row=roles(plan.beats[track.beat-1]).find(r=>r.actor===actor)
  if(track.keys)row.keys=track.keys
  if(track.motions)row.tracks=track.motions
 }
 const bad=checkScene(plan,brief.cast)
 if(bad)return {issue:bad}
 // Do not demand the partner's movements from a solo performer.
 const solo={...brief,cast:[actor],variant:false}
 const own={...plan,beats:tracks.map(t=>{
   const beat=plan.beats[t.beat-1]
   const {parallel,...role}=roles(beat).find(r=>r.actor===actor)
   return {...role,seconds:beat.seconds}
 })}
 if(brief.cast.length>1)solo.prompt=soloMotionPrompt(brief,actor)
 const issue=motionError(solo,own)
 return issue?{issue}:{plan}
}
