/**
 * Compile read-only Figma component exports into a local editable vector library.
 * Usage: node --import tsx tools/studio/pack.mjs path/to/<batch> ... (directories or ZIPs)
 * Every emitted contour is from Figma. No raster actor, tracing or external requests.
 */
import fs from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {attachArms} from './bindArms.mjs'
import {preserveVariants,lockFile} from './compat.mjs'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { unzipSync } from 'fflate'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { drawComponent, setLibrary, getSlots } from '../../src/art/vector.ts'

globalThis.Path2D = Path2D
const args=process.argv.slice(2)
const dryRun=args.includes('--check'),batches=args.filter(x=>x!=='--check')
if (!batches.length) throw Error('Укажите каталог с шестью ZIP или пути к выгрузкам Figma')
if(batches.length===1 && (await fs.stat(batches[0])).isDirectory()){
 const base=batches[0]
 if(!(await fs.stat(path.join(base,'state.json')).catch(()=>null))){
  batches.splice(0,1,...['01-actors','02-motion','03-faces','04-hands','05-parts','06-scenes'].map(k=>path.join(base,k+'.zip')))
 }
}
const orderFile=fileURLToPath(new URL('./figma/order.json',import.meta.url))
const order=JSON.parse(await fs.readFile(orderFile,'utf8'))
let currentPaths=[]
const data={version:1,paths:[],paints:[],nodes:[],sets:{},sources:{}}
const paintMap=new Map(), pathMap=new Map(), nodeMap=new Map()
function register(array,index,obj){
 const id=typeof obj==='string'?obj:JSON.stringify(obj)
 if(!index.has(id)){index.set(id,array.length);array.push(obj)}
 return index.get(id)
}
const quantize = (x,precision=100)=>Math.round(x*precision)/precision
function matrix(m) {
 if(!m)return
 const v=m.map((t,i)=>quantize(t,i<4?100000:1000))
 if(v[0]===1&&v[1]===0&&v[2]===0&&v[3]===1){
  if(v[4]===0&&v[5]===0)return
  return v.slice(4)
 }
 return v
}
const roundPath=s=>s.replace(/[-+]?(?:\d*\.\d+|\d+)(?:[eE][+-]?\d+)?/g,x=>String(quantize(Number(x),100))).replace(/\s*([MLCZQAHVTS])\s*/ig,'$1').replace(/ -/g,'-')
const faceAngles=['Анфас','Три четверти','Профиль','Небольшой поворот','Почти профиль']
const allowed=['poses','actions','sport','press','curlProfile','toast','mug','props','walk','head','hand','right','left','leg','shoes','watch','torso']
function extractSlot(n,side,view,root){
 if(root)return
 if(n.moving)return {part:n.rig.part,set:'',values:{}}
 const v=n.v||{}, name=n.n
 function id(part,set=part){return {part,set,values:v}}
 if(v.Поворот && v.Эмоция)return id('head')
 if(name==='Голова'&&v.Эмоция&&v.Ракурс){
  const yaw={'Анфас':'Анфас','Три четверти':'¾ влево','Профиль':'Профиль влево'}[v.Ракурс]
  if(yaw)return {part:'head',set:'head',values:{Поворот:yaw,Эмоция:v.Эмоция}}
 }
 if(name==='Бутылка в нише')return id('bottle','')
 if(name==='Дисплей')return id('display','')
 if(v.Рука && v.Жест)return id((v.Рука==='Левая'?'left':'right')+'Hand','hand')
 if(v.Изгиб && name==='Брови')return id('brows','brows'+view)
 if(v.Форма && name==='Рот')return id('mouth','mouth'+[0,1,2,0,3][view])
 if(v.Взгляд && name==='Глаза')return id('eyes','eyes'+view)
 if(v.Сгиб&&v.Ракурс&&side){
  if(/^(Правая|Левая) рука/i.test(name)&&Math.abs(n.w/n.h-742/600)<.008)return id(side+'Arm',side)
  if(/^(Правая|Левая) нога/i.test(name)&&Math.abs(n.w/n.h-680/520)<.008)return id(side+'Leg','leg')
 }
 if(side&&v.Ракурс&&v.Фаза&&/кроссовок|обувь/i.test(name))return id(side+'Foot','shoes')
 if(name==='Коврик и тени')return id('mat','')
 if(name==='Зал')return id('saloon','')
 if(name==='Предмет')return id('item','')
 if(name==='Часы')return id('watch','watch')
}
function layer(n,pt,ct,scope={},root=false){
 const side=/^прав[аы]/i.test(n.n)?'right':/^лев[аы]/i.test(n.n)?'left':scope.side
 const view=(n.n==='Мимика'||n.n==='Голова')&&n.v?.Ракурс?Math.max(0,faceAngles.indexOf(n.v.Ракурс)):scope.view||0
 const o={}
 const m=matrix(n.m)
 if(m)o.m=m
 const slot=extractSlot(n,side,view,root)
 if(slot)o.slot=slot
 if(n.rig)o.rig=n.rig
 if(n.bound||n.moving)o.bound=true
 if(n.a!==undefined&&n.a!==1)o.a=n.a
 if(n.mask)o.mask=true
 if(n.clip)o.clip=true
 if(n.f?.length&&!n.fill){
  if(n.text){o.text=n.text;o.font=n.font;o.color=ct[n.f[0]]}
  else o.rect=ct[n.f[0]]
 }
 const d=[]
 let size=!!(n.clip||slot||o.rect!==undefined||n.text)
 const painting=[[n.f,n.fill],[n.s,n.stroke]]
 // Figma text outlines lie behind the glyph interiors, unlike a vector stroke.
 if(n.t==='TEXT')painting.reverse()
 for(const [colors,strokes] of painting){
  if(!strokes?.length)continue
  for(const color of (n.mask?[0]:colors)){
   const ink=ct[color]
   if(typeof data.paints[ink]!=='string')size=true
   for(const p of strokes)d.push(ink,Math.sign(p)*(pt[Math.abs(p)-1]+1))
  }
 }
 if(d.length)o.d=d
 if(size){o.w=n.w;o.h=slot?.part==='head'&&n.v?.Ракурс?n.w*224/220:n.h}
 if(n.c?.length){
  o.c=n.c.map(c=>layer(c,pt,ct,{side,view})).filter(i=>i>=0)
  if(!o.c.length)delete o.c
 }
 if(!root&&!o.slot&&!o.c&&!o.d&&o.rect===undefined&&!o.text)return -1
 return register(data.nodes,nodeMap,o)
}
function record(set,node,pt,ct,values=node.v||{}){
 attachArms(set,node,currentPaths)
 const item={id:node.id,w:node.w,h:node.h,values,index:layer(node,pt,ct,{},true)}
 const list=(data.sets[set]??=[])
 list.push(item)
}

for(const batch of batches){
 const file=batch.endsWith('.zip')?unzipSync(await fs.readFile(batch),{filter:x=>x.name==='state.json'})['state.json']:await fs.readFile(path.join(batch,'state.json'))
 const raw=JSON.parse(new TextDecoder().decode(file))
 currentPaths=raw.paths
 if(raw.version!==1)throw Error('Неверный формат экспорта '+batch)
 if(Object.keys(raw.warnings).length)throw Error('Проверьте неподдерживаемые слои в Figma · '+JSON.stringify(raw.warnings))
 const ct=raw.paints.map(p=>register(data.paints,paintMap,p))
 const pt=raw.paths.map(s=>register(data.paths,pathMap,roundPath(s)))
 for(const [name,roots] of Object.entries(raw.roots)){
  if(/^rest\d+$/.test(name)){
   const i=Number(name.slice(4)), node=roots[0]
   const parts=node.n.split(' / ')
   if(i<90){
    record('rest',node,pt,ct,{Действие:parts[1],Фаза:parts[2]})
   }else{
    record('decors',node,pt,ct,{Предмет:parts.slice(-1)[0]})
    if(i===92||i===105){
     // The empty niche and the bare watch let the editor put bottles or a
     // separate readout on their own editable layers for a close-up.
     const obj={...node,c:node.c.filter(a=>a.n!=='Бутылка в нише'&&a.n!=='Дисплей')}
     record('bases',obj,pt,ct,{Предмет:i===92?'Пустой кулер':'Часы без циферблата'})
    }
   }
   continue
  }
  if(!allowed.includes(name)&&!(/^(eyes|mouth|brows)\d$/.test(name)))continue
  if(roots.length!==raw.sets[name][1]||data.sets[name])throw Error('Неполная или повторная выгрузка '+name)
  data.sources[name]=raw.sets[name][0][0]
  for(const n of roots)record(name,n,pt,ct)
 }
 // Reuse the same full front body with the thirteen curl positions. The two
 // shoulder anchors are defined on the Figma components, in their own frames.
 if(raw.roots.curl){
  const front=raw.roots.poses.find(n=>n.v.Поза==='Анфас'&&n.v.Разворот==='Прямой')
  for(const arm of raw.roots.curl) {
   const n=structuredClone(front),at=n.c.findIndex(a=>a.n==='Правая рука'),[, , , ,x,y]=n.c[at].m
   n.c[at]={...arm,m:[1,0,0,1,x+371-149,y+238-126],n:'Подъём с гантелью'}
   n.id=arm.id
   record('curls',n,pt,ct,arm.v)
  }
  data.sources.curls=raw.sets.curl[0][0]
  for(const arm of raw.roots.mug){
   const b=structuredClone(raw.roots.toast[0]),i=b.c.findIndex(a=>a.v?.Подъём)
   b.c[i]={...arm,m:b.c[i].m,n:b.c[i].n}
   b.id=arm.id
   record('toasts',b,pt,ct,arm.v)
  }
  data.sources.toasts=raw.sets.mug[0][0]
 }
}
preserveVariants(data.sets,order)
setLibrary(data)
// Figma's renderBounds may include invisible instance frames beyond the ink.
// A short alpha pass makes the editor's handles hug the actual silhouette.
const cv=createCanvas(800,800),ctx=cv.getContext('2d',{willReadFrequently:true})
function measure(c){
 const fit=Math.min(1.5,700/Math.max(c.w,c.h)),w=Math.ceil(c.w*fit)+100,h=Math.ceil(c.h*fit)+100
 ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(50,50);ctx.scale(fit,fit)
 drawComponent(ctx,c)
 ctx.restore()
 const p=ctx.getImageData(0,0,w,h).data
 let x1=w,x2=-1,y1=h,y2=-1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(p[4*(y*w+x)+3]<28)continue
  if(x<x1)x1=x
  if(x>x2)x2=x
  if(y<y1)y1=y
  if(y>y2)y2=y
 }
 if(x2<x1||y2<y1)return null
 return [(x1-50)/fit,(y1-50)/fit,(x2-x1+1)/fit,(y2-y1+1)/fit].map(x=>quantize(x,10))
}
let empty=0, slots=0
for(const [set,list] of Object.entries(data.sets)){
 for(const c of list){
  c.box=measure(c)
  if(!c.box){
   c.box=[0,0,c.w,c.h]
   console.warn('Пустой вариант',set,c.id,c.values)
   empty++
  }
  const options=getSlots(c)
  slots+=Object.keys(options).length
 }
}
if(empty>1)throw Error('Проверьте пустые компоненты')
const json=JSON.stringify(data)
const payload=gzipSync(json,{level:9})
console.log({components:Object.values(data.sets).flat().length,paths:data.paths.length, nodes:data.nodes.length,editableInstances:slots,mb:quantize(json.length/1e6),packed:payload.length})
const next=lockFile(data.sets)
if (!dryRun) {
 await fs.mkdir('public/actors',{recursive:true})
 const out='public/actors/emil.v1.bin'
 await fs.writeFile(out+'.tmp',payload)
 await fs.writeFile(orderFile+'.tmp',next)
 await fs.rename(orderFile+'.tmp',orderFile)
 await fs.rename(out+'.tmp',out)
} else {
 console.log('Совместимость проверена. Библиотека и порядок вариантов на диске не изменены.')
}
