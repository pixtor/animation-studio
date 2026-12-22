import fs from 'node:fs/promises'
import path from 'node:path'
import {gunzipSync} from 'node:zlib'
import {createCanvas,Path2D,Image,GlobalFonts}from '@napi-rs/canvas'
import {setLibrary,catalog,getSlots} from '../src/art/vector.ts'
import {loadImage} from '../src/art/resources.ts'
import {drawFrame} from '../src/art/paint.ts'
import {restDay} from '../src/core/restDay.ts'
import {totalTicks,positionAt,formats} from '../src/core/model.ts'
import {validate} from '../src/core/validation.ts'
globalThis.Path2D=Path2D
globalThis.Image=Image
globalThis.document={createElement:()=>createCanvas(330,330)}
setLibrary(JSON.parse(gunzipSync(await fs.readFile('public/actors/emil.v1.bin'))))
for(const font of ['inter','manrope'])for(const subset of ['cyrillic','latin']){
 GlobalFonts.registerFromPath(path.resolve(`node_modules/@fontsource-variable/${font}/files/${font}-${subset}-wght-normal.woff2`),font==='inter'?'Inter':'Manrope')
}
const doc=validate(restDay())
console.log(doc.scenes.map(s=>s.frames.length),totalTicks(doc),doc.sounds)
const sceneIds=new Set(doc.scenes.flatMap(x=>x.frames.map(f=>f.bg.source)))
for(const k of sceneIds)await loadImage(k,path.resolve('public/scenes/'+k+'.webp'))
const requested=process.argv.slice(2).map(Number)
const times=requested.length?requested:Array.from({length:60},(_,i)=>i+.46)
const n=requested.length?Math.min(times.length,5):10,w=requested.length?220:123,h=Math.round(w*16/9)
const cv=createCanvas((w+2)*n,(h+2)*Math.ceil(times.length/n))
const ctx=cv.getContext('2d')
ctx.fillStyle='#fffded';ctx.fillRect(0,0,cv.width,cv.height)
const frame=createCanvas(w,h)
for(const [i,t] of times.entries()){
 const f=positionAt(doc,Math.round(t*doc.fps)).frame
 drawFrame(frame,f,formats[doc.format])
 ctx.drawImage(frame,i%n*(w+2),Math.floor(i/n)*(h+2))
}
await fs.mkdir('.studio-checks',{recursive:true})
await fs.writeFile('.studio-checks/rest-sheet.jpg',cv.toBuffer('image/jpeg',96))
