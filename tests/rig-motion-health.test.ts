import test from 'node:test'
import assert from 'node:assert/strict'
import {characters,neutral,kinematics,resolve} from '../src/rig'
import type {CharacterId,RigPoint} from '../src/rig'
import {poseAtKey} from '../src/rig/choreo/pose'
import {rehearse} from '../src/rig/choreo/natural'
import {duet} from '../src/rig/choreo/duet'
import {buildScene} from '../src/rig/storyboard'
import type {StoryPlan,Beat} from '../src/rig/storyboard'
import {validate} from '../src/core/validation'
import {project} from '../src/core/model'
import {makePerformance} from '../server/direction.mjs'

const options={fps:12,format:'16:9' as const}
const heading=(a:RigPoint,b:RigPoint)=>Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI
const norm=(a:number)=>((a%360)+540)%360-180
const testPlan=(id:CharacterId):StoryPlan=>({
 title:'Разговор на ходу',cast:[id],provider:'deepseek',location:'park-walk',
 beats:[{actor:id,action:'pose',view:7,seconds:4,keys:[
  {at:0,body:{spine:{hip:0},ra:{upper:85,lower:90,roll:0}}},
  {at:.19,body:{spine:{hip:7},ra:{to:'chest'}}},
  {at:.42,body:{spine:{hip:-5},ra:{to:'ear'}}},
  {at:.67,body:{spine:{hip:5},ra:{upper:53,lower:-33,roll:0}},hands:{right:{gesture:'Ладонь',view:5,spread:50}}},
  {at:.81,body:{ra:{to:'heart'}}},
  {at:1,body:{spine:{hip:0},ra:{upper:85,lower:90,roll:0}}}
 ]}]
})

test('the wrist and forearm work together at the ear, temple and shoulder across seven casts',()=>{
 for(const {id} of characters)for(const view of [0,1,2,4,6,7])for(const side of ['ra','la'] as const){
  const n=neutral(id,view)
  for(const to of ['ear','temple','shoulder','chest'] as const){
   const p=poseAtKey(id,n,{at:1,body:{[side]:{to}}})
   const d=resolve(id,p),j=d.solution.limbs[side]
   const palm=d.hands[side]!
   const angle=Math.abs(norm(heading(j.w,palm.socket)-heading(j.e,j.w)))
   assert.ok(angle<65,id+' '+view+' '+side+' '+to+' '+angle)
   const light=kinematics(id,p)
   assert.deepEqual(light.limbs[side].w,j.w)
   assert.deepEqual(light.body.head,d.solution.body.head)
   // Exported hand origins are rounded separately from the arm reference.
   // Match the solver's projection threshold of .003 local drawing units.
   assert.ok(Math.hypot(j.support[0]-palm.socket[0],j.support[1]-palm.socket[1])<.003)
  }
 }
})
test('going from the chest to the ear, then reaching forward stays inside the same arc on every rig',()=>{
 for(const {id}of characters){
  const source=testPlan(id),untouched=structuredClone(source)
  const result=rehearse(source,options)
  assert.deepEqual(source,untouched)
  assert.ok(result.changes>0)
  assert.equal(result.score,0)
  assert.ok(result.before>0)
  assert.equal(result.poses,48)
  assert.equal(result.plan.beats[0].keys![3].body!.ra!.pin,false)
  const scene=buildScene(result.plan,options)
  const positions=scene.frames.map(f=>{
    const a=f.layers[0]
    if(a.kind!=='actor'||!a.rig)throw Error('Missing actor')
    const q=kinematics(id,a.rig).limbs.ra
    return q.w.map((c,index)=>c-q.s[index])
  })
  for(const [a,b] of [[9,20],[20,31]])for(let i=a+1;i<=b;i++){
   const w=positions[i],t=(i-a)/(b-a)
   const drift=Math.hypot(...w.map((q,k)=>q-(positions[a][k]+(positions[b][k]-positions[a][k])*t)))
   const speed=Math.hypot(...w.map((q,k)=>q-positions[i-1][k]))
   assert.ok(drift<55,id+' · unexpected extension on frame '+i)
   assert.ok(speed<56,id+' · wrist jump on frame '+i)
  }
  validate({...project('Проверка',options.format,options.fps,false),scenes:[scene]})
 }
})
test('healthy choreography stays untouched, including intentional rests and shared bars',()=>{
 const p=duet('16:9')
 const r=rehearse(p,options)
 assert.equal(r.changes,0)
 assert.equal(r.score,0)
 assert.equal(r.plan,p)
 const bar:Beat={actor:'emil',action:'pullup',seconds:2,keys:[{at:.4,face:{smile:35}},{at:.9,face:{smile:14}}]}
 const example={...testPlan('emil'),beats:[bar]}
 assert.deepEqual(rehearse(example,options).plan,example)
})
test('server rehearses a first take locally and returns corrected and original keys without a paid retry',async()=>{
 const p=testPlan('emil')
 const draft={title:p.title,beats:p.beats,location:p.location}
 let count=0
 const r=await makePerformance({quality:'flash',provider:'deepseek',prompt:'Эмиль поднимает руку',cast:p.cast,...options},{
  apiKey:'only-tests',transport:async()=>{
   count++
   return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(draft)}}]})
  }
 })
 assert.equal(count,1)
 assert.equal(r.stats.checked,48)
 assert.ok(r.stats.fixes>0)
 assert.deepEqual(r.unadjusted,p)
 assert.equal(r.plan.beats[0].keys[3].body.ra.pin,false)
})
