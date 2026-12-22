import test from 'node:test'
import assert from 'node:assert/strict'
import {characters,mixPose,neutral,resolve,setFoot,shoes} from '../src/rig'
import type {CharacterId,RigPoint,RigPose,RigRender} from '../src/rig'
import {pushup,pushupSource} from '../src/rig/choreo/pushup'
import {castActor,frame,makeBackground,project} from '../src/core/model'
import {validate} from '../src/core/validation'
import {transferPose} from '../src/core/restRig'

const arms=['ra','la'] as const
const legs=['rl','ll'] as const
const anchors={ra:[110,661],la:[428,698],rl:[616,384],ll:[722,450]} satisfies Record<string,RigPoint>
const length=(a:RigPoint,b:RigPoint)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function fixed(actual:RigPoint,expected:RigPoint){
 assert.ok(length(actual,expected)<.01,actual+' moved from '+expected)
}

function render(id:CharacterId,p:RigPose,rest:RigRender){
 const d=resolve(id,p),keys=d.layers.map(l=>l.key)
 assert.equal(p.view,3)
 assert.equal(p.q.turn,2)
 assert.equal(p.u.view,3)
 assert.deepEqual(d.solution.alerts,[])
 for(const k of [...arms,...legs]){
  const b=d.solution.limbs[k],ref=rest.solution.limbs[k]
  assert.equal(p.u[k].pin,true)
  fixed(p.u[k].aim!,anchors[k])
  fixed(b.support,anchors[k])
  assert.ok(b.drift<.01,id+' '+k+' drift '+b.drift)
  assert.ok(length(b.s,b.e)<=length(ref.s,ref.e)+.015,id+' '+k+' upper')
  assert.ok(length(b.e,b.w)<=length(ref.e,ref.w)+.015,id+' '+k+' lower')
 }
 for(const k of arms){
  const hand=d.hands[k]!
  assert.equal(hand.q.v,k==='la'?8:2)
  assert.equal(hand.q.p,'Ладонь')
  assert.equal(hand.q.flat,true)
  fixed(hand.socket,anchors[k])
 }
 for(const k of legs){
  const foot=d.feet[k]!
  assert.ok(foot.key.startsWith(k==='ll'?'Упор ¾ · ближняя':'Упор ¾ · дальняя'))
  fixed(foot.contacts[3],anchors[k])
  assert.ok(Math.abs(foot.low-anchors[k][1])<.01)
 }
 assert.ok(keys.indexOf('raHand')>=0&&keys.indexOf('raHand')<keys.indexOf('laHand'))
 assert.ok(keys.indexOf('jaw')>keys.indexOf('raHand'))
 assert.ok(d.solution.limbs.la.s[0]>d.solution.limbs.ra.s[0])
 assert.ok(d.solution.limbs.la.s[1]>d.solution.limbs.ra.s[1])
 for(const layer of d.layers)for(const path of layer.paths)assert.doesNotMatch(path.d,/NaN|Infinity|undefined/)
 return d
}

test('push-up keeps four fixed contacts through nine phases and interpolated frames for every actor',()=>{
 for(const {id} of characters){
  const rest=resolve(id,neutral(id,3)),top=pushup(id,0),low=pushup(id,1)
  for(const direct of [true,false]){
   let first:RigRender|undefined,previous:RigRender|undefined
   for(let i=0;i<=16;i++){
    const p=direct?pushup(id,i/16):mixPose(id,top,low,i/16)
    const d=render(id,p,rest)
    first??=d
    if(previous){
     for(const k of arms)assert.ok(d.solution.limbs[k].s[1]>previous.solution.limbs[k].s[1],id+' '+k+' shoulder')
     assert.ok(d.solution.body.hip[1]>previous.solution.body.hip[1],id+' hip')
    }
    previous=d
   }
   assert.ok(previous!.solution.limbs.la.s[1]-first!.solution.limbs.la.s[1]>70,id+' shallow push-up')
   assert.ok(previous!.solution.body.head[1]<anchors.ra[1]-60,id+' head too low')
  }
 }
})

test('shoes and summer outfits retain the toe pins and the actual sole touches the mat',()=>{
 for(const {id} of characters){
  const rest=resolve(id,neutral(id,3))
  const outfits:RigPose['outfit'][]=['classic']
  if(id==='emil'||id==='timur')outfits.push('resort')
  for(const outfit of outfits)for(const t of [0,.5,1]){
   const p={...pushup(id,t),outfit}
   const original=render(id,p,rest)
   assert.equal(p.opt.pushupDepth,t)
   if(id==='emil'&&outfit==='resort'){
    const metal=original.layers.filter(l=>l.key==='emrNecklace'||l.key==='emrPendant')
    assert.deepEqual(metal.map(l=>l.key),['emrNecklace','emrPendant'])
    assert.ok(original.layers.every(l=>l.key!=='pendant'))
   }
   for(const {id:model} of shoes(id,outfit)){
    const q=setFoot(id,p,'both',{model,keepFloor:false})
    render(id,q,rest)
   }
  }
 }
})

test('the mat, face and pendant are stable across save and reload',()=>{
 const doc=project('Коврик','9:16',12,false),scene=doc.scenes[0]
 scene.frames=[]
 for(const {id} of characters)for(const t of [0,.5,1]){
  const p=pushup(id,t)
  scene.frames.push(frame(makeBackground(),[castActor('9:16',id,p)]))
 }
 const restored=validate(JSON.parse(JSON.stringify(doc)))
 for(const f of restored.scenes[0].frames){
  const actor=f.layers[0]
  assert.ok(actor.kind==='actor'&&actor.rig&&actor.character)
  assert.equal(typeof actor.rig.opt.pushupDepth,'number')
  const id=actor.character,d=render(id,actor.rig,resolve(id,neutral(id,3)))
  if(id==='emil'){
   assert.equal(d.layers.filter(l=>l.key==='pendant').length,1)
   const keys=d.layers.map(l=>l.key)
   assert.ok(keys.indexOf('pendant')<keys.indexOf('jaw'))
  }
 }
})

test('out-of-range input and edits to one copy do not spoil another keyframe',()=>{
 const top=pushup('emil',0),low=pushup('emil',1)
 assert.deepEqual(pushup('emil',-1),top)
 assert.deepEqual(pushup('emil',2),low)
 assert.deepEqual(pushup('emil',NaN),top)
 assert.equal(top.q.blinkL,0)
 assert.equal(low.q.blinkL,100)
 const edited=pushup('emil',1)
 edited.u.la.aim![0]=0
 edited.u.ll.aim![1]=0
 edited.q.turn=5
 edited.opt.front={}
 assert.deepEqual(pushup('emil',1),low)
})

test('a cast change restores fractional and interpolated push-ups after saving, including subdivided tweens',()=>{
 const source='alpha-andrey'
 const cases=[
  (id:CharacterId)=>pushup(id,.912),
  (id:CharacterId)=>mixPose(id,pushup(id,0),pushup(id,1),.953),
  (id:CharacterId)=>mixPose(id,pushup(id,0),mixPose(id,pushup(id,0),pushup(id,1),.71),.684),
  (id:CharacterId)=>mixPose(id,
   mixPose(id,pushup(id,.12),pushup(id,1),.29),
   mixPose(id,pushup(id,0),pushup(id,.61),.65),.68)
 ]
 const doc=project('Коврик','9:16',12,false)
 doc.scenes[0].frames=cases.map(make=>{
  const p=make(source)
  p.q.gazeX=17
  const actor=castActor('9:16',source,p)
  actor.set='press'
  actor.index=Math.round(Number(p.opt.pushupDepth)*8)
  return frame(makeBackground(),[actor])
 })
 const frames=validate(JSON.parse(JSON.stringify(doc))).scenes[0].frames
 for(const [i,f] of frames.entries()){
  const actor=f.layers[0]
  assert.ok(actor.kind==='actor'&&actor.rig)
  for(const {id} of characters){
   const expected=cases[i](id)
   assert.deepEqual(pushupSource(id,actor.rig),expected)
   const result=transferPose(actor,id,actor.rig)
   assert.equal(result.q.gazeX,17)
   const out=render(id,result,resolve(id,neutral(id,3))),ref=resolve(id,expected)
   for(const k of [...arms,...legs])for(const point of ['s','e','w'] as const){
    fixed(out.solution.limbs[k][point],ref.solution.limbs[k][point])
   }
  }
 }
})
