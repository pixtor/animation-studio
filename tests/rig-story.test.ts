import test from 'node:test'
import assert from 'node:assert/strict'
import {project} from '../src/core/model'
import {validate} from '../src/core/validation'
import {buildScene} from '../src/rig/storyboard'
import type {Beat, StoryPlan} from '../src/rig/storyboard'
import {localPlan} from '../src/rig/local-plan.mjs'
import {characters,hand,props,resolve} from '../src/rig'
import dict from '../src/rig/plan.json'
import {places} from '../src/rig/catalog'

test('dictionary uses the actual cast, usable sets and gestures with all items',()=>{
 assert.deepEqual(characters.map(p=>p.id).sort(),Object.keys(dict.actors).sort())
 assert.deepEqual(props,dict.objects)
 assert.deepEqual(Object.keys(dict.locations).sort(),Object.keys(places).filter(k=>places[k].usable).sort())
})
test('a silent multi-actor scenario compiles to editable frames at any common frame rate',()=>{
 const cast:StoryPlan['cast']=['timur','emil','ivan']
 const data=localPlan({cast,prompt:'На пляже Тимур держит кокос и говорит «Твой лёд ещё не растаял?» Эмиль показывает стакан и кивает. Иван берёт мяч.'})
 assert.equal(data.location,'shore-beach')
 assert.deepEqual(data.beats.filter(b=>b.action==='hold').map(b=>b.prop),[8,9,25])
 for(const fps of [6,12,24,30,60]){
  const format=fps===12?'9:16':'16:9'
  const scene=buildScene({...data,cast,provider:'local'},{fps,format,summer:['emil','timur']})
  const frames=scene.frames
  assert.ok(frames.length>4)
  assert.equal(frames.reduce((t,f)=>t+f.ticks,0),Math.round(data.beats.reduce((t,b)=>t+b.seconds,0)*fps))
  assert.equal(new Set(frames.map(f=>f.id)).size,frames.length)
  const mouths=new Set<number>()
  for(const frame of frames){
   assert.ok(frame.ticks>0)
   const actors=frame.layers.filter(l=>l.kind==='actor')
   assert.equal(actors.length,3)
   for(const [index,actor]of actors.entries()){
    assert.equal(actor.id,frames[0].layers[index].id)
    assert.equal(actor.character,cast[index])
    assert.ok(actor.rig)
    if(index!==2)assert.equal(actor.rig.outfit,'resort')
   }
   if(frame.layers.some(l=>l.kind==='text'))mouths.add(actors[0].rig!.q.mouth)
  }
  assert.ok(mouths.size>=2)
  const z=frames.at(-1)!.layers[2]
  assert.ok(z.kind==='actor'&&z.rig)
  assert.ok(['ra','la'].some(k=>hand('ivan',z.rig!,k as 'ra'|'la').prop===25))
  const doc=validate(JSON.parse(JSON.stringify({...project('Море',format,fps),scenes:[scene]})))
  assert.equal(doc.scenes[0].frames.length,frames.length)
 }
})
test('the full vocabulary creates real poses and legal importable files',()=>{
 const cast:StoryPlan['cast']=['emil']
 const beats=(Object.keys(dict.actions) as Beat['action'][]).map(action=>({actor:cast[0],action,seconds:.51,prop:action==='hold'?39:undefined,text:action==='speak'?'Тест':undefined}))
 for(let i=0;i<beats.length;i+=10){
  const scene=buildScene({cast,provider:'local',title:'Тест',location:'park-bench',beats:beats.slice(i,i+10)},{format:'9:16',fps:12,summer:cast})
  assert.equal(scene.frames.reduce((t,k)=>t+k.ticks,0),Math.round(Math.min(beats.length-i,10)*.51*12))
  for(const frame of scene.frames){
   const hero=frame.layers[0]
   assert.ok(hero.kind==='actor'&&hero.rig)
   assert.ok(resolve(hero.character,hero.rig).layers.length>6)
  }
  validate(JSON.parse(JSON.stringify({...project('Кадры','9:16',12),scenes:[scene]})))
 }
})
test('animated seats stay attached while the selected actor talks and is released on stand',()=>{
 const cast:StoryPlan['cast']=['ilya','ivan']
 const data=localPlan({cast,prompt:'Илья садится на скамейку. Иван машет ему. Илья говорит «Присаживайся!» Иван садится и смеётся. Илья встаёт.'})
 assert.equal(data.location,'park-bench')
 const scene=buildScene({...data,cast,provider:'local'},{format:'9:16',fps:12})
 assert.ok(scene.frames.some(f=>f.layers[0].kind==='actor'&&f.layers[0].dock&&f.layers.some(l=>l.kind==='text')))
 const [a,b]=scene.frames.at(-1)!.layers
 assert.ok(a.kind==='actor'&&!a.dock&&b.kind==='actor'&&b.dock)
 const both=scene.frames.find(f=>f.layers.every(l=>l.kind==='actor'&&l.dock))
 assert.ok(both&&both.layers[0].kind==='actor'&&both.layers[1].kind==='actor'&&both.layers[0].dock!.id!==both.layers[1].dock!.id)
 validate(JSON.parse(JSON.stringify({...project('Скамейка','9:16',12),scenes:[scene]})))
})
