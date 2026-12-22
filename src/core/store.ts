import {produce} from 'immer'
import {arms,isProp,setArmDepth} from '../art/depth'
import {maxSounds} from './model'
import {removeSounds} from './sceneAudio'
import {create} from 'zustand'
import type { CharacterId } from '../rig'
import {castActor,clamp,copyFrame,example,frame as makeFrame,makeBackground,newScene,positionFrame,round,tickAt,totalTicks,uid} from './model'
import type {Actor,Frame,Layer,Project,Scene,ShapeKind,Sound} from './model'
import {buildFrames,interpolate,tweenRange} from './animation'
import {previewPart} from './partTween'
import type {PartTween,PartPreview} from './partTween'
import type {Easing,SequenceOptions,TweenOptions} from './animation'

export type Pane='actor'|'location'|'objects'|'text'|'draw'|'audio'|'layers'|'properties'
export type Modal='tour'|'export'|'new'|'library'|'examples'|'keys'|'tween'|'partTween'|'cycle'|'present'|'scenes'|'delete'|'import'|'director'|'speech'|'motions'|null
export type Tool='joints'|'select'|'pan'|'pen'|'background'
export interface Cursor {s:number;i:number;layer:string|null;anchor:number|null}
type Entry=Cursor&{doc:Project}
export type Scope='frame'|'scene'
export interface State extends Entry {
 past:Entry[];future:Entry[]
 scope:Scope; bgScope:Scope; playing:boolean;loop:boolean;playTick:number;onion:boolean;guides:boolean
 save:'busy'|'saved'|'error';notice:string;activeSound:string|null;copiedLayer?:Layer;copiedFrames?:Frame[]
 pane:Pane; panelOpen:boolean;sheet:Pane|null;tab:'poses'|'motion';tool:Tool;modal:Modal
 cycle?:SequenceOptions['name'];cycleSource?:Actor;brush:{color:string;size:number};shape:ShapeKind; zoom:number;panX:number;panY:number
 timelineWidth:number;compact:boolean;showInspector:boolean
}
const first=example()
export const useEditor=create<State>(()=>({
 doc:first,s:0,i:0,layer:first.scenes[0].frames[0].layers[0].id,anchor:null,
 past:[],future:[],scope:'frame',bgScope:'frame',playing:false,loop:true,playTick:0,onion:false,guides:false,
 save:'saved',notice:'',activeSound:null,pane:'actor',panelOpen:true,sheet:null,tab:'poses',tool:'select',modal:null,
 brush:{color:'#673cf3',size:10},shape:'box',zoom:1,panX:0,panY:0,timelineWidth:103,compact:false,showInspector:true
}))
export const read=useEditor.getState
export const ui=useEditor.setState
export const currentScene=(s:State)=>s.doc.scenes[s.s]
export const currentFrame=(s:State)=>currentScene(s).frames[s.i]
export const selection=(s:State)=>currentFrame(s).layers.find(l=>l.id===s.layer)
export const selectedActor=(s:State)=>{const a=selection(s);return a?.kind==='actor'?a:undefined}
export const bounds=(s:State):[number,number]=>[Math.min(s.anchor??s.i,s.i),Math.max(s.anchor??s.i,s.i)]
export const sceneRange=(s:State):[number,number]=>s.scope==='scene'?[0,currentScene(s).frames.length-1]:bounds(s)
export const elapsed=(s:State)=>s.playing?s.playTick:tickAt(s.doc,s.s,s.i)
function entry(s:State):Entry{
 return {doc:s.doc,s:s.s,i:s.i,anchor:s.anchor,layer:s.layer}
}
let merge:{name:string;time:number;doc:Project;cursor:string}|undefined
let noticeTimer:ReturnType<typeof setTimeout>
export function toast(message:string){
 clearTimeout(noticeTimer)
 ui({notice:message})
 noticeTimer=setTimeout(()=>ui({notice:''}),3100)
}
export function fit(){ui({zoom:1,panX:0,panY:0})}
export function stop(){if(read().playing)ui({playing:false})}
export function play(){
 const a=read()
 if(a.playing){stop();return}
 let t=tickAt(a.doc,a.s,a.i)
 if(t+currentFrame(a).ticks===totalTicks(a.doc))t=0
 ui({playing:true,playTick:t,anchor:null,tool:'select',sheet:null})
}
export function modal(type:Modal){
 stop()
 ui({modal:type,sheet:null,...(type==='cycle'?{}:{cycleSource:undefined})})
}
export function openPane(pane:Pane,toggle=false){
 const a=read()
 const mobile=typeof window!=='undefined'&&window.matchMedia('(max-width: 860px), (max-height: 540px)').matches
 const close=!mobile&&toggle&&a.pane===pane&&a.panelOpen
 stop()
 ui({pane:pane==='properties'?a.pane:pane,
  panelOpen:mobile?a.panelOpen:!close,
  sheet:mobile?(toggle&&a.sheet===pane?null:pane):null,
  showInspector:pane==='properties'?true:a.showInspector,
  tool:pane==='draw'&&!close?'pen':(pane==='location'&&!close)||(pane==='properties'&&a.tool==='background')?'background':'select',
  ...(pane==='location'&&!close?{layer:null,showInspector:true}:{})})
}
export function selectLayer(id:string|null){
 const s=read()
 ui({layer:id,activeSound:null,tool:'select',playing:false,showInspector:true,
  ...(id&&s.pane==='location'&&s.panelOpen?{pane:'actor' as const}:{})})
}
export function go(index:number,extend=false){
 const a=read()
 const i=clamp(index,0,currentScene(a).frames.length-1)
 const f=currentScene(a).frames[i]
 const layer=f.layers.some(l=>l.id===a.layer)?a.layer:f.layers.find(l=>l.kind==='actor')?.id??f.layers.at(-1)?.id??null
 ui({i,layer,playing:false,anchor:extend?(a.anchor??a.i):null,scope:extend?'frame':a.scope,bgScope:extend?'frame':a.bgScope})
}
export function goScene(n:number){
 const s=clamp(n,0,read().doc.scenes.length-1)
 ui({s,i:0,layer:firstEditable(read().doc.scenes[s]),anchor:null,scope:'frame',bgScope:'frame',playing:false,modal:null,activeSound:null})
}
function firstEditable(scene:Scene){
 const layers=scene.frames[0].layers
 return layers.findLast(l=>!l.hidden&&!l.locked)?.id??layers.at(-1)?.id??null
}
export function load(doc:Project){
 merge=undefined
 ui({doc,layer:firstEditable(doc.scenes[0]),i:0,s:0,past:[],future:[],scope:'frame',bgScope:'frame',anchor:null,
  playing:false,modal:null,activeSound:null,sheet:null,pane:'actor',tool:'select',tab:'poses',zoom:1,panX:0,panY:0,save:'busy',copiedFrames:undefined,copiedLayer:undefined})
}
export function change(fn:(doc:Project)=>void,after:Partial<State>={},group=''){
 const a=read()
 const doc=produce(a.doc,d=>{fn(d)})
 const now=Date.now(),cursor=[a.s,a.i,a.layer,a.anchor,a.scope].join('|')
 if(doc===a.doc){ui({...after,playing:false});return}
 const reuse=group&&merge?.name===group&&now-merge.time<=700&&merge.doc===a.doc&&merge.cursor===cursor
 merge=group?{name:group,doc,time:now,cursor}:undefined
 ui({doc,...after,playing:false,save:'busy',past:reuse?a.past:[...a.past.slice(-79),entry(a)],future:[]})
}
export function undo(forward=false){
 const a=read(),to=forward?a.future:a.past,target=to.at(-1)
 if(!target)return
 merge=undefined
 ui({...target,scope:'frame',save:'busy',playing:false,activeSound:null,
  past:forward?[...a.past,entry(a)]:a.past.slice(0,-1),
  future:forward?a.future.slice(0,-1):[...a.future,entry(a)]})
}
export function forFrames(fn:(f:Frame,index:number,doc:Project)=>void,group='',after:Partial<State>={},scope?:Scope){
 const a=read(),[from,to]=scope==='scene'?[0,currentScene(a).frames.length-1]:scope==='frame'?bounds(a):sceneRange(a)
 change(d=>{
  for(let i=from;i<=to;i++){
   const frame=d.scenes[a.s].frames[i]
   fn(frame,i,d)
   if(!frame.layers.some(l=>l.kind==='actor'&&l.dock))continue
   for(const l of frame.layers){
    if(l.kind==='actor'&&l.dock&&l.dock.source!==frame.bg.source)delete l.dock
   }
   const placed=positionFrame(frame,d.format)
   if(placed!==frame)frame.layers=placed.layers
  }
 },after,group)
}
export function editBackground(fn:(f:Frame)=>void,group=''){
 forFrames(fn,group,{},read().bgScope)
}
export function editLayer(fn:(l:Layer,f:Frame)=>void,group='',evenLocked=false){
 const id=read().layer
 if(!id)return
 forFrames(f=>{
  const l=f.layers.find(x=>x.id===id)
  if(!l||l.locked&&!evenLocked)return
  const {x,y,scale}=l
  const docked=l.kind==='actor'&&l.dock
  fn(l,f)
  if(docked&&l.kind==='actor'&&l.dock===docked&&(l.x!==x||l.y!==y||l.scale!==scale))delete l.dock
 },group)
}
export function editActor(fn:(a:Actor)=>void,group=''){
 editLayer(l=>{if(l.kind==='actor')fn(l)},group)
}
// A locked table is a valid reference. Only the actor moves in the stack.
export function moveArmOver(side:'ra'|'la',target:string){
 editLayer((actor,f)=>{
  if(actor.kind!=='actor'||!actor.rig)return
  if(target){
   const prop=f.layers.findIndex(l=>l.id===target&&isProp(l))
   if(prop<0)return
   const at=f.layers.indexOf(actor)
   if(prop<at)f.layers.splice(prop,0,...f.layers.splice(at,1))
  }
  setArmDepth(actor,side,target)
 })
}
export function addLayer(item:Layer,after:Partial<State>={}){
 forFrames(f=>{f.layers.push(item)},'',{layer:item.id,tool:'select',activeSound:null,sheet:null,showInspector:true,...after})
}
export function addActor(id:CharacterId='emil'){
 const a=read()
 const l=castActor(a.doc.format,id)
 const placed=currentFrame(a).layers.filter(x=>x.kind==='actor'&&!x.hidden)
 if(placed.length){
  const next=[.54,1.46,.24,1.76,.78,1.22].map(v=>l.x*v)
  l.x=next.find(x=>placed.every(other=>Math.abs(other.x-x)>l.x*.27))??l.x+placed.length*24
 }
 addLayer(l,{pane:'actor'})
}
export function duplicateLayer(source?:Layer){
 const l=source??selection(read())
 if(!l)return
 const id=uid()
 forFrames(f=>{
  const ref=source??f.layers.find(v=>v.id===l.id)
  if(!ref)return
  const copy={...ref,id,x:ref.x+42,y:ref.y+36,name:ref.name+' · копия',locked:false,hidden:false}
  if(copy.kind==='actor')delete copy.dock
  f.layers.push(copy)
 },'',{layer:id,activeSound:null,tool:'select'})
}
export function removeLayer(){
 const s=read()
 if(!selection(s)||selection(s)?.locked)return
 forFrames(f=>{
  if(!f.layers.some(l=>l.id===s.layer&&!l.locked))return
  f.layers=f.layers.filter(l=>l.id!==s.layer)
  for(const l of f.layers)if(l.kind==='actor'&&l.armsOver)
   for(const k of arms)if(l.armsOver?.[k]===s.layer)setArmDepth(l,k)
 },'',{layer:null})
}
export function moveLayer(id:string,delta:number){
 forFrames(f=>{
  const ix=f.layers.findIndex(l=>l.id===id)
  if(ix<0||f.layers[ix].locked)return
  const to=clamp(ix+delta,0,f.layers.length-1)
  if(to!==ix)f.layers.splice(to,0,...f.layers.splice(ix,1))
 })
}
export function copyLayer(){
 const l=selection(read());if(!l)return
 ui({copiedLayer:l,copiedFrames:undefined});toast('Слой скопирован')
}
export function paste(){
 const s=read()
 if(s.copiedFrames?.length)insertFrames(s.copiedFrames.map(copyFrame))
 else if(s.copiedLayer)duplicateLayer(s.copiedLayer)
}
export function copyFrames(){
 const s=read(),[from,to]=bounds(s)
 ui({copiedFrames:currentScene(s).frames.slice(from,to+1),copiedLayer:undefined})
 toast(from===to?'Кадр скопирован':'Кадры скопированы')
}

export function insertFrames(list:Frame[],replace=0,at?:number,after:Partial<State>={}){
 const a=read()
 const i=at??bounds(a)[1]+1
 if(totalFrames(a.doc)+list.length-replace>5000){toast('Для этого проекта доступно до 5 000 кадров');return}
 change(d=>{d.scenes[a.s].frames.splice(i,replace,...list)},
  {i,anchor:list.length>1?i+list.length-1:null,scope:'frame',...after})
}
export function totalFrames(d:Project){return d.scenes.reduce((n,s)=>n+s.frames.length,0)}
export function addPoseKey(){
 const s=read(),a=selectedActor(s)
 if(!a?.rig||a.locked)return
 insertFrames([copyFrame(currentFrame(s))],0,s.i+1,{layer:a.id,anchor:null,tool:'joints',sheet:null})
}
export function duplicateFrames(blank=false){
 const a=read(),[from,to]=bounds(a),f=currentFrame(a)
 if(blank)insertFrames([makeFrame(f.bg)],0,undefined,{layer:null})
 else insertFrames(currentScene(a).frames.slice(from,to+1).map(copyFrame))
}
export function removeFrames(){
 const a=read(),[from,to]=bounds(a),list=currentScene(a).frames
 const i=clamp(from,0,Math.max(0,list.length-(to-from+1)-1))
 change(d=>{
  const all=d.scenes[a.s].frames
  all.splice(from,to-from+1)
  if(all.length===0)all.push(makeFrame(currentFrame(a).bg))
 },{i,anchor:null,scope:'frame',layer:list[to+1]?.layers.at(-1)?.id??list[from-1]?.layers.at(-1)?.id??null})
}
export function moveFrame(src:number,to:number){
 const a=read(),n=currentScene(a).frames.length
 if(to<0||to>=n||src===to||src<0||src>=n)return
 change(d=>{
  const arr=d.scenes[a.s].frames
  arr.splice(to,0,...arr.splice(src,1))
 },{i:to,anchor:null})
}
export function reverseFrames(){
 const a=read(),[i,j]=bounds(a)
 change(d=>{
  const arr=d.scenes[a.s].frames
  if(i===j)arr.reverse()
  else arr.splice(i,j-i+1,...arr.slice(i,j+1).reverse())
 })
}
export function selectAll(){const a=read();ui({i:0,anchor:currentScene(a).frames.length-1,playing:false,scope:'frame',bgScope:'frame'})}
export function between(count:number,mode:Easing,opts?:TweenOptions){
 const a=read(),list=currentScene(a).frames
 const [start,end]=tweenRange(a.i,a.anchor,list.length)
 if(start===end)return
 const items=interpolate(list[start],list[end],count,mode,opts).map(f=>positionFrame(f,a.doc.format))
 insertFrames(items,end-start-1,start+1,{modal:null,anchor:null})
}
export function betweenPart(opts:PartTween,preview?:PartPreview){
 const s=read(),scene=currentScene(s)
 // Commit the preview only while its immutable scene and settings still match.
 const plan=preview?.source===scene.frames&&preview.options===opts?preview:previewPart(scene.frames,opts)
 if(plan.error||!plan.changed){toast(plan.error??'Выбранные части уже движутся по этой кривой');return}
 // No insertion and no retiming. Keep even the endpoints by reference.
 const {start,end}=opts
 let index=start+Math.floor((end-start)/2)
 if(plan.frames[index-start]===scene.frames[index])index=start+plan.frames.findIndex((f,i)=>f!==scene.frames[start+i])
 const actor=scene.frames[start].layers.find(l=>l.kind==='actor'&&l.id===opts.actor)
 const middle=plan.frames[index-start].layers
 const layer=middle.find(l=>l.id===opts.actor)??middle.find(l=>l.kind==='actor'&&actor?.kind==='actor'&&l.character===actor.character)
 change(d=>{
  const frames=d.scenes[s.s].frames
  for(let i=start+1;i<end;i++)if(plan.frames[i-start]!==scene.frames[i])frames[i]=plan.frames[i-start]
 },{modal:null,i:index,layer:layer?.id??null,anchor:null,scope:'frame'})
 toast('Движение обновлено. Изменено кадров — '+plan.changed)
}
export function insertSequence(ops:SequenceOptions,source?:Actor){
 const s=read(),a=source??selectedActor(s)??castActor(s.doc.format)
 if(a.locked){toast('Сначала разблокируйте слой персонажа');return}
 const list=buildFrames(currentFrame(s),a,ops)
 if(!list.length){toast('Выберите персонажа для этого движения');return}
 if(ops.method==='scene'){
  addScene({id:uid(),name:ops.name,frames:list},a.id)
  return
 }
 const [start,end]=bounds(s)
 const replace=ops.method==='replace'
 insertFrames(list,replace?end-start+1:0,replace?start:end+1,{layer:a.id,anchor:null,modal:null,scope:'frame'})
}
export function addScene(copy?:Scene,selected?:string,sounds:Sound[]=[]){
 const a=read()
 const scene=copy??newScene(a.doc.format,a.doc.scenes.length+1,true,makeBackground())
 if(totalFrames(a.doc)+scene.frames.length>5000){toast('В проекте может быть до 5 000 кадров');return}
 if(a.doc.sounds.length+sounds.length>maxSounds){toast('В проекте может быть до '+maxSounds+' звуковых дорожек');return}
 change(d=>{d.scenes.splice(a.s+1,0,scene);if(sounds.length)d.sounds.push(...sounds)},{
  s:a.s+1,i:0,anchor:null,scope:'frame',bgScope:'frame',layer:selected??scene.frames[0].layers.at(-1)?.id??null,
  modal:null,sheet:null,tool:'select',activeSound:null
 })
}
export function copyScene(){
 const a=read(),s=currentScene(a),id=uid()
 const sounds=a.doc.sounds.filter(c=>c.sceneId===s.id).map(c=>({...c,id:uid(),sceneId:id}))
 addScene({...s,id,name:(s.name+' · копия').slice(0,160),frames:s.frames.map(copyFrame)},undefined,sounds)
}
export function removeScene(){
 const a=read()
 if(a.doc.scenes.length<2)return
 const s=clamp(a.s-1,0,a.doc.scenes.length-2)
 change(d=>{
   const [removed]=d.scenes.splice(a.s,1)
   removeSounds(d,c=>c.sceneId===removed.id)
 },{s,i:0,anchor:null,scope:'frame',layer:null,modal:null,activeSound:null})
}
export function reorderScene(index:number,to:number){
 const a=read()
 if(to<0||to>=a.doc.scenes.length||index===to)return
 let next=a.s
 if(a.s===index)next=to
 else if(index<a.s&&to>=a.s)next--
 else if(index>a.s&&to<=a.s)next++
 change(d=>{d.scenes.splice(to,0,...d.scenes.splice(index,1))},{s:next})
}
export function changeSound(id:string,fn:(v:Sound)=>void,group=''){
 change(d=>{const clip=d.sounds.find(s=>s.id===id);if(clip)fn(clip)}, {}, group)
}
export function toggleJoints(){
 const a=read()
 const l=selectedActor(a)
 if(!l?.rig||l.hidden||l.locked)return
 ui({tool:a.tool==='joints'?'select':'joints',playing:false,sheet:null})
}
export function updateTransform(layer:Layer,initial:Layer){
 // Multi-frame drags preserve paths, scale ratios and relative angles.
 editLayer(l=>{
  l.x=round(l.x+layer.x-initial.x)
  l.y=round(l.y+layer.y-initial.y)
  l.angle=round(l.angle+layer.angle-initial.angle)
  l.scale=clamp(round(l.scale*layer.scale/initial.scale),.02,12)
 })
}
