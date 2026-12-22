import test from 'node:test'
import assert from 'node:assert/strict'
import * as api from '../src/rig'
import type {CharacterId,RigPoint,RigPose,RigRender} from '../src/rig'
import {bodyPrompt,bodySchema,poseBody} from '../src/rig/choreo/body.mjs'
import type {BodyCue} from '../src/rig/choreo/body.mjs'
import {castActor,frame,makeBackground,project} from '../src/core/model'
import {validate} from '../src/core/validation'

const arms=['ra','la'] as const
const legs=['rl','ll'] as const
const close=(a:number,b:number,t=.01)=>assert.ok(Math.abs(a-b)<t,`${a} vs ${b}`)
const point=(p:RigPoint,q:RigPoint,t=.01)=>{close(p[0],q[0],t);close(p[1],q[1],t)}
const length=(a:RigPoint,b:RigPoint)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const angle=(a:RigPoint,b:RigPoint)=>Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI
const apply=(id:CharacterId,p:RigPose,b:BodyCue,notes:string[]=[])=>poseBody(api,id,p,b,notes)

function intact(d:RigRender,ref:RigRender){
 for(const k of [...arms,...legs]){
  const a=d.solution.limbs[k],b=ref.solution.limbs[k]
  assert.ok(length(a.s,a.e)<=length(b.s,b.e)+.015,k+' upper')
  assert.ok(length(a.e,a.w)<=length(b.e,b.w)+.015,k+' lower')
  assert.ok(a.drift<.01,k+' drift '+a.drift)
  assert.ok([...a.s,...a.e,...a.w,...a.support].every(Number.isFinite))
 }
}
test('body schema rejects unrelated fields and non-finite targets at every level',()=>{
 assert.ok(bodyPrompt.length>350&&bodyPrompt.length<1500)
 const valid={spine:{hip:2,x:.1},ra:{to:'ear'},la:{to:[-.12,1.1]},ll:{plant:'sole',tip:13,shoe:'court'}}
 assert.deepEqual(bodySchema.parse(valid),valid)
 for(const cue of [
  {hand:{}},{neck:20},{spine:{head:3}},{ra:{upper:NaN}},{ll:{tip:Infinity}},
  {ra:{to:[.4,1.21]}},{ra:{to:[.2]}},{la:{to:'headphones'}},{rl:{shoe:'unknown'}},
  {ra:{shoe:'court'}},{rl:{tip:-15}},{ll:{flex:55}},{rl:{rock:101}},{rl:{bend:0}},
  {la:{pin:1}},{ra:{upper:'30'}},{spine:{x:1}},{la:null},{ra:{length:2}},JSON.parse('{"ra":{"__proto__":42}}')
 ])assert.equal(bodySchema.safeParse(cue).success,false,JSON.stringify(cue))
})
test('absolute FK is independent of the spine, mirrored view and original arm axes',()=>{
 for(const {id}of api.characters)for(const view of [0,2,4,6]){
  const p=api.neutral(id,view),start=structuredClone(p),base=api.resolve(id,p)
  const cue:BodyCue={spine:{hip:12,waist:-9,chest:18,neck:-12,x:.04,y:-.04},
   ra:{upper:145,lower:-152,roll:-15},la:{upper:35,lower:-30,roll:12},
   rl:{upper:113,lower:68,roll:2},ll:{upper:72,lower:115,roll:-9}}
  const out=apply(id,p,cue),d=api.resolve(id,out)
  assert.deepEqual(p,start);assert.notEqual(out.u,p.u)
  assert.deepEqual(out.q,start.q)
  close(out.u.dx,854*.04);close(out.u.dy,-1012*.04)
  for(const k of [...arms,...legs]){
   const b=d.solution.limbs[k]
   close(angle(b.s,b.e),cue[k]!.upper!)
   close(angle(b.e,b.w),cue[k]!.lower!)
   close(b.thetaEnd,cue[k]!.roll!)
  }
  intact(d,base)
 }
})
test('both hands reach anatomical landmarks over all eight rotations and survive save/load',()=>{
 const doc=project('Точки скелета','9:16')
 doc.scenes[0].frames=[]
 for(const {id}of api.characters)for(let view=0;view<8;view++){
  const p=api.neutral(id,view)
  const d0=api.resolve(id,p),floor=Math.max(d0.feet.rl!.low,d0.feet.ll!.low)
  const q=apply(id,p,{spine:{hip:5,waist:9},ra:{to:'ear'},la:{to:'otherShoulder'},rl:{plant:'sole'}})
  const d=api.resolve(id,q)
  assert.ok(d.hands.ra!.socket[1]<d.solution.body.head[1])
  for(const k of arms){
   assert.equal(q.u[k].anchor,2)
   point(d.hands[k]!.socket,q.u[k].aim!)
  }
  close(d.feet.rl!.low,floor)
  intact(d,d0)
  doc.scenes[0].frames.push(frame(makeBackground(),[castActor('9:16',id,q)]))
 }
 assert.equal(validate(JSON.parse(JSON.stringify(doc))).scenes[0].frames.length,api.characters.length*8)
})
test('ear follows the anatomical side through back view and independent neck rotation',()=>{
 for(const view of [0,4]){
  const p=api.neutral('andrey',view)
  const both={ra:{to:'ear'},la:{to:'ear'}} as const
  const d=api.resolve('andrey',apply('andrey',p,both))
  assert.equal(d.hands.ra!.socket[0]<d.hands.la!.socket[0],view===0)
  const turn=api.resolve('andrey',apply('andrey',p,{...both,spine:{neck:15}}))
  assert.ok(length(turn.hands.ra!.socket,d.hands.ra!.socket)>10)
 }
})
test('grip targets use the hand socket, both elbow signs and optional release',()=>{
 const p=api.neutral('emil',0)
 const goal:RigPoint=[.255,.335]
 const a=apply('emil',p,{ra:{to:goal,bend:1,roll:72}})
 const b=apply('emil',p,{ra:{to:goal,bend:-1,roll:72}})
 const release=apply('emil',p,{ra:{to:goal,bend:-1,roll:72,pin:false}})
 const [x,y,z]=[a,b,release].map(q=>api.resolve('emil',q))
 point(x.hands.ra!.socket,[goal[0]*854,goal[1]*1012])
 point(x.hands.ra!.socket,y.hands.ra!.socket)
 point(z.hands.ra!.socket,y.hands.ra!.socket)
 assert.ok(length(x.solution.limbs.ra.e,y.solution.limbs.ra.e)>90)
 assert.equal(a.u.ra.pin,true)
 assert.equal(release.u.ra.pin,false)
})
test('unreachable targets and overfolding are reported without stretching bones',()=>{
 for(const {id}of api.characters){
  const before=api.neutral(id,1),base=api.resolve(id,before),notes:string[]=[]
  const q=apply(id,before,{
   ra:{to:[1.2,-.2]},la:{upper:90,lower:-90},
   ll:{to:[-.2,-.2],plant:'toe',shoe:'il'},rl:{upper:30,lower:-150}
  },notes)
  const d=api.resolve(id,q)
  assert.ok(notes.length>=3,notes.join(', '))
  point(q.u.ra.aim!,d.hands.ra!.socket)
  point(q.u.ll.aim!,d.feet.ll!.contacts[3])
  intact(d,base)
 }
})
test('independent pairs, heel/toe and sole articulation keep the same floor',()=>{
 for(const {id}of api.characters){
  const p=api.neutral(id,2),base=api.resolve(id,p)
  const floor=Math.max(...legs.map(k=>base.feet[k]!.low))
  const q=apply(id,p,{rl:{plant:'heel',shoe:'court',rock:-64},ll:{plant:'toe',shoe:'iv',flex:30,tip:15,rock:82}})
  const d=api.resolve(id,q)
  assert.equal(d.feet.rl!.model,'court')
  assert.equal(d.feet.ll!.model,'iv')
  assert.equal(q.u.rl.anchor,2);assert.equal(q.u.ll.anchor,3)
  assert.equal(q.u.feet!.ll!.tip,15);assert.equal(q.u.feet!.ll!.flex,30)
  for(const k of legs){
   close(d.feet[k]!.low,floor)
   point(d.feet[k]!.contacts[q.u[k].anchor],q.u[k].aim!)
  }
  intact(d,base)
  const r=apply(id,q,{ll:{plant:'free'},rl:{pin:false}})
  for(const k of legs)assert.equal(r.u[k].pin,false)
 }
})
test('a pinned prop survives waist edits and an impossible translation',()=>{
 const id='emil',p=api.grip(id,api.neutral(id,0),'la',8)
 const held=api.gripPin(id,p,'la')
 const target=held.u.la.aim!,notes:string[]=[]
 const q=apply(id,held,{spine:{x:-.43,waist:-20},la:{upper:0}},notes)
 assert.equal(api.hand(id,q,'la').prop,8)
 assert.equal(q.u.la.pin,true);assert.equal(q.u.la.anchor,2)
 point(q.u.la.aim!,target)
 point(api.resolve(id,q).hands.la!.socket,target)
 assert.ok(notes.length)
 const changed=apply(id,q,{la:{pin:false,upper:45,lower:120}})
 assert.equal(changed.u.la.pin,false)
 assert.equal(api.hand(id,changed,'la').prop,8)
})
test('a shared bar or rail keeps both handles while legs remain adjustable',()=>{
 for(const kind of ['rail','bar'] as const){
  const p=api.pair('emil',api.neutral('emil',0),kind,45,true)
  const notes:string[]=[]
  const q=apply('emil',p,{spine:{hip:32,chest:-8,neck:15,x:-.1},ra:{to:'ear'},la:{upper:15},rl:{shoe:'court'}},notes)
  assert.ok(notes.some(s=>s.includes('хват')))
  for(const k of ['hip','waist','chest','dx','dy','ra','la','pair'] as const)assert.deepEqual(q.u[k],p.u[k])
  assert.equal(q.u.neck,15)
  const d=api.resolve('emil',q)
  assert.equal(d.feet.rl!.model,'court')
  assert.ok(d.pair!.errors.every(n=>n<.01))
 }
})
test('a mixed movement stays editable, never mutates the input and preserves separate costumes',()=>{
 for(const id of ['timur','emil'] as const){
  const p=api.neutral(id,7);p.outfit='resort'
  const first=apply(id,p,{ra:{to:'waist'},la:{to:'forehead'},ll:{plant:'sole'}})
  const last=apply(id,first,{ra:{to:'otherElbow'},la:{to:'chest'},spine:{waist:18},ll:{rock:30}})
  for(const t of [0,.25,.5,.75,1]){
   const q=api.mixPose(id,first,last,t)
   assert.equal(q.outfit,'resort')
   const d=api.resolve(id,q)
   assert.ok(d.layers.length>5)
   for(const k of arms)assert.ok(d.hands[k]!.socket.every(Number.isFinite))
  }
  const clean=poseBody(api,id,p)
  assert.deepEqual(clean,p)
  assert.notEqual(clean,p)
 }
})
test('a raised hand crosses the face on either side, the depth hint clears when lowered',()=>{
 for(const {id}of api.characters)for(const k of arms){
  const base=api.neutral(id,0)
  const q=apply(id,base,{[k]:{to:'ear'}})
  const d=api.resolve(id,q)
  assert.deepEqual(q.opt.overFace,{[k]:true})
  const palm=d.layers.findIndex(l=>l.key===k+'Hand')
  const face=Math.max(...d.layers.map((l,i)=>['hair','jaw','nose','mouth-lips','mouth'].includes(l.key)?i:-1))
  assert.ok(face>0&&palm>face,id+' '+k)
  const lowered=apply(id,q,{[k]:{pin:false,upper:90,lower:90}})
  assert.equal(lowered.opt.overFace,undefined)
  assert.equal(lowered.u[k].pin,false)
  assert.deepEqual(q.opt.overFace,{[k]:true})
 }
})
test('explicit far arm depth and untouched pins are retained',()=>{
 const p=api.neutral('ivan',0)
 p.u.ra.layer='under'
 p.opt.layers={ra:'back'}
 const q=apply('ivan',p,{ra:{to:'ear'},la:{to:'temple'}})
 assert.deepEqual(q.opt.overFace,{la:true})
 const r=apply('ivan',q,{la:{to:'belt'}})
 assert.equal(r.opt.overFace,undefined)
 assert.deepEqual(r.u.ra.aim,q.u.ra.aim)
})
test('simultaneous leg and hand anchors persist solver height and support points',()=>{
 for(const {id}of api.characters){
  const p=api.neutral(id,2),base=api.resolve(id,p)
  const floor=Math.max(...legs.map(k=>base.feet[k]!.low))
  const q=apply(id,p,{spine:{hip:5,waist:9},ra:{to:'ear'},rl:{plant:'sole'},ll:{plant:'toe',rock:65,flex:15,tip:5}})
  const d=api.resolve(id,q)
  close(d.solution.body.hip[1]-base.solution.body.hip[1],q.u.dy)
  for(const k of legs){
   close(d.feet[k]!.low,floor)
   point(d.feet[k]!.contacts[q.u[k].anchor],q.u[k].aim!)
  }
  intact(d,base)
 }
})
test('shoe changes and toe flex keep both soles and existing grips planted',()=>{
 for(const {id}of api.characters)for(const view of [0,2]){
  const n=api.neutral(id,view)
  const p=apply(id,n,{ra:{to:'ear'},la:{to:'chest'},ll:{plant:'sole'},rl:{plant:'sole'}})
  const floor=p.u.ll.aim![1]
  const q=apply(id,p,{ll:{flex:51},rl:{shoe:'court'}})
  const d=api.resolve(id,q)
  for(const k of legs){
   close(d.feet[k]!.low,floor)
   point(q.u[k].aim!,p.u[k].aim!)
  }
  for(const k of arms)point(d.hands[k]!.socket,p.u[k].aim!)
  intact(d,api.resolve(id,n))
 }
})
test('normalized foot targets address the chosen shoe contact',()=>{
 const n=api.neutral('emil',6)
 for(const [index,plant]of (['ankle','sole','heel','toe'] as const).entries()){
  const q=apply('emil',n,{rl:{plant,to:[.61,.8],roll:-4}})
  assert.equal(q.u.rl.anchor,index)
  const d=api.resolve('emil',q)
  point(d.feet.rl!.contacts[index],[.61*854,.8*1012])
  close(d.solution.limbs.rl.thetaEnd,-4)
 }
})
