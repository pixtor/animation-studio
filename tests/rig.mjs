import fs from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {createCanvas,Path2D} from '@napi-rs/canvas'
import {catalog,setLibrary,drawComponent,armJoints} from '../src/art/vector.ts'
import {articulated} from '../src/art/rig.ts'
globalThis.Path2D=Path2D
setLibrary(JSON.parse(gunzipSync(await fs.readFile('public/actors/emil.v1.bin'))))
export function report(){
 for(const set of ['walk','poses','actions','rest']){
  const entries=catalog(set)
  const n=entries.map(c=>Object.keys(armJoints(c)).length)
  console.log(set,n.filter(v=>v===2).length,n.filter(v=>v===1).length,n.filter(v=>v===0).length)
 }
}
export async function sheet(name,items,changes,withGuides=false,w=290,h=305,k=.66){
 const cv=createCanvas(changes.length*w,items.length*h),ctx=cv.getContext('2d')
 for(const [row,[set,index]] of items.entries()){
  const c=catalog(set)[index]
  for(const [col,ed] of changes.entries()){
   const x=col*w,y=row*h
   const ch=typeof ed==='function'?ed(c):ed
   ctx.save();ctx.translate(x,y)
   ctx.fillStyle=(col+row)%2===0?'#f1f5fb':'#e6efee';ctx.fillRect(0,0,w,h)
   ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
   ctx.translate(w/2,h/2);ctx.scale(k,k);ctx.translate(-c.w/2,-c.h*.349)
   drawComponent(ctx,c,ch)
   if(withGuides)for(const [part,joints] of Object.entries(armJoints(c,ch))){
    const [sx,sy,ex,ey,wx,wy]=articulated(joints,ch[part])
    ctx.lineWidth=1.75;ctx.strokeStyle=part==='leftArm'?'#ff1174':'#21d1e8';ctx.fillStyle=ctx.strokeStyle
    ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex,ey);ctx.lineTo(wx,wy);ctx.stroke()
    for(const [x,y]of [[sx,sy],[ex,ey],[wx,wy]]){ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill()}
   }
   ctx.restore()
  }
 }
 await fs.writeFile('.studio-checks/'+name+'.png',cv.toBuffer('image/png'))
}
if(process.argv[1]?.endsWith('rig.mjs')){
 report()
 const edits=[{}, {leftArm:{angle:-23,bend:37}},{leftArm:{angle:-43,bend:-33}},{leftArm:{angle:35,bend:15}}]
 await sheet('r-arm',[['poses',0],['poses',2],['poses',28],['walk',11],['walk',75]],edits,false,370,283,.63)
 await sheet('r-joints',[['poses',0],['poses',2],['poses',28],['walk',11],['walk',75]],edits,true,370,283,.63)
}
