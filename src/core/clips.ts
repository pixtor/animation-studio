import {clamp,copyFrame,formats,makeBackground,round,uid} from './model'
import type {Actor,Frame,Layer,Media,Project,Scene} from './model'
import {sample} from './timing'
import type {Timing} from './timing'
import {getSlots,catalog} from '../art/vector'
import type {Changes,Part} from '../art/vector'

export type Contents='frames'|'layer'|'face'
export interface SavedClip {
 title:string
 id:string
 content:Contents
 project:Project
}
export const contentNames:Record<Contents,string>={frames:'Все слои и фон',layer:'Выбранный слой',face:'Только мимика'}
const expressive:Part[]=['head','eyes','brows','mouth']
function expression(a:Actor){
 const slots=getSlots(catalog(a.set)[a.index],a.changes),result:Changes={}
 for(const part of expressive){
  const values=slots[part]?.values
  if(values)result[part]={...a.changes[part],values:{...values}}
 }
 return result
}
function onlyAssets(frames:Frame[],doc:Project){
 const media:Project['media']={}
 for(const f of frames){
  const bg=doc.media[f.bg.source]
  if(bg)media[bg.id]=bg
  for(const l of f.layers)if(l.kind==='image')media[l.source]=doc.media[l.source]
 }
 return media
}
export function capture(doc:Project,scene:Scene,from:number,to:number,layerId:string|null,content:Contents,name:string):SavedClip{
 const title=name.trim().slice(0,70)
 if(!title)throw Error('Дайте пресету название')
 const frames=scene.frames.slice(from,to+1).map(f=>{
  if(content==='frames')return copyFrame(f)
  const l=f.layers.find(x=>x.id===layerId)
  if(!l||l.hidden)throw Error('На части кадров слой скрыт или отсутствует. Измените выделение или сохраните все слои.')
  if(content==='face'&&l.kind!=='actor')throw Error('Выберите Эмиля для сохранения мимики')
  const item={...l,locked:false}
  if(content==='face'&&item.kind==='actor'){
   item.changes=expression(item)
   if(!item.changes.head)throw Error('В одном из кадров нет настраиваемой головы')
  }
  return {...copyFrame(f),layers:[item],bg:makeBackground('transparent')}
 })
 const project:Project={...doc,title,id:uid(),media:onlyAssets(frames,doc),scenes:[{id:uid(),name:title,frames}],sounds:[]}
 return {id:uid(),title,content,project}
}
export function restoreClip(doc:Project,content:Contents='frames'):SavedClip{
 if(doc.scenes.length!==1)throw Error('Откройте весь проект через меню и сохраните нужную сцену как пресет.')
 const frames=doc.scenes[0].frames
 const layer=frames[0].layers[0]
 if(content!=='frames'&&(!layer||frames.some(f=>f.layers.length!==1||f.layers[0].id!==layer.id)))throw Error('Неполная последовательность слоя')
 return capture(doc,doc.scenes[0],0,frames.length-1,layer?.id??null,content,doc.title)
}
export interface Fragment {
 frames:Frame[]
 layer:string|null
 media:Record<string,Media>
}
function safeMap(keys:string[]){
 return new Map([...new Set(keys)].map(key=>[key,uid()]))
}
/** Re-key imported assets and layer tracks so pasting from another project
 * cannot change an existing item. Only a selected actor is explicitly linked. */
export function pasteClip(clip:SavedClip,doc:Project,base:Frame,target:Layer|undefined,plan:Timing&{dx:number;dy:number;attach:boolean},over?:Frame[]):Fragment{
 const template=clip.project,source=template.scenes[0].frames
 const parts=sample(source.map(f=>f.ticks),doc.fps/template.fps,plan,over)
 const ids=safeMap(source.flatMap(f=>f.layers.map(l=>l.id)))
 const images=safeMap(Object.keys(template.media)),media:Project['media']={}
 for(const [old,id]of images){
  const img=template.media[old]
  if(doc.media[old]?.data===img.data)images.set(old,old)
  else media[id]={...img,id}
 }
 const [w,h]=formats[doc.format],[sw,sh]=formats[template.format],factor=Math.min(w/sw,h/sh)
 const transfer=(l:Layer):Layer=>{
  const result={...l,id:ids.get(l.id)!,x:round(l.x*w/sw),y:round(l.y*h/sh),scale:clamp(round(l.scale*factor),.01,16)}
  if(result.kind==='image')result.source=images.get(result.source)!
  return result
 }
 const face=clip.content==='face'
 const first=source[parts[0].index].layers[0]
 const single=clip.content!=='frames'
 const attach=single&&(face||plan.attach&&target?.kind===first.kind)
 if(face&&target?.kind!=='actor')throw Error('Сначала выберите слой Эмиля')
 if(attach&&target?.locked)throw Error('Сначала разблокируйте слой')
 if(!single&&over)throw Error('Для целой сцены выберите вставку или замену')
 const layer=attach?target!.id:single?ids.get(first.id)!:null
 const frames=parts.map(({index,ticks,source:under,progress})=>{
  const original=source[index]
  const f=under??base
  if(!single){
   return {...copyFrame(original),ticks,layers:original.layers.map(transfer),bg:{...original.bg,source:images.get(original.bg.source)??original.bg.source}}
  }
  const subject=original.layers[0]
  const match=attach?f.layers.find(l=>l.id===layer):undefined
  if(attach&&(!match||match.locked))throw Error('Выбранный слой должен быть доступен во всём фрагменте')
  let item=transfer(subject)
  if(face&&match?.kind==='actor'&&subject.kind==='actor'){
   const changes={...match.changes}
   for(const k of expressive)delete changes[k]
   item={...match,changes:{...changes,...expression(subject)}}
  }else if(match){
   item={...item,id:match.id,name:match.name,x:round(match.x+(subject.x-first.x)*w/sw),y:round(match.y+(subject.y-first.y)*h/sh),
    scale:clamp(round(match.scale*subject.scale/first.scale),.01,16),angle:match.angle+subject.angle-first.angle}
  }
  if(!face){item.x=round(item.x+plan.dx*progress);item.y=round(item.y+plan.dy*progress)}
  const layers=attach?f.layers.map(l=>l.id===layer?item:l):[...f.layers,item]
  return {...copyFrame(f),ticks,layers}
 })
 return {frames,layer,media}
}
