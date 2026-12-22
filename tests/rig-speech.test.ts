import test from 'node:test'
import assert from 'node:assert/strict'
import {project,totalTicks} from '../src/core/model'
import {validate} from '../src/core/validation'
import {buildScene} from '../src/rig/storyboard'
import {characters,neutral,story} from '../src/rig'
import {makePlan} from '../server/plan.mjs'
import {localPlan} from '../src/rig/local-plan.mjs'

test('long spoken lines retain their complete text, timing and animated lips with the full cast',async()=>{
 const cast=characters.map(c=>c.id)
 const phrase='Я не возьму с собой ничего лишнего. Только два мяча, один кокос, клавиатуру и свою любимую огромную штангу!'
 const paragraph=[phrase,phrase,phrase].join(' ')
 for(const text of [phrase,paragraph,'2026 год!','2026','...']){
  const input={provider:'local',prompt:'Влад говорит «'+text+'»',cast}
  const draft=localPlan(input)
  assert.equal(draft.beats[0].text,text)
  const plan=await makePlan(input,{})
  const frames=story('vlad',neutral('vlad',0),'line',text)
  if(text===phrase)assert.ok(frames.length>32)
  for(const format of ['16:9','9:16','1:1'] as const){
    const doc=project('Каникулы',format,24,false)
    const scene=buildScene(plan,doc)
    doc.scenes=[scene]
    assert.equal(totalTicks(doc),Math.round(24*plan.beats[0].seconds))
    const captions=new Set<string>(),mouths=new Set<number>()
    for(const frame of scene.frames){
      const ids=frame.layers.filter(l=>l.kind==='actor').map(a=>a.character)
      assert.equal(new Set(ids).size,cast.length)
      for(const layer of frame.layers){
       if(layer.kind==='text')captions.add(layer.text)
       if(layer.kind==='actor'&&layer.character==='vlad')mouths.add(layer.rig!.q.mouth)
      }
    }
    const parts=scene.frames.map(f=>f.layers.find(l=>l.kind==='text')!.text)
    assert.equal(parts.filter((s,i)=>s!==parts[i-1]).join(' '),text)
    if(text===phrase)assert.ok(mouths.size>=4)
    if(text===phrase)validate(JSON.parse(JSON.stringify(doc)))
  }
 }
})
