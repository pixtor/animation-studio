import test from 'node:test'
import assert from 'node:assert/strict'
import {produce} from 'immer'
import * as rig from '../src/rig'
import type {CharacterId,RigPose} from '../src/rig'
import {frame,castActor,layerText,project,tickCount,uid} from '../src/core/model'
import type {Actor,Frame} from '../src/core/model'
import {replaceActor,turnBody} from '../src/core/puppets'
import {validate} from '../src/core/validation'
import {buildScene} from '../src/rig/storyboard'
import type {StoryPlan,Beat} from '../src/rig/storyboard'
import {compileMotion} from '../src/rig/choreo/playMotion'
import {activeTracks,lane,trackIssue,trackLimit,motions,tracks} from '../src/rig/choreo/motions.mjs'
import type {MotionTrack} from '../src/rig/choreo/motions.mjs'
import {movementSpan,previewMotion} from '../src/rig/choreo/editMotion'
import {pairedSigns,greeting} from '../src/rig/choreo/localMotion.mjs'
import {localPlan} from '../src/rig/local-plan.mjs'
import {knownPlan,recastPlan} from '../src/rig/choreo/client'
const format='16:9'
const stage={format,fps:12} as const
const id='emil'
const point=(p:RigPose,at=.5,list:MotionTrack[]=[{motion:'raise'}],actor:CharacterId=id)=>compileMotion(actor,list)?.sample(p,at)??p
const role=(f:Frame,index=0)=>f.layers.filter((l):l is Actor=>l.kind==='actor')[index]
const holdStill=():MotionTrack[]=>[{motion:'wave',side:'right'},{motion:'peace',side:'right',start:.09,end:.91},{motion:'blink',start:.25,end:.84},{motion:'tilt',side:'left'}]
const opt=(actor:Actor,end=0,list=holdStill())=>({actor,start:0,end,id:uid(),tracks:list,duration:2,fps:12})
const build=(...beats:Beat[])=>buildScene({title:'Движение',provider:'local',cast:[id],location:'park-walk',beats},stage)
const doc=(frames:Frame[])=>{
 const d=project()
 d.scenes[0].frames=frames
 return d
}
const roundTrip=(frames:Frame[])=>validate(JSON.parse(JSON.stringify(doc(frames)))).scenes[0].frames

test('all motions are shared by all characters and directions, support stays fixed in a squat',()=>{
 assert.equal(motions.length,200)
 assert.equal(new Set(motions.map(t=>t.group)).size,10)
 assert.equal(new Set(motions.map(t=>t.id)).size,motions.length)
 assert.equal(new Set(motions.map(t=>t.name)).size,motions.length)
 assert.equal(new Set(motions.map(t=>t.channel)).size,8)
 for(const {id:actor} of rig.characters)for(let view=0;view<8;view++){
  const p=rig.neutral(actor,view),side=view>0&&view<4?'left':'right'
  const original=structuredClone(p)
  for(const motion of motions){
   const sample=compileMotion(actor,[{motion:motion.id,side}])!
   const first=sample.sample(p,0)
   if(motion.prop)assert.equal(rig.hand(actor,first,side==='left'?'la':'ra').prop,motion.prop)
   else assert.deepEqual(first,p)
   assert.deepEqual(sample.sample(p,1),first)
   const q=sample.sample(p,motion.id==='shake'||motion.id==='sway'?.25:.5)
   const name=actor+' / '+view+' / '+motion.id
   assert.equal(q.view,view,name)
   assert.notDeepEqual(q,p,name)
   const solved=rig.kinematics(actor,q)
   for(const limb of Object.values(solved.limbs)){
    assert.ok(limb.w.every(Number.isFinite)&&limb.e.every(Number.isFinite),name)
    assert.ok(limb.drift<.003,name)
   }
   if(motion.id==='squat'){
    const base=rig.resolve(actor,p),down=rig.resolve(actor,q)
    assert.ok(down.solution.body.hip[1]>base.solution.body.hip[1]+50)
    for(const k of ['ll','rl'] as const){
     assert.ok(Math.abs(base.feet[k]!.low-down.feet[k]!.low)<.01,name)
     const [a,b]=[base.solution.limbs[k].w,down.solution.limbs[k].w]
     assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<.001,name)
    }
   }
   if(motion.digits)assert.equal(rig.hand(actor,q,side==='left'?'la':'ra').b.length,5)
  }
  assert.deepEqual(p,original)
 }
})

test('one timeline admits distinct sides and channels, rejects unsafe or overlapping clips',()=>{
 const list:MotionTrack[]=[{motion:'wave',end:.5},{motion:'chest',start:.5},{motion:'fist'},{motion:'wave',side:'left'},{motion:'palm',side:'left'},{motion:'blink'},{motion:'glance'}]
 assert.ok(tracks.safeParse(list).success)
 assert.equal(lane(list[0]),'arm.right')
 assert.equal(lane(list[4]),'hand.left')
 assert.match(trackIssue([...list,{motion:'raise'}]),/Правая рука/)
 assert.ok(tracks.safeParse([...list,{motion:'raise',muted:true}]).success)
 assert.deepEqual(activeTracks({tracks:[...list,{motion:'present',muted:true}]}),list)
 for(const bad of [{motion:'unknown'},{motion:'wave',script:'x'},{motion:'wave',side:'near'},{motion:'palm',repeat:0},{motion:'sway',repeat:9},{motion:'reach',start:.2,end:.2},{motion:'lean',strength:0},{motion:'ok',end:1.5}]){
   assert.equal(tracks.safeParse([bad]).success,false)
 }
 assert.ok(!tracks.safeParse(Array(trackLimit+1).fill({motion:'wave',muted:true})).success)
 assert.throws(()=>compileMotion('emil',[{motion:'wave'},{motion:'salute'}]),/пересекаются/)
})

test('a prop reserves a single grip, respects manual objects and releases the hand on the next cut',()=>{
 const p=rig.neutral(id,7)
 for(const motion of ['wave','fist'] as const){
   assert.ok(trackIssue([{motion:'micSpeak'},{motion}]))
   assert.equal(trackIssue([{motion:'micSpeak'},{motion,side:'left'}]),'')
   assert.equal(trackIssue([{motion:'micSpeak',muted:true},{motion}]),'')
 }
 const set:MotionTrack[]=[{motion:'phoneCall',start:.1,end:.3,hold:true},{motion:'micSpeak',start:.5,end:.6,hold:true},{motion:'peace',start:.8}]
 const sample=compileMotion(id,set)!
 for(const [at,item] of [[0,0],[.1,10],[.4,10],[.5,18],[.79,18],[.8,0],[1,0]]){
   const a=sample.sample(p,at)
   assert.equal(rig.hand(id,a,'ra').prop,item)
   assert.deepEqual(a,point(p,at,set.slice().reverse()))
 }
 const mug=rig.setHand(id,p,'ra',{prop:3,v:4}),notes:string[]=[]
 const wrong=compileMotion(id,[{motion:'bottleSip'}],notes)!
 assert.deepEqual(wrong.sample(mug,.5),mug)
 assert.match(notes.join(),/кисть занята/)
 const repeat=compileMotion(id,[{motion:'mugToast',repeat:2}])!
 for(const t of [0,.5,1])assert.deepEqual(repeat.sample(mug,t),mug)
 assert.notDeepEqual(repeat.sample(mug,.25),mug)
 const a=castActor(format,id,p)
 const saved=roundTrip(previewMotion([frame(undefined,[a])],opt(a,0,[{motion:'bottleSip'}])).frames)
 for(const f of saved)assert.equal(rig.hand(id,role(f).rig!,'ra').prop,4)
 const muted=previewMotion(saved,opt(role(saved[10]),23,[{motion:'bottleSip',muted:true}]))
 for(const f of muted.frames)assert.deepEqual(role(f).rig!.u,p.u)
 const make=(hold:boolean)=>build(
  {actor:id,action:'pose',seconds:1,tracks:[{motion:'micSpeak',hold},{motion:'peace',side:'left',hold:true}]},
  {actor:id,action:'pose',seconds:1}
 )
 for(const hold of [true,false]){
   const scene=make(hold)
   assert.equal(rig.hand(id,role(scene.frames[11]).rig!,'ra').prop,18)
   const next=role(scene.frames.at(-1)!).rig!
   assert.equal(rig.hand(id,next,'ra').prop,hold?18:0)
   assert.equal(rig.hand(id,next,'la').p,'2')
 }
})

test('right hand, left hand, pose and facial channels survive independent mutes, holds and repeats',()=>{
 const p=rig.neutral('emil',7)
 const list:MotionTrack[]=[...holdStill(),{motion:'fist',side:'left'},{motion:'chest',side:'left'},{motion:'smile'},{motion:'glance'},{motion:'browLift'},{motion:'squat'}]
 const full=point(p,.5,list)
 assert.deepEqual(point(p,.5,list.slice().reverse()),full)
 const off=point(p,.5,list.map(t=>({...t,muted:t.motion==='wave'})))
 assert.deepEqual(off.u.ra,p.u.ra)
 assert.deepEqual(off.u.la,full.u.la)
 assert.deepEqual(off.u.fingers,full.u.fingers)
 assert.deepEqual(off.u.ll,full.u.ll)
 assert.deepEqual(off.q,full.q)
 assert.ok(full.q.smile>60&&full.q.browL>50&&full.q.blinkL>80&&full.q.gazeX>50)
 assert.ok(full.q.roll<0)
 const sequence:MotionTrack[]=[{motion:'reach',start:.2,end:.65,hold:true}]
 assert.deepEqual(point(p,.1,sequence),p)
 assert.deepEqual(point(p,.5,sequence),point(p,1,sequence))
 const loop:MotionTrack[]=[{motion:'fist',repeat:2}]
 assert.deepEqual(point(p,.25,loop),point(p,.75,loop))
 assert.deepEqual(point(p,.5,loop),p)
 assert.equal(compileMotion(id,[{motion:'wave',muted:true}]),undefined)
 const phases=Array.from({length:50},(_,i)=>rig.hand(id,point(p,i/49,[{motion:'fingerPlay'}]),'ra'))
 assert.ok(new Set(phases.map(h=>h.b.join(','))).size>10)
 assert.ok(phases.some(h=>h.b[0]<10&&h.b[3]<10&&h.b[1]>90))
})

test('locked grips, two-hand exercise and spoken articulation take precedence',()=>{
 const base=rig.neutral(id,0)
 const notes:string[]=[]
 const grip=rig.grip(id,base,'ra',4)
 const x=compileMotion(id,[{motion:'peace'}],notes)!.sample(grip,.5)
 assert.deepEqual(rig.hand(id,x,'ra'),rig.hand(id,grip,'ra'))
 assert.match(notes.join(' '),/кисть занята/)
 for(const kind of ['rail','bar'] as const){
  const pair=rig.pair(id,base,kind,45,true)
  const next=compileMotion(id,[{motion:'wave'},{motion:'march'},{motion:'sway'},{motion:'blink'}],notes)!.sample(pair,.5)
  assert.deepEqual(next.u,pair.u)
  assert.ok(next.q.blinkL>90)
 }
 const fixed=rig.setPin(id,base,'la',true)
 assert.deepEqual(point(fixed,.5,[{motion:'wave',side:'left'}]),fixed)
 const text:Beat={actor:'emil',action:'pose',seconds:2,text:'Сейчас покажу!'}
 const plain=build(text),both=build({...text,tracks:[{motion:'gasp'},{motion:'wave'}]})
 assert.equal(both.frames.length,plain.frames.length)
 for(const [i,f] of both.frames.entries())assert.deepEqual(role(f).rig!.q,role(plain.frames[i]).rig!.q)
 assert.ok(both.frames.some((f,i)=>role(f).rig!.u.ra.swing!==role(plain.frames[i]).rig!.u.ra.swing))
})

test('selection retains time, frame IDs, transforms, text, bystanders and locked drawings',()=>{
 const a=castActor(format),b=castActor(format,'ilya'),text=layerText(format,'text')
 const frames=Array.from({length:15},(_,i)=>{
   const p={...a,rig:rig.cycle(id,'walk',1)[i%8],x:100+i*44,locked:i===3}
   const f=frame(undefined,i===6?[b,text]:[p,b,text])
   f.ticks=i%5+1
   return f
 })
 const old=structuredClone(frames)
 const result=previewMotion(frames,opt(a,14))
 assert.equal(result.error,undefined)
 assert.equal(result.skipped,2)
 assert.equal(result.frames.length,frames.length)
 assert.deepEqual(result.frames.map(f=>[f.id,f.ticks,f.bg]),frames.map(f=>[f.id,f.ticks,f.bg]))
 assert.equal(result.frames[3],frames[3])
 assert.equal(result.frames[6],frames[6])
 assert.deepEqual(old,frames)
 assert.equal(result.steps[1],1/(45-5))
 for(const [i,f]of result.frames.entries()){
  assert.equal(f.layers.at(-1),text)
  assert.equal(f.layers.at(-2),b)
  assert.equal(role(f).x,role(frames[i]).x)
  assert.deepEqual(role(f).rig!.u.rl,role(frames[i]).rig!.u.rl)
 }
 const saved=roundTrip(result.frames)
 assert.ok(saved.length===15)
 assert.ok(role(saved[4]).movement)
})

test('a saved clip can be reopened, muted, edited and flattened without cumulative offsets',()=>{
 const a=castActor(format),source=frame(undefined,[a])
 const first=previewMotion([source],opt(a))
 assert.equal(first.frames.length,24)
 assert.equal(first.frames[0].id,source.id)
 assert.equal(new Set(first.frames.map(f=>f.id)).size,24)
 const loaded=roundTrip(first.frames)
 const actor=role(loaded[10])
 assert.deepEqual(movementSpan(loaded,10,actor),{start:0,end:23})
 const unchanged=previewMotion(loaded,opt(actor,23))
 assert.equal(unchanged.changed,0)
 const saved=roundTrip(unchanged.frames)
 role(saved[8]).rig!.q.browL=27
 const one=previewMotion(saved,opt(role(saved[10]),23,[{motion:'wave'}]))
 assert.equal(role(one.frames[8]).rig!.q.browL,27)
 assert.equal(role(one.frames[8]).rig!.q.roll,0)
 assert.deepEqual(role(one.frames[9]).rig!.u.ra,role(saved[9]).rig!.u.ra)
 assert.equal(role(one.frames[9]).rig!.u.fingers,undefined)
 const reset=previewMotion(one.frames,opt(role(one.frames[10]),23,[]))
 for(const [i,f] of reset.frames.entries()){
   assert.equal(role(f).movement,undefined)
   assert.deepEqual(role(f).rig!.u,a.rig!.u)
   assert.equal(role(f).rig!.q.browL,i===8?27:0)
 }
 const bake=previewMotion(loaded,{...opt(actor,23),flatten:true})
 assert.deepEqual(role(bake.frames[11]).rig,role(loaded[11]).rig)
 assert.equal(role(bake.frames[11]).movement,undefined)
 const part=previewMotion(loaded,{...opt(actor,18,[{motion:'lean'}]),start:3})
 assert.equal(part.existing,false)
 assert.deepEqual(role(part.frames[5]).rig!.u.ra,role(loaded[8]).rig!.u.ra)
 const invalid=structuredClone(loaded)
 role(invalid[3]).movement!.tracks[0].end=2
 assert.throws(()=>roundTrip(invalid))
})

test('a saved wrist with cross-engine rounding stays on its original path and keeps manual edits',()=>{
 const a=castActor(format,'ilya',rig.action('ilya',rig.neutral('ilya',1),'sit',1))
 const list:MotionTrack[]=[{motion:'tableBeat',side:'left',start:.18,end:.92},{motion:'point',side:'left'}]
 const saved=roundTrip(previewMotion([frame(undefined,[a])],opt(a,0,list)).frames)
 const original=role(saved[13])
 const expected=produce(original,layer=>replaceActor(layer,'ivan'))
 const live=structuredClone(saved)
 const edited=role(live[13])
 edited.rig!.u.la.fold+=1.2e-13
 edited.rig!.u.fingers!.la!.j[0][0]+=1e-12
 const check=previewMotion(live,opt(edited,23,list))
 assert.equal(check.changed,0)
 assert.deepEqual(role(check.frames[13]).movement!.base,original.movement!.base)
 const next=produce(edited,layer=>replaceActor(layer,'ivan'))
 assert.deepEqual(next,expected)
 edited.rig!.q.browL+=.01
 const muted=previewMotion(live,opt(edited,23,[]))
 assert.equal(role(muted.frames[13]).rig!.u.la.fold,original.movement!.base.u.la.fold)
 assert.equal(role(muted.frames[13]).rig!.q.browL,edited.rig!.q.browL)
})

test('custom finger bends and gestures outside the active arm are kept on rebuild',()=>{
 const a=castActor(format),f=frame(undefined,[a])
 const work=previewMotion([f],opt(a))
 const saved=roundTrip(work.frames)
 const edit=role(saved[11])
 edit.rig=rig.setHand(id,edit.rig!,'la',{p:'2',v:5})
 edit.rig=rig.setHand(id,edit.rig,'ra',{p:'Лайк',v:2,b:[64,77,91,67,0]})
 const rebuilt=previewMotion(saved,opt(edit,23,[{motion:'wave'}]))
 const check=role(roundTrip(rebuilt.frames)[11])
 assert.deepEqual(check.rig!.u.fingers,edit.rig.u.fingers)
 assert.equal(rig.hand(id,check.rig!,'ra').b[0],64)
})

test('retargeting a saved animation solves the pose on each actor and a turn keeps the edited hand',()=>{
 const a=castActor(format,'emil',rig.neutral(id,7))
 const list:MotionTrack[]=[{motion:'salute'},{motion:'peace'}]
 const clip=previewMotion([frame(undefined,[a])],opt(a,0,list))
 const source=role(clip.frames[11])
 for(const {id:target} of rig.characters){
  const next=produce(source,a=>replaceActor(a,target))
  assert.equal(next.movement?.actor,target)
  assert.deepEqual(next.movement!.tracks,list)
  const expected=point(next.movement!.base,next.movement!.at,list,target)
  assert.deepEqual(next.rig!.u.ra,expected.u.ra)
  assert.deepEqual(next.rig!.u.fingers,expected.u.fingers)
  const turn=produce(next,a=>turnBody(a,0))
  assert.equal(turn.rig!.view,0)
  assert.equal(turn.movement!.base.view,0)
  assert.equal(rig.hand(target,turn.rig!,'ra').p,'2')
  roundTrip([frame(undefined,[turn])])
 }
})

test('offline directing handles a duet, a gesture over a walk and a line quoted as dialogue',()=>{
 const cast:CharacterId[]=['emil','ilya']
 const local=localPlan({cast,prompt:'Эмиль с Ильей стоят лицом друг к другу и делают распальцовки'})
 const p:StoryPlan={provider:'local',cast,...local}
 const f=p.beats[0],g=f.parallel![0]
 assert.equal(f.view,7);assert.equal(g.view,1)
 assert.equal(lane(f.tracks![1]),'hand.right')
 assert.equal(lane(g.tracks![1]),'hand.left')
 assert.notEqual(f.tracks![1].start,g.tracks![1].start)
 const scene=buildScene(p,stage)
 const restored=knownPlan(scene.story?.plan)
 assert.deepEqual(restored,p)
 assert.equal(scene.frames.length,42)
 const one=role(scene.frames[17])
 assert.ok(one.movement?.tracks.length)
 const plan=recastPlan(p,'emil','ivan')
 assert.deepEqual(plan.beats[0].tracks,f.tracks)
 const restaged=buildScene(plan,stage)
 assert.equal(role(restaged.frames[8]).movement?.actor,'ivan')
 const line=localPlan({cast:['emil'],prompt:'Эмиль говорит «Я покажу тебе распальцовки»'})
 assert.equal(line.beats.length,1)
 assert.equal(line.beats[0].action,'speak')
 assert.equal(line.beats[0].tracks,undefined)
 const walking=localPlan({cast:['emil'],prompt:'Эмиль идёт, машет левой рукой, улыбается и моргает'})
 assert.equal(walking.beats[0].action,'walk')
 assert.deepEqual(new Set(walking.beats[0].tracks!.map(lane)),new Set(['arm.left','hand.left','mouth','blink']))
})

test('demonstration boards save with both track sets and never leak a previous clip into the next beat',()=>{
 const cast:CharacterId[]=['emil','ilya']
 for(const board of [greeting(),pairedSigns(cast)]){
  const b:StoryPlan={...board,provider:'local',cast:board.beats[0].parallel?cast:['emil']}
  b.beats.push({actor:id,action:'idle',seconds:1})
  const scene=buildScene(b,stage)
  assert.ok(scene.story)
  assert.equal(tickCount(scene),Math.round((board.beats[0].seconds+1)*12))
  assert.ok(role(scene.frames[2]).movement)
  assert.equal(role(scene.frames.at(-1)!).movement,undefined)
  const original=project()
  original.scenes=[scene]
  const saved=validate(JSON.parse(JSON.stringify(original)))
  assert.deepEqual(saved.scenes[0].story!.plan,b)
  assert.deepEqual(role(saved.scenes[0].frames[2]).movement!.tracks,role(scene.frames[2]).movement!.tracks)
 }
})
