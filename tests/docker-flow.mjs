import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const folder='.studio-checks/rig/docker'
await mkdir(folder,{recursive:true})
const base='http://127.0.0.1:'+(process.env.STUDIO_PORT||8080)
const status=await fetch(base+'/api/status').then(r=>r.json())
assert.equal(status.database,'PostgreSQL')
for(const part of ['/.env.local','/server/start.mjs','/src/rig/plan.json','/.studio-data/postgres','/node_modules/pg/package.json','/credentials','/docker-compose.yml','/api/wrong']){
 const response=await fetch(base+part)
 assert.equal(response.status,404,part)
}
const failures=[]
const browser=await chromium.launch(process.env.CHROME_PATH?{headless:true,executablePath:process.env.CHROME_PATH}:{channel:'chrome',headless:true})
const btn=(page,name)=>page.getByRole('button',{name,exact:true})
async function run(width,height){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<700})
 const shot=name=>page.screenshot({path:folder+'/'+name+'-'+width+'.png'})
 page.setDefaultTimeout(16000)
 await page.route(/\/api\/(director|generate)/,async r=>{failures.push('Unexpected request to provider');await r.abort()})
 page.on('pageerror',error=>failures.push(error.message))
 page.on('response',res=>{if(res.status()>=400)failures.push([res.status(),res.url().slice(0,104)])})
 await page.addInitScript(()=>localStorage.setItem('slonyata.first-tour.v1','done'))
 try{
  await page.goto(base)
  await btn(page,'ИИ · Сценарий').waitFor()
  await page.waitForTimeout(700)
  await shot('start')
  await btn(page,'Проекты').click()
  await page.getByText('Сервер',{exact:true}).first().click()
  const cloud=page.locator('.studio-server')
  await cloud.getByText('PostgreSQL',{exact:true}).waitFor()
  if(process.argv.includes('--example')){
   const entry=cloud.locator('.server-open').filter({hasText:'Пример · Игра пальцами'}).first()
   await entry.waitFor()
   await shot('example')
   await entry.click()
   await cloud.waitFor({state:'hidden'})
   await page.waitForTimeout(850)
   await shot('scene')
   await btn(page,'ИИ · Сценарий').click()
   const d=page.locator('dialog.studio-director')
   await d.getByRole('button',{name:/Исходная раскадровка/}).click()
   await d.getByText('Пальцы · 18',{exact:true}).waitFor()
   await d.locator('.loop-seek').getByText(/\/ 96$/).waitFor()
   await d.locator('.key-toggle').first().click()
   await d.getByRole('button',{name:'Суставы',exact:true}).first().click()
   await d.locator('.finger-zoom .detail-view svg').first().scrollIntoViewIfNeeded()
   await page.waitForTimeout(140)
   await shot('reopened')
  }else{
   await btn(page,'Закрыть').first().click()
   await btn(page,'ИИ · Сценарий').click()
   const dialog=page.locator('dialog.studio-director')
   await btn(dialog,'DeepSeek Pro').waitFor()
   if(status.deepseek){
    await btn(dialog,'DeepSeek Pro').click()
    await dialog.locator('textarea').fill('Эмиль и Илья показывают пальцами знаки друг другу')
    assert.equal(await dialog.locator('.story-cast [aria-pressed=true]').count(),2)
    assert.equal(await btn(dialog,'Поставить с Pro').isEnabled(),true)
    await dialog.getByLabel('Разыграть по ролям').check()
    await dialog.getByLabel('Без готовых движений').check()
    await dialog.getByText(/До 5 платных запросов/).waitFor()
    await shot('pro')
    await btn(dialog,'Локально').click()
   }
   await dialog.getByRole('button',{name:/Игра пальцами Эмиль/}).click()
   await dialog.getByText('Пальцы · 18',{exact:true}).waitFor()
   await dialog.locator('.loop-stage canvas').waitFor()
   await page.waitForTimeout(600)
   await btn(dialog,'Скелет').click()
   await btn(dialog,'Проверить позы').click()
   await dialog.getByText(/Не нашёл резких скачков/).waitFor()
   await shot('duet')
   await dialog.getByRole('button',{name:/Добавить сцену/}).click()
   await dialog.waitFor({state:'hidden'})
   await btn(page,'ИИ · Сценарий').click()
   await btn(dialog,'У моря').click()
   await btn(dialog,'Собрать сцену').click()
   await dialog.locator('.loop-stage canvas').waitFor()
   await page.waitForTimeout(540)
   await shot('plan')
  }
  const clipped=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1)
  assert.equal(clipped,false,'Unexpected page overflow')
  console.log('Docker · '+width+'×'+height+' · редактор и проект проверены')
 }catch(e){await shot('failed');throw e}
 finally{await page.close()}
}
try{
 await run(1366,820)
 await run(390,844)
 assert.deepEqual(failures,[])
} finally{await browser.close()}
