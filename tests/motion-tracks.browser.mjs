// node tests/motion-tracks.browser.mjs
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {motions} from '../src/rig/choreo/motions.mjs'
const errorLog=[]
const button=(root,name)=>root.getByRole('button',{name,exact:true})
const folder=process.env.SLONYATA_SCREENSHOTS
async function capture(page,file){
 if(!folder)return
 await mkdir(folder,{recursive:true})
 await page.screenshot({path:join(folder,file+'.png')})
}
async function initialize(page,url){
 page.setDefaultTimeout(11000)
 page.on('pageerror',e=>errorLog.push(e.stack||e.message))
 await page.route('**/api/**',r=>r.fulfill({status:200,json:{projects:[]}}))
 await page.addInitScript(()=>localStorage.setItem('slonyata.first-tour.v1','done'))
 await page.goto(url)
 await button(page,'Дорожки движений').waitFor()
 await page.evaluate(async()=>{
  const {project,castActor,makeBackground}=await import('/src/core/model.ts')
  const {neutral}=await import('/src/rig/index.ts')
  const {load}=await import('/src/core/store.ts')
  const d=project('Тест движений','16:9',12,false), f=d.scenes[0].frames[0]
  f.layers.push(castActor(d.format,'emil',neutral('emil',7)))
  f.bg=makeBackground('park-walk')
  load(d)
 })
}
function assertFit(el){
 return el.evaluate(e=>[e,e.querySelector('.track-work'),e.querySelector('.track-controls'),e.querySelector('.mt-editor'),e.querySelector('.mt-values')].filter(Boolean).map(t=>[t.className,t.clientWidth,t.scrollWidth]).filter(([,w,s])=>s>w+2))
}
async function checkToolbar(page){
 const failures=[]
 const widths=[320,330,346,360,370,371,374,375,390,420,444,445,446,469,470,480,500,600,700,745,768,800,844,860,861,890,920,969,970,980,1024,1100,1152,1160,1161,1170,1200,1280,1366,1421,1440,1600,1920]
 for(const [width,height] of [...widths.map(w=>[w,800]),[844,390],[932,430]]){
  await page.setViewportSize({width,height})
  const blocked=await page.evaluate(async()=>{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   const bad=[],boxes=[]
   for(const el of document.querySelectorAll('.timeline-tools button,.timeline-tools input,.timeline-tools select')){
    const box=el.getBoundingClientRect()
    if(!box.width||!box.height||getComputedStyle(el).visibility==='hidden')continue
    const name=el.getAttribute('aria-label')||el.title||el.textContent
    if(box.right>innerWidth+1||box.x<0)bad.push([name,'за границей экрана'])
    const top=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)
    if(!el.disabled&&el.tagName==='BUTTON'&&!el.contains(top))bad.push([name,'перекрыт',top?.outerHTML.slice(0,68)])
    for(const [prev,b] of boxes){
      if(Math.min(box.right,b.right)-Math.max(box.left,b.left)>1&&Math.min(box.bottom,b.bottom)-Math.max(box.top,b.top)>1)bad.push([prev,name,'пересекаются'])
    }
    boxes.push([name,box])
   }
   return bad
  })
  if(blocked.length)failures.push([width,height,blocked])
 }
 await page.setViewportSize({width:1366,height:800})
 assert.deepEqual(failures,[])
}
async function test(page,w){
 if(w===1366)await checkToolbar(page)
 const pane=page.locator('.movement-dialog')
 const open=()=>button(page,'Дорожки движений').click()
 const add=(name)=>button(pane,'Добавить движение «'+name+'»').click()
 await capture(page,'stage-'+w)
 await open()
 await pane.waitFor()
 assert.equal(await pane.locator('.mt-shelf button').count(),motions.length)
 assert.deepEqual(await assertFit(pane),[])
 await capture(page,'catalog-'+w)
 await button(pane,'Предметы').click()
 assert.equal(await pane.locator('.mt-shelf button').count(),20)
 const search=pane.getByLabel('Поиск движения')
 await search.fill('навести фотоаппарат')
 assert.equal(await pane.locator('.mt-shelf button').count(),1)
 await add('Навести фотоаппарат')
 await button(pane,'Удалить движение · Навести фотоаппарат').click()
 await button(pane,'Общение').click()
 assert.equal(await pane.locator('.mt-shelf button').count(),15)
 await add('Показать кавычки')
 await button(pane,'Дублировать на другую сторону').click()
 assert.equal(await pane.locator('.mt-row').count(),2)
 await button(pane,'Удалить движение · Показать кавычки').click()
 await button(pane,'Удалить движение · Показать кавычки').click()
 await button(pane,'Рука').click()
 await add('Помахать')
 await button(pane,'Движение').click()
 await add('Раскрыть ладонь')
 await button(pane,'Движение').click()
 await add('Моргнуть')
 const row=pane.locator('.mt-bar')
 assert.equal(await row.count(),3)
 const change=async(name,value)=>{
  const field=pane.getByRole('spinbutton',{name,exact:true})
  await field.fill(String(value));await field.press('Enter')
 }
 await change('Начало движения, с',.25)
 await change('Конец движения, с',1.8)
 await change('Число повторов',2)
 await pane.getByLabel('Скелет',{exact:true}).check()
 await row.first().click()
 await button(pane,'Левая').click()
 await button(pane,'Правая').click()
 assert.deepEqual(await assertFit(pane),[])
 await capture(page,'tracks-'+w)
 await button(pane,'Сохранить набор').click()
 await pane.getByLabel('Название набора').fill('Привет')
 await button(pane,'Сохранить').click()
 await button(pane,'Создать фрагмент').click()
 await pane.waitFor({state:'hidden'})
 const read=()=>page.evaluate(async()=>{
  const {read}=await import('/src/core/store.ts')
  const {validate}=await import('/src/core/validation.ts')
  const {doc,s}=read()
  const scene=validate(JSON.parse(JSON.stringify(doc))).scenes[s]
  const actor=f=>f.layers.find(l=>l.kind==='actor')
  const body=actor(scene.frames[Math.floor(scene.frames.length/2)])
  return {count:scene.frames.length,list:body.movement?.tracks,arm:body.rig.u.ra,hand:body.rig.u.fingers?.ra,view:body.rig.view}
 })
 let result=await read()
 assert.equal(result.count,24)
 assert.deepEqual(result.list.map(m=>m.motion),['wave','palm','blink'])
 assert.equal(result.list[2].repeat,2)
 assert.equal(result.list[2].start,.125)
 assert.equal(result.list[2].end,.9)
 assert.ok(result.arm.fold!==0&&result.hand)
 await page.keyboard.press('Shift+M')
 await button(pane,'Выключить · Правая рука · Помахать').click()
 await button(pane,'Обновить').click()
 const muted=await read()
 assert.equal(muted.list[0].muted,true)
 assert.equal(muted.arm.fold,0)
 assert.deepEqual(muted.hand,result.hand)
 await page.keyboard.press('Control+z')
 assert.deepEqual(await read(),result)
 if(w>=1200){
  await open()
  await row.nth(1).scrollIntoViewIfNeeded()
  const r=await row.nth(1).boundingBox()
  await page.mouse.move(r.x+5,r.y+r.height/2)
  await page.mouse.down()
  await page.mouse.move(r.x+r.width*.21,r.y+r.height/2,{steps:10})
  await page.mouse.up()
  await button(pane,'Обновить').click()
  assert.ok((await read()).list[1].start>.1)
  await open()
  await pane.getByLabel('Свести в кадры',{exact:false}).check()
  await button(pane,'Свести в кадры').click()
  assert.equal((await read()).list,undefined)
  await open()
  await pane.getByLabel('Мои наборы',{exact:true}).selectOption('Привет')
  await button(pane,'Применить').first().click()
  assert.equal(await row.count(),3)
  await button(pane,'Отмена').click()
 }
 await page.evaluate(async()=>{const {modal}=await import('/src/core/store.ts');modal('director')})
 const d=page.locator('.studio-director')
 await d.getByRole('button',{name:/Приветствие на ходу/}).click()
 await d.locator('.mt-sheet').waitFor()
 assert.equal(await d.locator('.mt-bar').count(),6)
 assert.deepEqual(await assertFit(d),[])
 const insert=d.getByRole('button',{name:/Добавить сцену ·/})
 await insert.waitFor()
 await capture(page,'director-'+w)
 await insert.click()
 await d.waitFor({state:'hidden'})
 result=await read()
 assert.equal(result.count,36)
 assert.equal(result.list.length,6)
 await open()
 assert.equal(await row.count(),6)
 await button(pane,'Отмена').click()
 console.log('Дорожки и сценарий',w)
}
let server,browser
try{
 server=await createServer({server:{host:'127.0.0.1',port:0,open:false,watch:null,hmr:false},logLevel:'error'})
 await server.listen()
 const url='http://127.0.0.1:'+server.httpServer.address().port
 browser=await chromium.launch(process.env.CHROME_PATH?{headless:true,executablePath:process.env.CHROME_PATH}:{channel:'chrome',headless:true})
 for(const [width,height]of [[1366,800],[390,844],[320,640],[980,700]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:width<800})
   try{await initialize(page,url);await test(page,width)}
   catch(e){
    await capture(page,'error-'+width)
    console.error(errorLog)
    throw e
   }finally{await page.close()}
 }
 assert.deepEqual(errorLog,[])
}finally{
 await browser?.close()
 await server?.close()
}
