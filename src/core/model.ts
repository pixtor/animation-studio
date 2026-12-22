import {current,isDraft} from 'immer'
import type { Changes } from '../art/vector'
import {characters, cycle, neutral, setFace} from '../rig'
import type {CharacterId, RigPose} from '../rig'
import {locationUsable} from '../rig/catalog'
import {placeActors} from '../rig/places'
import locations from '../data/locations.json'

export type Format='16:9'|'9:16'|'1:1'|'4:3'|'4:5'|'21:9'
export const formats:Record<Format,[number,number]>={
 '16:9':[1920,1080],'9:16':[1080,1920],'1:1':[1080,1080],'4:3':[1440,1080],'4:5':[1080,1350],'21:9':[2520,1080]
}
export const fpsOptions=[6,8,10,12,15,16,20,24,25,30,48,50,60]
export const scenes=locations.filter(item=>locationUsable(item.id))
export const byLocation=new Map(locations.map(item=>[item.id,item]))
export const bodies=['poses','walk','actions','sport','curls','press','curlProfile','toasts','rest'] as const
export type Body=typeof bodies[number]
export type ShapeKind='oval'|'box'|'star'|'burst'|'heart'|'arrow'|'triangle'|'line'|'cloud'|'lightning'
export type TextStyle='text'|'subtitle'|'speech'|'thought'|'tag'|'title'
export type Point={x:number;y:number}
export interface Background {
  source:string; color:string; x:number; y:number; zoom:number; flip:boolean;fit:'cover'|'contain';extend?:boolean
}
export type Media={id:string;name:string;data:string;kind:'audio'|'image';duration?:number}
// Without a sceneId, start uses the project clock (including older .slon files).
// A loop repeats the trimmed source until its scene or the whole film ends.
export type Sound={id:string;media:string;name:string;sceneId?:string;loop?:boolean;start:number;trim:number;length:number;gain:number;muted:boolean;fadeIn:number;fadeOut:number}
export const maxSounds=300
export interface Transform extends Point {
  scale:number; angle:number; opacity:number; flip:boolean
}
interface Base extends Transform {
 id:string; name:string; locked:boolean; hidden:boolean
}
export interface Actor extends Base {
 kind:'actor';character:CharacterId;set:Body;index:number;changes:Changes;shadow:boolean
 // Each anatomical arm can be composited immediately above a foreground prop.
 armsOver?:Partial<Record<'ra'|'la',string>>
 rig?:RigPose
 movement?:import('../rig/choreo/editMotion').MotionSource
 motion?:{kind:'walk'|'run';phase:number}
}
export interface Caption extends Base {
 kind:'text';style:TextStyle; text:string;color:string;back:string;size:number;width:number;
 font:'Inter'|'Manrope'|'Georgia'|'monospace';bold:boolean;italic:boolean;align:'left'|'center'|'right';tail:number
}
export interface Decor extends Base {kind:'decor';set:'decors'|'bases';index:number;performer?:CharacterId}
export interface Picture extends Base {kind:'image';source:string;w:number;h:number}
export interface Shape extends Base {kind:'shape';shape:ShapeKind;w:number;h:number;color:string;outline:string;weight:number;round:number}
export interface Stroke extends Base {kind:'stroke';points:Point[];size:number;color:string;w:number;h:number}
export type Layer=Actor|Caption|Decor|Picture|Shape|Stroke
export interface Frame {id:string;ticks:number;bg:Background;layers:Layer[]}
export interface Scene {id:string;name:string;frames:Frame[];story?:import('../rig/choreo/script.mjs').StorySource}
export interface Project {
 version:1;id:string; title:string; fps:number;format:Format;scenes:Scene[];sounds:Sound[];media:Record<string,Media>
}
export const uid=()=>{
 const id=crypto.getRandomValues(new Uint32Array(2))
 return 's'+id[0].toString(36)+id[1].toString(36)
}
export const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))
export const round=(n:number,k=1000)=>Math.round(n*k)/k
export const makeBackground=(source='solid',color='#ffffff'):Background=>({
 source,color,x:.5,y:byLocation.get(source)?.offset??.5,zoom:1,flip:false,fit:'cover'
})
export function base(name:string,format:Format):Base{
 const [w,h]=formats[format]
 return {id:uid(),name,locked:false,hidden:false,x:w/2,y:h/2,scale:1,angle:0,opacity:1,flip:false}
}
export function actor(format:Format,set:Body='poses',index=2):Actor {
 const a=base('Эмиль',format)
 a.y=formats[format][1]*.527
 a.scale=format==='9:16'?1.1:.88
 return {...a,kind:'actor',character:'emil',set,index,changes:{},shadow:true}
}
// Imported projects retain their original Figma component references.
export function castActor(format:Format,id:CharacterId='emil',pose?:RigPose):Actor{
 const name=characters.find(item=>item.id===id)?.name??'Эмиль'
 return {...actor(format),name,character:id,rig:pose??neutral(id),...(pose?.gait?{motion:{...pose.gait}}:{})}
}
export function layerText(format:Format,style:TextStyle):Caption{
 const [w,h]=formats[format],big=style==='title',bubble=style==='thought'||style==='speech'
 const text=big?'Слонята':style==='subtitle'?'Текст субтитров':style==='thought'?'Хм…':style==='tag'?'Глава 1':bubble?'Привет!':'Новый текст'
 return {...base('Текст',format),kind:'text',style,text,
  x:bubble?w*.69:w/2,y:bubble?h*.23:style==='subtitle'?h*.86:h*.32,
  color:bubble?'#202337':'#ffffff',back:bubble?'#ffffff':style==='tag'?'#6c4df6':'#161926',
  size:big?144:style==='subtitle'?64:78,width:Math.min(bubble?w*.42:w*.83,big?1560:1160),
  font:big?'Manrope':'Inter',bold:true,italic:false,align:'center',tail:-.56}
}
export const shapeNames:Record<ShapeKind,string>={box:'Прямоугольник',oval:'Эллипс',star:'Звезда',burst:'Вспышка',heart:'Сердце',arrow:'Стрелка',triangle:'Треугольник',line:'Линия',cloud:'Облако',lightning:'Молния'}
export function shape(format:Format,k:ShapeKind):Shape{
 const palette:Record<ShapeKind,string>={box:'#7462ea',oval:'#23b6b1',star:'#ffc53e',burst:'#ff872b',heart:'#ef5073',arrow:'#6a50e9',triangle:'#5a97e8',line:'#2c3142',cloud:'#c0defd',lightning:'#ffb842'}
 return {...base(shapeNames[k],format),kind:'shape',shape:k,w:k==='arrow'||k==='line'?420:310,h:k==='line'?12:k==='arrow'?170:k==='cloud'?230:310,color:palette[k],outline:'#28243a',weight:0,round:k==='box'?24:0}
}
export function frame(bg=makeBackground(),layers:Layer[]=[]):Frame{return {id:uid(),ticks:1,bg,layers}}
export function newScene(format:Format,number=1,withActor=true,bg=makeBackground()):Scene{
 return {id:uid(),name:'Сцена '+number,frames:[frame(bg,withActor?[castActor(format)]:[])]}
}
export function project(title='Новый мультфильм',format:Format='16:9',fps=12,withActor=true):Project{
 return {id:uid(),title,format,version:1,fps,scenes:[newScene(format,1,withActor)],media:{},sounds:[]}
}
export const copyFrame=(f:Frame):Frame=>({...f,id:uid()})
export function classicExample():Project{
 const doc=project('Пробежка на закате')
 const runner=actor(doc.format,'walk',8)
 const bg=makeBackground('arena-sunset')
 doc.scenes[0].frames=Array.from({length:16},(_,i)=>{
  const emil:Actor={...runner,x:Math.round(1040-108*i/15),y:566,scale:.92,index:8+(i+3)%8,changes:{}}
  if(i>=6&&i<=12){
   const turn=['Чуть влево','Анфас','Анфас','Анфас','Анфас','Анфас','Чуть влево'][i-6]
   emil.changes={head:{values:{Поворот:turn,Эмоция:i>7?'Получилось':'На старте'}}}
  }
  if(i===5||i===6)emil.changes.eyes={values:{Взгляд:i===5?'Прикрыты':'Закрыты'}}
  return frame({...bg,zoom:1.115,x:.98-i*.064,y:.66},[emil])
 })
 return doc
}
export function example():Project{
 const doc=project('Пробежка на закате','16:9',12,false)
 const bg=makeBackground('arena-sunset')
 const runner=castActor(doc.format)
 const loop=cycle('emil','run',1)
 doc.scenes[0].frames=Array.from({length:16},(_,i)=>{
  const phase=(i+3)%loop.length
  let pose=loop[phase]
  if(i>=6&&i<=12){
   pose=setFace(pose,'turn',i===6||i===12?1:0)
   pose=setFace(pose,'emo',i>7?5:1)
  }
  if(i===5||i===6){
   pose=setFace(pose,'blinkL',i===5?50:100)
   pose=setFace(pose,'blinkR',i===5?50:100)
  }
  const emil:Actor={...runner,x:Math.round(1040-108*i/15),y:566,scale:.92,rig:pose,motion:{kind:'run',phase}}
  return frame({...bg,zoom:1.115,x:.98-i*.064,y:.66},[emil])
 })
 return doc
}
export function timecode(s:number,short=false){
 const centis=Math.max(0,Math.round(s*100))
 const two=(v:number)=>String(v).padStart(2,'0')
 return two(Math.floor(centis/6000))+':'+two(Math.floor(centis/100)%60)+(short?'':'.'+two(centis%100))
}
export function frameDuration(f:Frame,fps:number){return f.ticks/fps}
export function tickCount(s:Scene){return s.frames.reduce((t,f)=>t+f.ticks,0)}
export function totalTicks(d:Project){return d.scenes.reduce((t,s)=>t+tickCount(s),0)}
export function tickAt(d:Project,scene:number,index:number){
 let t=0
 for(let i=0;i<scene;i++)t+=tickCount(d.scenes[i])
 for(let i=0;i<index;i++)t+=d.scenes[scene].frames[i].ticks
 return t
}
export function positionAt(d:Project,tick:number){
 let rest=Math.max(0,tick)
 for(let s=0;s<d.scenes.length;s++){
  const scene=d.scenes[s]
  for(let i=0;i<scene.frames.length;i++){
    const f=scene.frames[i]
    if(rest<f.ticks)return {s,i,offset:rest,frame:f}
    rest-=f.ticks
  }
 }
 const s=d.scenes.length-1,i=d.scenes[s].frames.length-1
 return {s,i,offset:0,frame:d.scenes[s].frames[i]}
}
// Preserve the anchor in image space if a camera or aspect ratio changes.
export function positionFrame(frame:Frame,format:Format):Frame{
 if(!frame.layers.some(l=>l.kind==='actor'&&l.dock))return frame
 const source=isDraft(frame)?current(frame):frame
 const layers=placeActors(source,format)
 return layers===source.layers?frame:{...source,layers}
}
export function reformat(doc:Project,format:Format){
 const [x,y]=formats[doc.format], [w,h]=formats[format]
 for(const scene of doc.scenes)for(const frame of scene.frames){
  for(const layer of frame.layers){
   layer.x=round(layer.x*w/x);layer.y=round(layer.y*h/y)
   if(layer.kind==='text')layer.width=Math.min(layer.width,w*.88)
  }
  const placed=positionFrame(frame,format)
  if(placed!==frame)frame.layers=placed.layers
 }
 doc.format=format
}
