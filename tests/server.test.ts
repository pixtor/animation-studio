import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {makeRepository} from '../server/db.mjs'
import {createApi} from '../server/http.mjs'
import {makePlan} from '../server/plan.mjs'
import {castActor,frame,makeBackground,project} from '../src/core/model'
import {grip,neutral} from '../src/rig'

const prompt='В парке Эмиль бежит, потом Тимур машет и говорит «Пора домой!»'
const brief={prompt,cast:['emil','timur'],provider:'deepseek'}
const ok={title:'Парк',location:'park-track',beats:[{actor:'emil',action:'run',seconds:2}]}
const generated=(body:unknown,reason='stop')=>Response.json({choices:[{finish_reason:reason,message:{content:JSON.stringify(body)}}]})

test('generator only sends an explicit brief to the provider and checks all returned actions',async()=>{
 let sent=0
 const apiKey='only-used-in-this-unit-test'
 const transport=async(url:string,opts:RequestInit)=>{
  sent++
  assert.equal(url,'https://api.deepseek.com/chat/completions')
  assert.equal(opts.redirect,'error')
  const body=JSON.parse(String(opts.body))
  assert.equal(body.response_format.type,'json_object')
  assert.equal(body.messages.length,2)
  assert.equal(body.messages[1].content,prompt)
  assert.doesNotMatch(JSON.stringify(body),/only-used-in-this-unit-test/)
  return generated(ok)
 }
 const local=await makePlan({...brief,provider:'local'},{apiKey,transport})
 assert.equal(sent,0)
 assert.deepEqual(local.beats.map((b:any)=>[b.actor,b.action]),[['emil','run'],['timur','wave'],['timur','speak']])
 const result=await makePlan({...brief,location:'store-tills'},{apiKey,transport})
 assert.equal(sent,1)
 assert.equal(result.location,'store-tills')
 assert.deepEqual(result.cast,brief.cast)
 await assert.rejects(makePlan(brief,{transport}),{status:503})
 await assert.rejects(makePlan({...brief,apiKey},{apiKey,transport}),{status:400})
 await assert.rejects(makePlan({...brief,cast:['emil','emil']},{apiKey,transport}),{status:400})
 assert.equal(sent,1)
 for(const change of [
  {actor:'ivan'},{action:'exec'},{seconds:9},{action:'hold'},{action:'hold',prop:40},
  {view:99},{action:'speak',text:''},{code:'invalid'}
 ]){
  await assert.rejects(makePlan(brief,{apiKey,transport:async()=>generated({...ok,beats:[{...ok.beats[0],...change}]})}),{status:502})
 }
 for(const change of [{location:'invalid'},{beats:[]},{beats:Array(9).fill({...ok.beats[0],seconds:6})}]){
  await assert.rejects(makePlan(brief,{apiKey,transport:async()=>generated({...ok,...change})}),{status:502})
 }
 await assert.rejects(makePlan(brief,{apiKey,transport:async()=>generated(ok,'length')}),{status:502})
 await assert.rejects(makePlan(brief,{apiKey,transport:async()=>Response.json({error:apiKey},{status:401})}),e=>!(String(e).includes(apiKey)))
})
test('real SQL over the loopback API keeps scene order, images, rig state and prior revisions',async t=>{
 const db=await makeRepository()
 const api=createApi(db,{})
 api.listen(0,'127.0.0.1')
 await once(api,'listening')
 t.after(async()=>{api.close();api.closeAllConnections();await once(api,'close');await db.close()})
 const addr=api.address()
 if(!addr||typeof addr==='string')throw new Error('test server')
 const url='http://127.0.0.1:'+addr.port+'/api/'
 const send=async(path:string,method='GET',body?:unknown,expected=200,headers={})=>{
  const r=await fetch(url+path,{method,headers:{'x-studio':'1','content-type':'application/json',...headers},body:body===undefined?undefined:JSON.stringify(body)})
  const json=await r.json()
  assert.equal(r.status,expected,json.error)
  assert.equal(r.headers.get('cache-control'),'no-store')
  return json
 }
 assert.deepEqual(await send('status'),{version:1,database:'PGlite',deepseek:false})
 await send('status','GET',undefined,403,{origin:'https://example.com'})
 await send('generate','POST',brief,403,{'x-studio':'0'})
 await send('generate','POST',brief,503)
 await send('generate','POST',{...brief,provider:'local',prompt:'x'.repeat(8001)},400)
 await send('generate','POST',{...brief,provider:'local',prompt:'x'.repeat(68000)},413)
 assert.equal((await send('generate','POST',{...brief,provider:'local'})).provider,'local')
 const doc=project('Курорт')
 const timur=castActor(doc.format,'timur',grip('timur',{...neutral('timur',0),outfit:'resort'},'la',8))
 doc.scenes.push({id:'day',name:'Пляж',frames:[frame(makeBackground('shore-beach'),[timur])]})
 doc.media.summer={id:'summer',data:'data:image/png;base64,AA==',name:'лето',kind:'image'}
 const expectedDoc=JSON.parse(JSON.stringify(doc))
 const path='projects/'+doc.id
 await send('projects/bad','PUT',{doc,expected:0},400)
 const row=await send(path,'PUT',{doc,expected:0})
 assert.equal(row.revision,1)
 await send(path,'PUT',{doc,expected:0},409)
 await send(path,'PUT',{doc:{...doc,scenes:[...doc.scenes,doc.scenes[0]]},expected:1},400)
 await send(path,'PUT',{doc:{...doc,scenes:[]},expected:1},400)
 const latest={...doc,title:'Вечер',media:{},scenes:doc.scenes.slice().reverse()}
 const changed=await Promise.all([0,1].map(async()=>fetch(url+path,{method:'PUT',headers:{'x-studio':'1','content-type':'application/json'},body:JSON.stringify({doc:latest,expected:1})})))
 assert.deepEqual(changed.map(x=>x.status).sort(),[200,409])
 await Promise.all(changed.map(x=>x.json()))
 assert.equal((await send(path)).doc.title,latest.title)
 assert.equal((await send(path)).doc.scenes[0].name,'Пляж')
 assert.deepEqual((await send(path+'/versions/1')).doc,expectedDoc)
 assert.deepEqual((await send(path+'/versions')).versions.map((x:any)=>x.revision),[2,1])
 await send(path+'/versions/3','GET',undefined,404)
 await send(path,'PATCH',{archived:true,expected:1},409)
 await send(path,'PATCH',{archived:true,expected:2})
 assert.equal((await send('projects')).projects.length,0)
 assert.equal((await send('projects?archived=1')).projects.length,1)
 await send(path,'PUT',{doc,expected:2},409)
 await send(path,'PATCH',{archived:false,expected:2})
 await send(path,'PUT',{doc,expected:2})
 assert.equal((await send(path)).revision,3)
})
