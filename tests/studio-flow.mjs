import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {makeRepository} from '../server/db.mjs'
import {createApi} from '../server/http.mjs'

// A private browser profile, disposable database and offline transport. No credentials or user projects.
const folder='.studio-checks/rig/qa'
await mkdir(folder,{recursive:true})
const db=await makeRepository()
function testPlan(){
 const keys=[0,.35,.72,1].map((at,i)=>({at,body:{ra:{upper:94-i*12,lower:40-i*34}},hands:{right:{gesture:'Ладонь',view:4,fingers:{thumb:85,index:i*15,middle:i%2?0:85,ring:100,pinky:i%2?90:0}}}}))
 const second=keys.map(({at,body,hands})=>({at,body:{la:{upper:180-body.ra.upper,lower:180-body.ra.lower}},hands:{left:hands.right}}))
 return {title:'Ответь жестом',location:'park-walk',beats:[{actor:'emil',action:'pose',view:7,seconds:2,keys,parallel:[{actor:'ilya',action:'pose',view:1,keys:second}]}]}
}
let calls=0
const api=createApi(db,{apiKey:'browser-unit-test',transport:async(_url,params)=>{
 calls++
 const q=JSON.parse(params.body),request=JSON.parse(q.messages[1].content)
 if(request.mode==='pose'){
  const pose={title:'Рука',location:'park-walk',beats:[{actor:request.selected[0].actor,action:'pose',seconds:1,keys:[{at:1,face:{browL:38},body:{ra:{upper:47,lower:-17}}}]}]}
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(pose)}}]})
 }
 if(q.model==='deepseek-v4-pro'){
  const take=testPlan()
  if(request.previous){
   take.title='Ответ с паузой'
   take.beats[0].keys[1].body.ra.upper=18
  }
  if(request.role){
    const actor=request.role.self.actor
    const keys=actor==='emil'?take.beats[0].keys:take.beats[0].parallel[0].keys
    const answer={actor,tracks:[{beat:1,keys}]}
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(answer)}}]})
  }
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(take)}}]})
 }
 return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({title:'Перед выходом',location:'park-bench',beats:[{action:'sit',actor:'emil',seconds:1,keys:[{at:.75,face:{smile:35}}]},{action:'speak',actor:'emil',seconds:2,text:'Готов?'}]})}}]})
}})
const errors=[]
api.on('request',req=>{if(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host)console.log('Proxy must preserve Host',req.headers.host,req.headers.origin,req.headers['sec-fetch-site'])})
api.listen(0,'127.0.0.1')
await once(api,'listening')
const host='http://127.0.0.1:'+api.address().port
const server=await createServer({server:{host:'127.0.0.1',port:0,watch:null,open:false,hmr:false,proxy:{'/api':{target:host,changeOrigin:false}}},logLevel:'error'})
const btn=(page,name)=>page.getByRole('button',{name,exact:true})
const shot=(p,name)=>p.screenshot({path:folder+'/'+name+'.png'})
const inspect=async p=>{
 const overflow=await p.locator('dialog[open]').evaluate(d=>d.scrollWidth-d.clientWidth)
 assert.ok(overflow<=2,'The dialog must fit, overflow '+overflow)
}
let browser,page
async function visit(width,height){
 const page=await browser.newPage({viewport:{width,height}})
 page.setDefaultTimeout(9000)
 page.on('pageerror',error=>errors.push(String(error)))
 await page.addInitScript(()=>localStorage.setItem('slonyata.first-tour.v1','done'))
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
 await btn(page,'ИИ · Сценарий').waitFor()
 return page
}
async function perform(page,width,send){
 await btn(page,'ИИ · Сценарий').click()
 const dialog=page.locator('dialog.studio-director')
 await btn(dialog,'DeepSeek Pro').click()
 await dialog.locator('textarea').fill('Эмиль с Ильей стоят лицом друг к другу и делают распальцовки')
 await dialog.getByLabel('Без готовых движений').check()
 await dialog.getByLabel('Разыграть по ролям').check()
 await dialog.getByText(/До 5 платных запросов/).waitFor()
 await inspect(page)
 assert.equal(await dialog.locator('.story-cast [aria-pressed=true]').count(),2)
 await shot(page,'direct'+width)
 if(send)await btn(dialog,'Поставить с Pro').click()
 else await dialog.getByRole('button',{name:/Игра пальцами Эмиль/}).click()
 await dialog.locator('.loop-stage canvas').waitFor()
 await dialog.getByText(send?'Пальцы · 8':'Пальцы · 18',{exact:true}).waitFor()
 assert.equal(await dialog.locator('.story-role').count(),2)
 await page.waitForTimeout(330)
 await inspect(page)
 await shot(page,'joint'+width)
 if(send){
  const n=calls
  await btn(dialog,'Другой вариант').click()
  assert.equal(calls,n)
  assert.ok(await dialog.getByLabel('Без готовых движений').isChecked())
  await btn(dialog,'Поставить с Pro').click()
  await dialog.getByRole('button',{name:'Показать первый вариант'}).click()
  assert.equal(await dialog.getByLabel('Название сцены').inputValue(),'Ответь жестом')
  await btn(dialog,'Показать новый вариант').click()
  assert.equal(await dialog.getByLabel('Название сцены').inputValue(),'Ответ с паузой')
  assert.equal(calls,n+4)
 }
 const controls=dialog.locator('.story-role').first()
 await controls.locator('.key-toggle').click()
 const times=controls.locator('.key-strip button')
 await times.nth(1).click()
 await btn(dialog,'Проиграть пример').waitFor()
 const counter=dialog.locator('.loop-seek small')
 await page.waitForTimeout(140)
 assert.equal(await counter.innerText(),send?'9 / 24':'6 / 48')
 const overlay=btn(dialog,'Скелет')
 const canvas=dialog.locator('.loop-stage canvas')
 const pixels=()=>canvas.evaluate(c=>c.toDataURL())
 const without=await pixels()
 await overlay.click()
 assert.equal(await overlay.getAttribute('aria-pressed'),'true')
 await inspect(page)
 await page.waitForTimeout(140)
 assert.ok(without!==await pixels(),'Show solved skeleton')
 await shot(page,'skeleton'+width)
 await overlay.click()
 await page.waitForTimeout(100)
 assert.ok(without===await pixels(),'The guide is not burned into the preview')
 const aiRight=controls.getByRole('slider',{name:'Указательный · сгиб'})
 await aiRight.scrollIntoViewIfNeeded()
 await aiRight.press('Home')
 await aiRight.press('ArrowRight')
 assert.equal(await aiRight.inputValue(),'1')
 await btn(controls,'Суставы').click()
 const preview=controls.locator('.finger-zoom .detail-view')
 await preview.scrollIntoViewIfNeeded()
 assert.equal(await preview.locator('.finger-points polyline').count(),5)
 await page.waitForTimeout(210)
 await shot(page,'jointDetail'+width)
 await controls.getByText('Отведение и фаланги',{exact:true}).click()
 await controls.locator('select[aria-label="Палец"]').selectOption('index')
 const tip=controls.locator('input[aria-label="Кончик, °"]')
 await tip.fill('12')
 await tip.blur()
 await page.waitForTimeout(330)
 await inspect(page)
 await shot(page,'finger'+width)
 await controls.getByRole('button',{name:'Тело',exact:true}).click()
 await controls.getByText('Правая нога · суставы и обувь',{exact:true}).click()
 const shoe=controls.locator('select[aria-label="Обувь"]').first()
 await shoe.scrollIntoViewIfNeeded()
 await inspect(page)
 await shot(page,'foot'+width)
 await controls.locator('.key-toggle').click()
 await dialog.getByRole('button',{name:/Добавить сцену/}).click()
 await dialog.waitFor({state:'hidden'})
 const result=await page.evaluate(async()=>{
  const {read,currentScene}=await import('/src/core/store.ts')
  const s=currentScene(read())
  const sample=s.frames.map(f=>f.layers.filter(a=>a.kind==='actor').map(l=>({view:l.rig.view,hands:l.rig.u.fingers})))
  if(!sample.some(row=>row[0].hands.ra.j?.[0]?.[2]===12&&row[0].hands.ra.b[0]===1))throw Error('Missing edited finger')
  return [s.frames.length,sample[0].map((a,i)=>[a.view,new Set(sample.map(p=>JSON.stringify(p[i].hands))).size])]
 })
 assert.ok(result[0]>=12)
 assert.deepEqual(result[1].map(p=>p[0]),[7,1])
 assert.ok(result[1].every(p=>p[1]>=4))
 console.log(width,'joint animation OK',result)
}
async function localReview(page,width){
 const n=calls
 await page.evaluate(async()=>{
  const doc=(await import('/src/core/store.ts')).read().doc
  const p={title:'Репетиция кистей',cast:['emil'],provider:'deepseek',location:'park-walk',beats:[
   {actor:'emil',action:'pose',view:7,seconds:2,keys:[
    {at:.25,body:{ra:{upper:47,lower:-38,roll:0}}},
    {at:1,body:{ra:{upper:68,lower:-48,roll:10}}}
   ]}
  ]}
  sessionStorage.setItem('slonyata.plan.v1.'+doc.id,JSON.stringify(p))
 })
 await btn(page,'ИИ · Сценарий').click()
 const d=page.locator('dialog.studio-director')
 await d.getByRole('button',{name:/Вернуться к раскадровке «Репетиция кистей»/}).click()
 await btn(d,'Проверить позы').click()
 await d.getByRole('button',{name:/залом запястья/}).first().click()
 assert.equal(await btn(d,'Скелет').getAttribute('aria-pressed'),'true')
 await inspect(page)
 await shot(page,'motionCheck'+width)
 await d.getByRole('button',{name:/Показать с правками/}).click()
 await btn(d,'Проверить позы').click()
 await d.getByText(/Не нашёл резких скачков/).waitFor()
 await btn(d,'Показать без правок').click()
 await btn(d,'Вернуть правки').click()
 await btn(d,'Закрыть').first().click()
 assert.equal(calls,n)
 console.log(width,'local joint review, seek and before/after OK')
}
async function alterCurrentFrame(page){
 const before=await page.evaluate(async()=>{
  const {read,currentScene,currentFrame}=await import('/src/core/store.ts')
  const s=read(),a=currentFrame(s).layers.find(a=>a.kind==='actor')
  return {id:a.id,count:currentScene(s).frames.length,shape:a.rig.u.ra.lower}
 })
 for(const mode of ['pose','continue']){
  await btn(page,'ИИ · Сценарий').click()
  const modal=page.locator('dialog.studio-director')
  await btn(modal,'DeepSeek Pro').click()
  await modal.locator('.story-purpose select').selectOption(mode)
  await modal.locator('textarea').fill(mode==='pose'?'Эмиль поднимает руку и смотрит на запястье':'Эмиль и Илья опускают руки')
  await btn(modal,'Поставить с Pro').click()
  await modal.locator('.story-monitor canvas').waitFor()
  await shot(page,'mode-'+mode)
  await modal.getByRole('button',{name:mode==='pose'?/Применить позу/:/Добавить кадры/}).click()
  await modal.waitFor({state:'hidden'})
  const result=await page.evaluate(async id=>{
   const {read,currentScene}=await import('/src/core/store.ts')
   const s=read(),frames=currentScene(s).frames
   return {id:frames[0].layers.find(a=>a.kind==='actor').id,count:frames.length,brow:frames[0].layers.find(a=>a.id===id)?.rig.q.browL}
  },before.id)
  assert.equal(result.id,before.id)
  assert.equal(result.count,mode==='pose'?before.count:before.count+24)
  assert.equal(result.brow,38)
 }
 console.log('Pose and continue OK')
 await page.evaluate(()=>sessionStorage.clear())
 await btn(page,'ИИ · Сценарий').click()
 const editor=page.locator('dialog.studio-director')
 await editor.getByRole('button',{name:/Исходная раскадровка/}).click()
 await editor.locator('.story-roll summary').click()
 await editor.locator('select[aria-label="Роль 1"]').selectOption('timur')
 await editor.locator('.story-roll summary').click()
 await editor.getByRole('button',{name:/Добавить сцену/}).click()
 await editor.waitFor({state:'hidden'})
 const archived=await page.evaluate(async()=>{
  const {read}=await import('/src/core/store.ts')
  const s=read(),now=s.doc.scenes[s.s],before=s.doc.scenes[s.s-1]
  return [before.frames.length,now.frames.length,before.story.plan.cast,now.story.plan.cast,now.frames[0].layers[0].character]
 })
 assert.deepEqual(archived,[48,24,['emil','ilya'],['timur','ilya'],'timur'])
 console.log('Reopen and recast OK')
}
async function story(page,width,name){
 await btn(page,'ИИ · Сценарий').click()
 const dialog=page.locator('dialog.studio-director')
 await btn(dialog,name).click()
 await inspect(page)
 await shot(page,'compose'+width)
 await btn(dialog,'Собрать сцену').click()
 const add=dialog.getByRole('button',{name:/Добавить сцену/})
 await dialog.locator('.loop-stage canvas').waitFor()
 await page.waitForTimeout(500)
 await inspect(page)
 await shot(page,'preview'+width)
 await btn(dialog,'Добавить действие').click()
 const step=dialog.locator('.story-step.open')
 await step.getByRole('combobox',{name:'Действие',exact:true}).selectOption('hold')
 await step.getByRole('combobox',{name:'Предмет',exact:true}).selectOption('30')
 await add.click()
 await dialog.waitFor({state:'hidden'})
 const actors=await page.evaluate(async()=>{
  const {read,currentScene}=await import('/src/core/store.ts')
  const s=currentScene(read())
  if(s.frames.at(-1).layers.every(l=>l.kind!=='actor'||![l.rig?.u.fingers?.ra?.prop,l.rig?.u.fingers?.la?.prop].includes(30)))throw Error('Missing keyboard')
  return s.frames[0].layers.filter(l=>l.kind==='actor').map(l=>l.character)
 })
 assert.deepEqual(actors,name==='У моря'?['timur','emil']:['ilya','ivan'])
 console.log(width,name,'edited clip OK')
 await shot(page,'composed'+width)
}
try{
 await server.listen()
 browser=await chromium.launch(process.env.CHROME_PATH?{headless:true,executablePath:process.env.CHROME_PATH}:{channel:'chrome',headless:true})
 page=await visit(1366,820)
 await story(page,1366,'У моря')
 assert.equal(calls,0)
 await btn(page,'Проекты').click()
 await page.getByText('Сервер',{exact:true}).first().click()
 const cloud=page.locator('.studio-server')
 await btn(cloud,'Сохранить на сервер').click()
 await cloud.locator('.server-ok').waitFor()
 await btn(cloud,'Создать версию').click()
 await cloud.getByText(/Сохранена версия 2/).waitFor()
 await cloud.getByTitle('История версий').click()
 await cloud.getByText('Версия 1',{exact:true}).waitFor()
 await shot(page,'history')
 const id=(await db.list())[0].id
 assert.equal((await db.history(id)).length,2)
 await cloud.getByText('Версия 1',{exact:true}).click()
 await cloud.waitFor({state:'hidden'})
 const doc=await page.evaluate(async()=>(await import('/src/core/store.ts')).read().doc)
 assert.match(doc.title,/версия 1/)
 assert.notEqual(doc.id,id)
 console.log('SQL version 1 reopened as copy · '+doc.scenes.length+' scenes')
 await btn(page,'ИИ · Сценарий').click()
 await btn(page,'После пробежки').click()
 await btn(page,'Flash').click()
 await btn(page,'Отправить в DeepSeek').click()
 await page.locator('.story-monitor canvas').waitFor()
 assert.equal(calls,1)
 await btn(page,'Закрыть').first().click()
 await perform(page,1366,true)
 assert.equal(calls,9)
 await alterCurrentFrame(page)
 await localReview(page,1366)
 assert.equal(calls,15)
 await page.close()
 for(const [w,h] of [[390,844],[320,640],[844,390]]){
  page=await visit(w,h)
  await story(page,w,'На скамейке')
  await perform(page,w,false)
  if(w===390)await localReview(page,w)
  await page.close()
 }
 assert.equal(calls,15)
 assert.deepEqual(errors,[])
} catch(e){
 if(page&&!page.isClosed())await shot(page,'failure')
 console.error(errors.slice(0,4))
 throw e
} finally{
 await browser?.close()
 await server.close()
 api.close();api.closeAllConnections()
 await db.close()
}
