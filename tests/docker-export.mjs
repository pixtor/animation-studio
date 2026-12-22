// End-to-end test of the actual editor encoder. Run tools/rig/example.ts first.
// For --wave run node --import tsx tools/rig/walk-and-wave.ts first.
// An isolated profile imports only test files and never uses the paid provider.
import {chromium} from 'playwright-core'
import {Input, MP4, BufferSource} from 'mediabunny'
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const sample=process.argv.includes('--release')
const work='.studio-checks/rig/exports'
const output=sample?'release':work
await mkdir(work,{recursive:true})
const failures=[]
const browser=await chromium.launch(process.env.CHROME_PATH?{headless:true,executablePath:process.env.CHROME_PATH}:{channel:'chrome',headless:true})
const button=(page,name)=>page.getByRole('button',{name,exact:true})
async function exportFile(page,kind){
 await button(page,'Экспорт').click()
 const dialog=page.locator('.export-dialog')
 await button(dialog,kind).click()
 if(kind==='MP4')await dialog.getByRole('combobox',{name:'Разрешение',exact:true}).selectOption('720')
 const [download]=await Promise.all([
  page.waitForEvent('download',{timeout:240000}),
  button(dialog,'Скачать '+(kind==='Проект'?'проект':kind)).click()
 ])
 const data=await readFile(await download.path())
 await button(dialog,'Закрыть').click()
 return data
}
async function inspect(page,data,file,seconds,vertical){
 const input=new Input({formats:[MP4],source:new BufferSource(data)})
 const video=await input.getPrimaryVideoTrack()
 assert.ok(video)
 const stats=await video.computePacketStats()
 const dur=await input.computeDuration()
 assert.ok(Math.abs(dur-seconds)<.03,'Duration '+dur)
 assert.equal(stats.packetCount,seconds*(seconds===60?12:24))
 assert.equal((await input.getAudioTracks()).length,0)
 input.dispose()
 const w=vertical?720:1280
 const h=vertical?1280:720
 const result=await page.evaluate(async({data,seconds})=>{
  const v=document.createElement('video')
  v.muted=true
  v.playsInline=true
  const loaded=new Promise((ok,fail)=>{
   v.onloadeddata=ok
   v.onerror=()=>fail(Error(v.error?.message))
  })
  v.src='data:video/mp4;base64,'+data
  await loaded
  const cols=seconds<=4?4:10
  const rows=seconds<=4?3:6
  const cw=seconds<=4?Math.round(v.videoWidth*.34):144
  const ch=seconds<=4?Math.round(v.videoHeight*.34):256
  const canvas=document.createElement('canvas')
  canvas.width=cols*cw
  canvas.height=rows*ch
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const samples=new Set()
  for(let i=0;i<cols*rows;i++){
   const seek=new Promise((ok,fail)=>{v.onseeked=ok; v.onerror=()=>fail(Error(v.error?.message))})
   v.currentTime=(i+.28)*seconds/(cols*rows)
   await seek
   const x=i%cols*cw,y=Math.floor(i/cols)*ch
   ctx.drawImage(v,x,y,cw,ch)
   const arr=ctx.getImageData(x,y,cw,ch).data
   let sum=0
   for(let p=0;p<arr.length;p+=28)sum+=arr[p]+arr[p+1]+arr[p+2]
   if(sum<100*arr.length/28)throw Error('Dark frame at '+v.currentTime)
   samples.add(sum)
  }
  return {w:v.videoWidth,h:v.videoHeight,samples:samples.size,sheet:canvas.toDataURL('image/jpeg',.94).split(',')[1]}
 },{data:data.toString('base64'),seconds})
 assert.equal(result.w,w)
 assert.equal(result.h,h)
 assert.ok(result.samples>=(seconds<=4?10:29),'Distinct frames '+result.samples)
 await writeFile(work+'/'+file+'.jpg',Buffer.from(result.sheet,'base64'))
 await writeFile(output+'/'+file+'.mp4',data)
 console.log(file,w,h,Math.round(dur*100)/100+'s',stats.packetCount,'кадров ·',data.length,'байт')
}
async function verifyWave(page){
 const frames=async()=>JSON.parse(gunzipSync(await exportFile(page,'Проект'))).scenes[0].frames
 const before=await frames()
 assert.equal(before.length,72)
 await button(page,'Кадр 8').click()
 await button(page,'Кадр 20').click({modifiers:['Shift']})
 await page.keyboard.press('Shift+t')
 const panel=page.locator('.tween-parts')
 for(const name of ['Левая рука','Левая кисть','Голова'])
  await panel.getByRole('checkbox',{name,exact:true}).check()
 await panel.getByRole('combobox',{name:'Кривая перехода',exact:true}).selectOption('out')
 await button(panel,'Применить · 11').click()
 const after=await frames()
 assert.equal(after.length,before.length)
 for(let i=0;i<before.length;i++){
  if(i<=7||i>=19){assert.deepEqual(after[i],before[i]);continue}
  const a=before[i].layers[0],b=after[i].layers[0]
  assert.notDeepEqual(a.rig.u.la,b.rig.u.la)
  for(const key of ['ra','rl','ll','feet'])assert.deepEqual(a.rig.u[key],b.rig.u[key])
  assert.equal(a.rig.q.blinkL,b.rig.q.blinkL)
  assert.equal(a.rig.q.smile,b.rig.q.smile)
  assert.equal(a.x,b.x)
  assert.equal(after[i].ticks,before[i].ticks)
 }
 await page.keyboard.press('Control+z')
 assert.deepEqual(await frames(),before)
 console.log('Ключи 8–20, другая кривая, проверены 11 промежуточных рисунков и отмена.')
}
async function run(day,portrait=false,wave=false){
 const name=wave?'walk-and-wave':day?'rest-ilya':portrait?'duet-portrait':'duet-preview'
 const page=await browser.newPage({viewport:portrait?{width:390,height:844}:{width:1400,height:840},hasTouch:portrait,acceptDownloads:true})
 page.setDefaultTimeout(20000)
 page.on('pageerror',err=>failures.push(err.message))
 await page.route('**/api/**',route=>{
  if(!['GET','HEAD'].includes(route.request().method())){failures.push('Unexpected request');return route.abort()}
  return route.continue()
 })
 await page.addInitScript(()=>localStorage.setItem('slonyata.first-tour.v1','done'))
 try{
  await page.goto('http://127.0.0.1:'+(process.env.STUDIO_PORT||8080))
  await button(page,'Проекты').waitFor()
  if(day){
   await button(page,'Проекты').click()
   await button(page,'Примеры').click()
   await button(page,'Открыть пример «День отдыха»').click()
   await page.locator('.projects-dialog').waitFor({state:'hidden'})
   await button(page,'Заменить персонажа').click()
   await button(page.locator('.cast-grid'),'Илья').click()
   const doc=await exportFile(page,'Проект')
   const saved=JSON.parse(gunzipSync(doc))
   assert.equal(saved.scenes.length,9)
   const actors=saved.scenes.flatMap(x=>x.frames.flatMap(f=>f.layers.filter(l=>l.kind==='actor')))
   assert.ok(actors.length>400&&actors.every(a=>a.rig&&a.character==='ilya'))
   await writeFile(output+'/rest-ilya.slon',doc)
  }else{
   await page.locator('[data-project-file]').setInputFiles('release/'+(wave?name:portrait?'duet-portrait':'duet')+'.slon')
   await page.getByText('Открыта копия проекта',{exact:true}).waitFor()
  }
  if(wave)await verifyWave(page)
  const data=await exportFile(page,'MP4')
  await inspect(page,data,name,day?60:wave?3:4,day||portrait)
 }catch(err){
  await page.screenshot({path:work+'/'+name+'-err.png'})
  throw err
 }finally{await page.close()}
}
try{
 if(process.argv.includes('--wave'))await run(false,false,true)
 else{
  if(!process.argv.includes('--day')){
   await run(false)
   await run(false,true)
  }
  if(!process.argv.includes('--duet'))await run(true)
 }
 assert.deepEqual(failures,[])
}finally{await browser.close()}
