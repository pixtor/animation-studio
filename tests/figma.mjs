import fs from 'node:fs/promises'
import path from 'node:path'
import {gunzipSync} from 'node:zlib'
import {createCanvas,Path2D} from '@napi-rs/canvas'
import sharp from 'sharp'
import {setLibrary,catalog,drawComponent} from '../src/art/vector.ts'

globalThis.Path2D=Path2D
setLibrary(JSON.parse(gunzipSync(await fs.readFile('public/actors/emil.v1.bin'))))
let failures=0, measured=[]
await fs.mkdir('.studio-checks',{recursive:true})
for (const dir of process.argv.slice(2)){
 for(const file of await fs.readdir(dir)){
  const m=file.match(/^([a-zA-Z]+)(\d+)\.png$/)
  if(!m)continue
  const rest=Number(m[2])/10
  const master=m[1]==='rest'?catalog(rest<90?'rest':'decors')[rest<90?rest:rest-90]:catalog(m[1])[Number(m[2])]
  if(!master)continue
  const img=sharp(path.join(dir,file)).ensureAlpha(), {width:w,height:h}=await img.metadata()
  const ref=await img.raw().toBuffer(),cv=createCanvas(w,h),ctx=cv.getContext('2d')
  ctx.scale(w/master.w,h/master.h)
  drawComponent(ctx,master)
  const out=ctx.getImageData(0,0,w,h).data
  let err=0,area=0,bad=0,drawn=0,spill=0
  for(let i=0;i<ref.length;i+=4){
    const a=ref[i+3]/255,b=out[i+3]/255
    if(a+b===0)continue
    area+=a;drawn+=b;if(b>.043&&a===0)spill++
    let d=Math.abs(a-b)
    for(let j=0;j<3;j++)d+=Math.abs(a*ref[i+j]-b*out[i+j])/255
    err+=d/4
    if(d>.8)bad++
  }
  const stat={file,spill:+(100*spill/area).toFixed(2),delta:+(100*err/area).toFixed(2),coverage:+(drawn/area).toFixed(3),mismatch:+(100*bad/area).toFixed(2)}
  measured.push(stat)
  if(stat.delta>1.3||stat.mismatch>3||stat.spill>3)failures++
  await fs.writeFile('.studio-checks/ref-'+file,cv.toBuffer('image/png'))
 }
}
measured.sort((a,b)=>b.delta-a.delta)
await fs.writeFile('.studio-checks/compare.json',JSON.stringify(measured,null,2))
console.table(measured.slice(0,12))
console.log('Проверено',measured.length,'расхождений сверх допуска',failures)
if(failures||!measured.length)process.exitCode=1
