import {useState} from 'react'
import type {PointerEvent} from 'react'
import {create} from 'zustand'
import {Crosshair,MapPin,Plus,RotateCcw,Trash2} from 'lucide-react'
import {characters,directions} from './index'
import type {CharacterId,RigPoint} from './index'
import {castActor,formats,uid,byLocation,clamp} from '../core/model'
import type {Actor,Frame} from '../core/model'
import {useEditor,currentFrame,read,editBackground,forFrames,ui,toast} from '../core/store'
import {Icon,NumberField,Row,Section,Select,Toggle} from '../ui/Atoms'
import {markers,cameraBox,focusPoint,snap} from './places'
import type {Spot} from './places'
import './anchors.css'
const kinds={seat:'Сиденье',stand:'Пол',bar:'Перекладина',grip:'Опора руки'}
const verbs={seat:'Посадить',stand:'Поставить',bar:'Взяться двумя руками',grip:'Положить руку'}
const useSpots=create<{show:boolean;active:string;editing:boolean}>(()=>({show:false,active:'',editing:false}))
const update=useSpots.setState
const pointTypes=Object.entries(kinds) as [keyof typeof kinds,string][]
function shift(p:Spot,x:number,y:number):Spot{
 const dx=x-p.x,dy=y-p.y
 const add=([a,b]:RigPoint):RigPoint=>[clamp(a+dx,0,1),clamp(b+dy,0,1)]
 return {...p,x,y,feet:p.feet&&add(p.feet),left:p.left&&add(p.left),right:p.right&&add(p.right),floor:p.floor===undefined?undefined:clamp(p.floor+dy,0,1)}
}
function editSpot(id:string,patch:(p:Spot)=>Spot|null,group=''){
 const source=currentFrame(read()).bg.source
 editBackground(f=>{
  if(f.bg.source!==source)return
  f.bg.anchors=markers(f.bg).map(p=>p.id===id?patch(p):p).filter((p):p is Spot=>p!==null)
 },group)
}
function relative(part:'floor'|'left'|'right'|'feet'|'point',p:Spot,[x,y]:RigPoint):Spot{
 if(part==='point')return shift(p,x,y)
 if(part==='floor')return {...p,floor:y,feet:p.feet&&[p.feet[0],y]}
 if(part==='feet')return {...p,feet:[x,y],floor:y}
 return {...p,[part]:[x,y]}
}
function dragSpot(e:PointerEvent<HTMLButtonElement>,id:string,part:'floor'|'left'|'right'|'feet'|'point'){
 e.stopPropagation()
 const n=e.currentTarget
 if(!n.hasPointerCapture(e.pointerId)||!useSpots.getState().editing)return
 const b=n.parentElement!.getBoundingClientRect()
 const {doc}=read(),format=doc.format,[w,h]=formats[format],{bg}=currentFrame(read())
 const p=cameraBox(bg,format).image(w*(e.clientX-b.left)/b.width,h*(e.clientY-b.top)/b.height)
 editSpot(id,v=>relative(part,v,p),'spot-'+id+part)
}
export function AnchorOverlay({scale}:{scale:number}){
 const s=useEditor(),{show,active,editing}=useSpots()
 if(!show||s.playing||s.tool!=='background'&&s.layer||s.tool==='joints'||s.tool==='pen')return null
 const {bg}=currentFrame(s)
 const points=markers(bg)
 const p=points.find(t=>t.id===active)??points[0]
 if(!p||!byLocation.has(bg.source))return null
 const box=cameraBox(bg,s.doc.format)
 const at=([u,v]:RigPoint)=>{
  const [x,y]=box.canvas(u,v)
  return {left:x*scale,top:y*scale}
 }
 const button=(a:Spot,part:'floor'|'left'|'right'|'feet'|'point',point:RigPoint,label:string,index?:number)=>
  <button type="button" className={'spot-pin '+part+(a.id===p.id?' current':'')} key={a.id+part} style={at(point)}
    title={label} aria-label={label}
    onPointerDown={e=>{e.stopPropagation();update({active:a.id});if(editing)e.currentTarget.setPointerCapture(e.pointerId)}}
    onClick={e=>{e.stopPropagation();update({active:a.id})}}
    onPointerMove={e=>dragSpot(e,a.id,part)}
    onPointerUp={e=>{e.stopPropagation();if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}}>
   {index??<Plus size={14}/>}
  </button>
 return <div className={'spot-map'+(editing?' editing':'')} onDoubleClick={e=>e.stopPropagation()}>
  {points.map((a,i)=>button(a,'point',[a.x,a.y],a.label,i+1))}
  {editing&&p.floor!==undefined&&button(p,'floor',[p.x,p.floor],'Линия пола')}
  {editing&&p.feet&&button(p,'feet',p.feet,'Точка ног')}
  {editing&&p.left&&button(p,'left',p.left,'Опора слева')}
  {editing&&p.right&&button(p,'right',p.right,'Опора справа')}
 </div>
}
function adjustType(p:Spot,type:Spot['type']):Spot{
 const fresh:Spot={id:p.id,label:p.label,x:p.x,y:p.y,height:p.height,view:p.view,type}
 const dir=(p.view>4?-1:1)
 if(type!=='stand')fresh.floor=clamp(p.y+p.height*(type==='seat'?.28:type==='grip'?.58:1.04),0,1)
 if(type==='grip')fresh.feet=[clamp(p.x+dir*p.height*.32,0,1),fresh.floor!]
 if(type==='bar'){fresh.left=[clamp(p.x-p.height*.24,0,1),p.y];fresh.right=[clamp(p.x+p.height*.24,0,1),p.y]}
 return fresh
}
function SpotLabel({point,change}:{point:Spot;change:(value:string)=>void}){
 // Keep an empty text field local. The project is autosaved while typing
 // and must still satisfy the non-empty label constraint between keystrokes.
 const [draft,setDraft]=useState<string|null>(null)
 return <input className="input" maxLength={90} aria-label="Название точки" value={draft??point.label}
  onChange={e=>{
   const value=e.currentTarget.value
   if(!value.trim()){setDraft(value);return}
   setDraft(null)
   change(value)
  }}
  onBlur={e=>{
   const value=e.currentTarget.value.trim()||kinds[point.type]
   setDraft(null)
   if(value!==point.label)change(value)
  }}/>
}
export function Anchors(){
 const {bg,layers}=useEditor(currentFrame),format=useEditor(s=>s.doc.format)
 const {active,editing,show}=useSpots()
 const [chosen,setChosen]=useState('')
 const source=bg.source
 if(!byLocation.has(source))return null
 const points=markers(bg)
 const p=points.find(t=>t.id===active)??points[0]
 const actors=layers.filter((l):l is Actor=>l.kind==='actor'&&!l.hidden&&!l.locked&&!!l.rig)
 const all:[string,string][]=[...actors.map((a,i):[string,string]=>[a.id,a.name+(actors.length>1?' · '+(i+1):'')]),...characters.map((c):[string,string]=>['+'+c.id,'Добавить · '+c.name])]
 const target=all.some(([key])=>key===chosen)?chosen:all[0][0]
 function position(actor?:Actor){
  if(!p)return
  const created=!actor?castActor(format,target.slice(1) as CharacterId):actor
  const box=cameraBox(bg,format),[x,y]=box.canvas(p.x,p.y),[w,h]=formats[format]
  const wantFocus=x<w*.1||x>w*.9||y<h*.15||y>h*.94||box.h*p.height>h*1.04||y-box.h*p.height*(p.type==='seat'?.5:p.type==='bar'?.12:.94)<0
  forFrames((f:Frame)=>{
   if(f.bg.source!==source)return
   const goal=markers(f.bg).find(v=>v.id===p.id)??p
   if(wantFocus)f.bg=focusPoint(f.bg,format,goal)
   const i=f.layers.findIndex(l=>l.id===created.id)
   const prior=f.layers[i]
   if(actor&&(!prior||prior.kind!=='actor'||prior.locked))return
   const next=snap(prior?.kind==='actor'?prior:created,goal,f.bg,format)
   if(i<0)f.layers.push(next);else f.layers[i]=next
  },'',{layer:created.id,tool:'select',sheet:null,showInspector:true},read().bgScope)
  update({show:false,editing:false})
  toast(created.name+' · '+p.label)
 }
 function add(){
  const [w,h]=formats[format],box=cameraBox(bg,format)
  const [x,y]=box.image(w/2,h*.67),id=uid()
  const item:Spot={id,label:'Точка '+(points.length+1),x,y,view:1,height:clamp(h*.54/box.h,.08,.82),type:'stand'}
  editBackground(f=>{if(f.bg.source===source&&markers(f.bg).length<64)f.bg.anchors=[...markers(f.bg),item]})
  update({active:id,editing:true,show:true})
 }
 function edit(updateVal:Partial<Spot>){editSpot(p.id,v=>({...v,...updateVal}),'point-'+p.id+Object.keys(updateVal).join(''))}
 function focus(){editBackground(f=>{if(f.bg.source===source)f.bg=focusPoint(f.bg,format,p)})}
 return <Section title="Точки локации" extra={<Toggle label="Показать точки" checked={show} onChange={show=>update({show,editing:editing&&show})}/>}>
  {p?<><div className="spot-select"><Select label="Точка локации" value={p.id} options={points.map((q,i)=>[q.id,(i+1)+'. '+q.label])} onChange={id=>update({active:id,show:true})}/>
   <Icon icon={Crosshair} label="Поместить точку в кадр" onClick={focus}/></div>
   <Row label="Слой"><Select label="Персонаж для привязки" options={all} value={target} onChange={setChosen}/></Row>
   <button className="primary spot-bind" onClick={()=>position(actors.find(a=>a.id===target))}><MapPin size={15}/>{verbs[p.type]}</button>
  </>:<p className="hint muted">Отметьте место на фоне, чтобы привязать героя.</p>}
  <div className="spot-tools">
   {p&&<button className={'wide-btn'+(editing?' pressed':'')} onClick={()=>{update({editing:!editing,show:true});ui({layer:null})}}>{editing?'Готово':'Править точки'}</button>}
   <Icon icon={Plus} label="Новая точка" onClick={add} disabled={points.length>=64}/>
   {bg.anchors&&<Icon icon={RotateCcw} label="Вернуть исходную разметку" onClick={()=>editBackground(f=>{if(f.bg.source===source)delete f.bg.anchors})}/>}
  </div>
  {p&&editing&&<div className="spot-fields">
   <div className="spot-tools">
    <SpotLabel key={source+'/'+p.id} point={p} change={label=>edit({label})}/>
    <Icon icon={Trash2} label="Удалить точку" onClick={()=>editSpot(p.id,()=>null)}/>
   </div>
   <Row label="Действие"><Select label="Вид опоры" options={pointTypes} value={p.type} onChange={v=>editSpot(p.id,a=>adjustType(a,v as Spot['type']))}/></Row>
   <Row label="Ракурс"><Select label="Ракурс у точки" options={directions} value={directions[p.view]} onChange={v=>edit({view:directions.indexOf(v)})}/></Row>
   <Row label="Рост"><NumberField value={p.height*100} min={4} max={200} suffix="%" label="Рост от высоты фона" onChange={height=>edit({height:height/100})}/></Row>
   {(['x','y'] as const).map(key=><Row key={key} label={'Точка '+key.toUpperCase()}><NumberField value={p[key]*100} min={0} max={100} suffix="%" label={'Координата '+key.toUpperCase()} onChange={v=>editSpot(p.id,a=>shift(a,key==='x'?v/100:a.x,key==='y'?v/100:a.y))}/></Row>)}
   {p.floor!==undefined&&<Row label="Пол"><NumberField value={p.floor*100} min={0} max={100} suffix="%" label="Высота пола" onChange={floor=>editSpot(p.id,a=>relative('floor',a,[a.x,floor/100]),'point-'+p.id+'floor')}/></Row>}
   <p className="hint muted">Перетаскивайте метки на холсте. Для смены позы и опор снова нажмите «{verbs[p.type]}».</p>
  </div>}
 </Section>
}
