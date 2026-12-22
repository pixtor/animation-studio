import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createApi} from '../server/http.mjs'
import {makePerformance,parseDirection} from '../server/direction.mjs'
import {proModel} from '../server/direction.mjs'
import {bare,knownPlan,frameSummary,mentioned,recastPlan} from '../src/rig/choreo/client'
import {duet} from '../src/rig/choreo/duet'
import {buildScene,atOnce} from '../src/rig/storyboard'
import {castActor,frame,makeBackground,project,formats,layerText} from '../src/core/model'
import {validate} from '../src/core/validation'
import {hand,resolve,neutral,characters} from '../src/rig'
import {inspect} from '../tools/rig/rehearse'
import {localPlan} from '../src/rig/local-plan.mjs'
import {poseKey,checkScene,shotPlan} from '../src/rig/choreo/script.mjs'
import type {StoryPlan,Beat} from '../src/rig/storyboard'
import type {Format,Actor} from '../src/core/model'
const prompt='Эмиль с Ильей стоят лицом друг к другу и делают распальцовки'
const brief={provider:'deepseek',prompt,cast:['emil','ilya'],format:'16:9',mode:'scene'}
const production=duet('16:9')
const apiKey='only-used-in-the-motion-test'
const draft=bare(production)!
const outline={title:draft.title,location:draft.location,beats:[{actor:'emil',action:'pose',view:7,seconds:4,parallel:[{actor:'ilya',action:'pose',view:1}]}]}
const presets={title:'Привет!',location:'park-walk',beats:[{actor:'emil',action:'wave',seconds:1},{actor:'ilya',action:'wave',seconds:1}]}
const make=(value:unknown)=>Response.json({usage:{prompt_tokens:137,completion_tokens:173},choices:[{finish_reason:'stop',message:{content:JSON.stringify(value)}}]})
function mock(answers:unknown[]){
 const asked:any[]=[],sent:any[]=[]
 return {apiKey,asked,sent,notify:(s:unknown)=>sent.push(s),transport:async(url:string,opts:RequestInit)=>{
  assert.equal(url,'https://api.deepseek.com/chat/completions')
  assert.equal(opts.redirect,'error')
  const body=JSON.parse(String(opts.body))
  assert.doesNotMatch(JSON.stringify(body),/only-used-in-the-motion-test|data:image|<svg|\.env\.local/)
  assert.equal(body.model,proModel)
  assert.equal(body.thinking.type,'enabled')
  assert.equal(body.response_format.type,'json_object')
  asked.push({system:body.messages[0].content,input:JSON.parse(body.messages[1].content)})
  if(!answers.length)throw Error('Extra provider call')
  return make(answers.shift())
 }}
}
test('real rig rehearsal checks both actors and accepts 3 bounded passes through a stub',async()=>{
 const stub=mock([outline,draft,draft])
 const result=await makePerformance(brief,stub)
 assert.equal(stub.asked.length,3)
 assert.deepEqual(stub.sent.map(s=>s.stage??s.type),['direct','animate','simulate','draft','review'])
 assert.equal(result.stats.input,411)
 assert.equal(result.stats.output,519)
 assert.equal(result.stats.score,0)
 const [script,animation,review]=stub.asked
 assert.equal(script.input.request,prompt)
 assert.equal(animation.input.skeleton.refs.length,2)
 assert.equal(animation.input.skeleton.refs[1].actor,'ilya')
 assert.match(animation.system,/fingers/)
 assert.match(animation.system,/upper/)
 assert.ok(review.input.rehearsal.poses>18)
 assert.ok(review.input.rehearsal.checks[0].actors[0].ra.curl)
 assert.deepEqual(knownPlan(result.plan),production)
})
test('preset-only replies cannot masquerade as joint or finger animation, even on repair',async()=>{
 const s=mock([presets,presets,presets])
 await assert.rejects(makePerformance(brief,s),{status:502})
 assert.equal(s.asked.length,3)
 assert.match(s.asked[2].input.correction,/ключ|keys/iu)
 const invalid=structuredClone(draft)
 delete invalid.beats[0].parallel![0].keys
 invalid.beats[0].parallel![0].action='wave'
 const rescue=mock([outline,invalid,draft,presets])
 const result=await makePerformance(brief,rescue)
 assert.equal(result.stats.requests,4)
 assert.match(rescue.asked[2].input.correction,/ilya/)
 assert.deepEqual(result.plan,production)
 assert.ok(result.warnings.length)
})
test('strict scene schema, enumerated props, bounded angles and frame times',()=>{
 const first=draft.beats[0].keys![0]
 assert.ok(poseKey.safeParse(first).success)
 for(const cue of [
  {at:1.04},{at:1,hands:{left:{prop:42}}},{at:1,hands:{right:{fingers:{pinky:101}}}},
  {at:0,body:{ra:{to:'invented'}}},{at:0,face:{mouth:-2}},{at:0,body:{spine:{hip:200}}},
  {at:1,body:{la:{lower:NaN}}},{at:0,code:'unavailable'}
 ])assert.ok(!poseKey.safeParse(cue).success)
 for(const b of [
   {keys:[{at:.4},{at:.3}]},{keys:[{at:0},{at:0}]},{seconds:15},
   {parallel:[{actor:'emil',action:'wave'}]},{camera:[{at:0,zoom:10}]},
   {action:'hold'},{action:'speak'}
 ])assert.ok(!shotPlan.safeParse({...draft,beats:[{...draft.beats[0],...b}]}).success)
 assert.ok(checkScene({beats:Array(20).fill(draft.beats[0])},brief.cast))
 assert.ok(!knownPlan({...production,cast:['emil']}))
 assert.equal(mentioned(prompt).join(','),'emil,ilya')
 assert.deepEqual(mentioned('Альфа-Андрей и Андрей с Иваном. Потом приходит Эмиль.'),['alpha-andrey','andrey','ivan','emil'])
})
test('a project can be continued and a single actor posed without exposing art or other layers',async()=>{
 const bg=makeBackground('park-track'),a=castActor('1:1','ilya',neutral('ilya',7)),emil=castActor('1:1','emil')
 const line=layerText('1:1','subtitle')
 line.text='Private text outside the request'
 a.name='Private layer title'
 a.angle=-12
 a.flip=true
 const start=frame(bg,[emil,line,a])
 const snapshot=frameSummary(start,'1:1',['ilya'],a)
 const brief={mode:'pose',format:'1:1',cast:['ilya'],provider:'deepseek',location:'park-track',prompt:'Согни правую руку',snapshot}
 const one={title:'Жест',location:'park-walk',beats:[{actor:'ilya',action:'pose',seconds:1,keys:[{at:1,body:{ra:{upper:47,lower:-17}},hands:{right:{fingers:{middle:15}}}}]}]}
 const stub=mock([one,one,one])
 const result=await makePerformance(brief,stub)
 assert.equal(result.plan.location,'park-track')
 assert.equal(stub.asked[0].input.selected[0].flip,true)
 assert.equal(stub.asked[0].input.selected[0].angle,-12)
 assert.doesNotMatch(JSON.stringify(stub.asked.map(q=>q.input)),/Private|\.webp|data:/)
 const scene=buildScene(result.plan,{format:'1:1',fps:12,start})
 const [other,caption,end]=scene.frames.at(-1)!.layers
 assert.deepEqual(other,emil)
 assert.deepEqual(caption,line)
 assert.ok(end.kind==='actor'&&end.rig)
 assert.equal(end.id,a.id)
 assert.equal(end.angle,a.angle)
 assert.equal(end.flip,a.flip)
 assert.equal(hand('ilya',end.rig,'ra').b[1],15)
 assert.notDeepEqual(end.rig.u.ra,a.rig!.u.ra)
 assert.throws(()=>parseDirection({...brief,snapshot:undefined}))
 assert.throws(()=>parseDirection({...brief,snapshot:[{...snapshot[0],id:'emil'}]}))
 assert.throws(()=>parseDirection({...brief,mode:'scene'}))
 assert.throws(()=>parseDirection({...brief,cast:['emil','ilya']}))
})
test('a streamed request produces a real editable draft before the final rehearsal and no text leaks',async t=>{
 const stub=mock([outline,draft,draft])
 const service=createApi({},stub)
 service.listen(0,'127.0.0.1')
 await once(service,'listening')
 t.after(async()=>{service.close();service.closeAllConnections();await once(service,'close')})
 const addr=service.address()
 if(!addr||typeof addr==='string')throw Error('missing server')
 const send=(b:unknown)=>fetch('http://127.0.0.1:'+addr.port+'/api/director',{method:'POST',headers:{'X-Studio':'1','Content-Type':'application/json'},body:JSON.stringify(b)})
 const bad=await send({...brief,provider:'local'})
 assert.equal(bad.status,400)
 assert.equal(stub.asked.length,0)
 const response=await send(brief)
 assert.match(response.headers.get('Content-Type')!,/ndjson/)
 const txt=await response.text()
 assert.doesNotMatch(txt,/only-used-in-the-motion-test|system|prompt_tokens/)
 const events=txt.trim().split('\n').map(l=>JSON.parse(l))
 assert.deepEqual(events.map(s=>s.stage||s.type),['direct','animate','simulate','draft','review','complete'])
 assert.deepEqual(knownPlan(events.at(-1).plan),production)
})

test('the hands scene stays editable across every aspect ratio, preserving finger trajectories',()=>{
 for(const format of Object.keys(formats) as Format[]){
  const p=duet(format)
  const scene=buildScene(p,{format,fps:12})
  assert.equal(scene.frames.length,48)
  const end=validate(JSON.parse(JSON.stringify({...project('Пальцы',format,12),scenes:[scene]})))
  const frames=end.scenes[0].frames
  for(const [i,side] of (['ra','la'] as const).entries()){
   const heroes=frames.map(f=>f.layers[i] as Actor)
   assert.ok(heroes.every(a=>a.rig&&a.character===p.cast[i]))
   const states=heroes.map(a=>hand(a.character,a.rig!,side))
   for(let f=0;f<5;f++)assert.ok(new Set(states.map(h=>Math.round(h.b[f]))).size>=3,p.cast[i]+' '+f)
   assert.equal(heroes[0].rig!.view,i===0?7:1)
   assert.ok(Math.abs(heroes[0].scale-heroes.at(-1)!.scale)<.00001)
  }
  const metrics=inspect({cast:p.cast,format,mode:'scene',summer:[]},p)
  assert.equal(metrics.score,0,format+' '+metrics.notes.join(' '))
 }
})
test('overlaid joints keep gait and the underlying arm when the opposite digits change',()=>{
 const beat:Beat={actor:'timur',action:'walk',view:6,seconds:2}
 const p:StoryPlan={title:'Переход',location:'park-track',provider:'local',cast:['timur'],beats:[beat]}
 const options={format:'16:9' as const,fps:12}
 const orig=buildScene(p,options)
 const custom=buildScene({...p,beats:[{...beat,keys:[{at:0,hands:{right:{gesture:'Ладонь',fingers:{index:10}}}},{at:1,hands:{right:{fingers:{index:95}}}}]}]},options)
 for(const [i,f] of custom.frames.entries()){
  const a=f.layers[0] as Actor,b=orig.frames[i].layers[0] as Actor
  assert.deepEqual(a.motion,b.motion)
  assert.deepEqual(a.rig!.u.la,b.rig!.u.la)
  assert.deepEqual(a.rig!.u.rl,b.rig!.u.rl)
 }
 const lead=custom.frames.at(-1)!.layers[0] as Actor
 assert.equal(hand(lead.character,lead.rig!,'ra').b[0],95)
})
test('push-ups can be described, programmed and saved on every character',()=>{
 const cast=characters.map(c=>c.id)
 const seed=localPlan({prompt:'Эмиль отжимается',cast})
 assert.equal(seed.beats[0].action,'pushup')
 assert.equal(seed.location,'gym-weights')
 const [actor,...others]=cast
 const p:StoryPlan={...seed,cast,provider:'local',beats:[{actor,seconds:2,action:'pushup',parallel:others.map(actor=>({actor,action:'pushup'}))}]}
 assert.equal(atOnce(p.beats[0]).length,cast.length)
 const scene=buildScene(p,{fps:12,format:'16:9'})
 const doc=validate(JSON.parse(JSON.stringify({...project('Зал','16:9',12),scenes:[scene]})))
 for(const actor of doc.scenes[0].frames[12].layers){
  assert.ok(actor.kind==='actor'&&actor.rig)
  assert.equal(actor.set,'press')
  assert.equal(actor.index,8)
  const {solution}=resolve(actor.character,actor.rig)
  for(const k of ['ra','la','ll','rl'] as const)assert.ok(solution.limbs[k].drift<1,actor.character+' · '+k)
 }
})

test('Flash takes exactly one request and uses the same finger and limb vocabulary',async()=>{
 const b={...brief,quality:'flash',fps:24}
 const calls:any[]=[]
 const transport=async(_url:string,opts:RequestInit)=>{
  calls.push(JSON.parse(String(opts.body)))
  return make(draft)
 }
 const r=await makePerformance(b,{apiKey,transport})
 assert.equal(r.stats.quality,'flash')
 assert.equal(r.stats.requests,1)
 assert.equal(r.stats.score,0)
 assert.equal(calls.length,1)
 assert.equal(calls[0].thinking.type,'disabled')
 assert.match(calls[0].messages[0].content,/mid\/tip/)
 assert.equal(calls[0].model,'deepseek-flash')
 assert.deepEqual(r.plan,production)
 let times=0
 await assert.rejects(makePerformance(b,{apiKey,transport:async()=>{times++;return make(presets)}}),{status:502})
 assert.equal(times,1)
 assert.throws(()=>parseDirection({...brief,quality:'bad'}))
})

test('sub-frame keys land on real rendered frames with the exact finger bend, including tightly spaced accents',()=>{
 const keys=[0,.21,.23,.54,1].map((at,i)=>({at,hands:{right:{fingers:{index:20*i}}}}))
 for(const fps of [8,12,24,30,60]){
  const p:StoryPlan={title:'Ключи',location:'park-track',provider:'local',cast:['emil'],beats:[{actor:'emil',seconds:1,action:'pose',keys}]}
  const f=buildScene(p,{format:'16:9',fps})
  const values=f.frames.map(k=>{
   const a=k.layers[0] as Actor
   return hand(a.character,a.rig!,'ra').b[0]
  })
  assert.equal(f.frames.reduce((n,k)=>n+k.ticks,0),fps)
  for(const key of keys)assert.ok(values.includes(key.hands.right.fingers.index))
 }
})

test('a scene retains a safe joint board across file and database round trips independently of later edits',()=>{
 const plan=duet('16:9')
 const board=buildScene(plan,{fps:12,format:'16:9',summer:['emil','ivan'],subtitles:false})
 assert.ok(board.story)
 assert.deepEqual(board.story.summer,['emil'])
 assert.equal(board.story.subtitles,false)
 plan.beats.length=0
 const doc=validate(JSON.parse(JSON.stringify({...project('Мизансцена'),scenes:[board]})))
 assert.deepEqual(doc.scenes[0].story!.plan,duet('16:9'))
 const scene=doc.scenes[0]
 const copy=recastPlan(scene.story!.plan,'emil','timur')
 assert.deepEqual(copy.cast,['timur','ilya'])
 assert.equal(copy.beats[0].actor,'timur')
 assert.equal(scene.story!.plan.beats[0].actor,'emil')
 const swap=recastPlan(copy,'timur','ilya')
 assert.equal(swap.beats[0].actor,'ilya')
 assert.equal(swap.beats[0].parallel![0].actor,'timur')
 assert.ok(knownPlan(swap))
 const staged=buildScene(swap,{fps:12,format:'16:9'})
 assert.equal(staged.frames.length,scene.frames.length)
 assert.deepEqual(swap.beats[0].keys,scene.story!.plan.beats[0].keys)
 const invalid=structuredClone(doc) as any
 invalid.scenes[0].story.plan.beats[0].keys[0].body.ra.upper=1e5
 assert.throws(()=>validate(invalid))
 assert.deepEqual(mentioned('Эмиль подходит к дивану. После подтягивания садится на диван.'),['emil'])
 assert.deepEqual(mentioned('Илья с Эмилем, Андреем и Иваном'),['ilya','emil','andrey','ivan'])
 assert.deepEqual(mentioned('Илья и Альфа-Андрей играют с Владом и Тимуром'),['ilya','alpha-andrey','vlad','timur'])
})

test('a view, empty bend, or unrelated glance cannot substitute for explicit limb work',async()=>{
 const b={...brief,cast:['emil'],quality:'flash'}
 const reply=(keys:any[],action='pose')=>({apiKey,transport:async()=>make({title:'Опора',location:'park-track',beats:[{actor:'emil',seconds:1,action,keys}]})})
 for(const keys of [[{at:0,view:3}],[{at:1,body:{ra:{}}}],[{at:.4,hands:{left:{fingers:{pinky:{}}}}}],[{at:1,face:{gazeX:-20}}]]){
  await assert.rejects(makePerformance({...b,prompt:'Эмиль поднимает руку'},reply(keys)),{status:502})
 }
 await assert.rejects(makePerformance({...b,prompt:'Эмиль сгибает колено'},reply([{at:.25,face:{browL:14}}],'wave')),{status:502})
 const info=await makePerformance({...b,prompt:'Эмиль говорит «Подними руку и согни палец»'},reply([{at:.25,face:{browL:14}}]))
 assert.equal(info.plan.beats[0].keys.length,1)
 const p=await makePerformance({...b,prompt:'Подними руку и согни колено'},reply([{at:.5,body:{ra:{to:'ear'},ll:{upper:74,lower:39}}}]))
 assert.equal(p.plan.beats[0].keys[0].body.ra.to,'ear')
})
test('free takes disallow standard actions and ask for a different performance without discarding the earlier one',async()=>{
 const original=JSON.stringify(draft)
 const b={...brief,free:true}
 const free=mock([presets,outline,draft,draft])
 const result=await makePerformance(b,free)
 assert.equal(result.stats.requests,4)
 assert.match(free.asked[1].input.correction,/пресет/)
 assert.doesNotMatch(free.asked[0].system,/Приветствие/)
 assert.throws(()=>parseDirection({...b,variant:true}))
 const duplicate=structuredClone(draft)
 duplicate.title='Только другое название'
 duplicate.beats[0].seconds=4.4
 duplicate.beats[0].camera=[{at:0,zoom:1.04}]
 const changed=structuredClone(draft)
 changed.beats[0].keys![1].body={ra:{to:'chin'}}
 const redo=mock([outline,duplicate,changed,duplicate])
 const next=await makePerformance({...b,draft,variant:true},redo)
 assert.equal(next.stats.requests,4)
 assert.match(redo.asked[2].input.correction,/повторяют/)
 assert.deepEqual(bare(next.unadjusted),changed)
 // Returning to explicit angles after a hand contact releases just the
 // previous grip, and must preserve every other key and its rotation.
 const expected=structuredClone(changed)
 expected.beats[0].keys![2].body!.ra!.pin=false
 assert.deepEqual(bare(next.plan),expected)
 assert.equal(JSON.stringify(draft),original)
})
test('digit object order and numeric shorthand alone are not new finger shapes',async()=>{
 const replay=structuredClone(draft)
 replay.beats[0].keys=[
  {at:0,body:{ra:{to:'waist'}},hands:{right:{fingers:{index:10,pinky:70}}}},
  {at:1,body:{ra:{to:'chin'}},hands:{right:{fingers:{pinky:70,index:{bend:10}}}}}
 ]
 const s=mock([outline,replay,draft,draft])
 await makePerformance(brief,s)
 assert.match(s.asked[2].input.correction,/emil/)
})
test('one frame per beat is preserved even on a one fps document',()=>{
 const plan:StoryPlan={title:'Тест времени',location:'park-track',cast:['emil'],provider:'deepseek',beats:[
  {actor:'emil',action:'pose',seconds:.25,keys:[{at:0,body:{ra:{upper:33}}},{at:1,body:{ra:{upper:67}}}]},
  {actor:'emil',action:'pose',seconds:.25,keys:[{at:1,body:{ra:{upper:72}}}]},
  {actor:'emil',action:'idle',seconds:4}
 ]}
 const notes:string[]=[]
 const scene=buildScene(plan,{fps:1,format:'1:1',notes})
 assert.deepEqual(scene.frames.map(f=>f.ticks),[1,1,4])
 assert.equal(notes.some(n=>n.includes('ключей')),true)
 assert.ok(inspect({...brief,mode:'scene',cast:['emil'],fps:1,format:'1:1',summer:[]},plan).poses>0)
})

const actorTrack=(actor:string,keys:unknown)=>({actor,tracks:[{beat:1,keys}]})
test('first-person passes see the solved partner, contribute only their own keys and preserve an isolated take',async()=>{
 const lead=actorTrack('emil',draft.beats[0].keys)
 const next=actorTrack('ilya',draft.beats[0].parallel![0].keys)
 const s=mock([outline,lead,next,draft])
 const r=await makePerformance({...brief,free:true,acting:true},s)
 assert.equal(r.stats.requests,4)
 assert.equal(r.stats.limit,5)
 assert.deepEqual(s.sent.filter(row=>row.stage==='act').map(row=>row.actor),['emil','ilya'])
 const a=s.asked[1],b=s.asked[2]
 assert.match(a.system,/Ты Эмиль/)
 assert.match(b.system,/Ты Илья/)
 assert.equal(a.input.role.self.partners[0].directionLocal,1)
 assert.equal(b.input.role.self.partners[0].directionLocal,-1)
 assert.equal(b.input.role.self.actor,'ilya')
 assert.deepEqual(b.input.role.played,['emil'])
 assert.ok(b.input.role.self.joints.ra.reach[0]>.1)
 const cues=b.input.role.events[0].cues
 assert.ok(cues.length>7)
 assert.ok(cues.every((c:any)=>c.seeing[0].actor==='emil'))
 assert.ok(new Set(cues.map((c:any)=>JSON.stringify(c.seeing[0].right.curl))).size>=5)
 assert.equal(b.input.assigned[0].beat,1)
 assert.equal(b.input.script.beats[0].seconds,4)
 assert.deepEqual(b.input.script.beats[0].keys,draft.beats[0].keys)
 assert.deepEqual(r.plan,production)
 assert.throws(()=>parseDirection({...brief,acting:true,quality:'flash'}))
})
test('a performer cannot replace a partner, script or camera and has only one repair',async()=>{
 const lead=actorTrack('emil',draft.beats[0].keys)
 const next=actorTrack('ilya',draft.beats[0].parallel![0].keys)
 const s=mock([outline,next,lead,next,draft])
 const r=await makePerformance({...brief,acting:true},s)
 assert.equal(r.stats.requests,5)
 assert.match(s.asked[2].input.correction,/только emil/)
 const foreign=mock([outline,{...lead,camera:[]},{...lead,camera:[]}])
 await assert.rejects(makePerformance({...brief,acting:true},foreign),{status:502})
 assert.equal(foreign.asked.length,3)
})
test('the actor pass respects world space mirroring, prior posture and the location of the partner',async()=>{
 const actor=castActor('1:1','ilya',neutral('ilya',1))
 const other=castActor('1:1','emil',neutral('emil',7))
 const width=formats['1:1'][0]
 actor.x=.65*width;other.x=.35*width
 other.flip=true
 const snap=frameSummary(frame(makeBackground(),[other,actor]),'1:1',['emil','ilya'])
 const s=mock([outline,actorTrack('emil',draft.beats[0].keys),actorTrack('ilya',draft.beats[0].parallel![0].keys),draft])
 await makePerformance({...brief,format:'1:1',mode:'continue',acting:true,snapshot:snap},s)
 const m=s.asked[1].input.role.self
 assert.equal(m.flip,true)
 assert.equal(m.partners[0].directionOnScreen,1)
 assert.equal(m.partners[0].directionLocal,-1)
 assert.ok(m.partners[0].toward.ra[0]<m.joints.ra.start[0])
})
