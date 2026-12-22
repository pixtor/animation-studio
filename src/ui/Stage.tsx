import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import type {PointerEvent as PE} from 'react'
import {Check,ChevronDown,Copy,Focus,Grid2x2,Hand,Image,Layers2,Maximize2,Minus,MousePointer2,Plus,RotateCw,Scan,Trash2,X} from 'lucide-react'
import {currentFrame,currentScene,fit,editBackground,modal,openPane,read,selectLayer,selection,stop,toast,ui,updateTransform,useEditor,addLayer,duplicateLayer,removeLayer} from '../core/store'
import {base,clamp,formats,round} from '../core/model'
import type {Background,Frame,Layer,Point,Stroke} from '../core/model'
import {drawFrame,hitLayer,line,localBounds,rotate,toWorld} from '../art/paint'
import {ensureFrame,frameImages,peekImage} from '../art/resources'
import {isFlat,reframe} from '../core/framing'
import type {Crop} from '../core/framing'
import {Icon,Item,Pop,smallScreen,useMedia} from './Atoms'
import {placeActors} from '../rig/places'
import {AnchorOverlay} from '../rig/Anchors'
import {commitJoint, jointLabel, Joints, JointTool, shiftedJoint} from './Joints'
import type {Handle} from './Joints'
import {FormatButton,SceneButton} from './Top'

interface Drag {
 joint?:Handle;delta?:Point
 mode:'joint'|'layer'|'scale'|'rotate'|'pan'|'pen'|'bg'|'pinch'
 p:Point;client:Point;initial?:Layer;next?:Layer;anchor?:Point;startAngle?:number
 pan?:Point;points?:Point[];bg?:Background;crop?:Crop;pinch?:number;zoom?:number;guides?:string
}
function transformBackground(bg:Background,delta:Crop){
 const img=peekImage(bg.source)
 return reframe(bg,formats[read().doc.format],delta,img?{width:img.naturalWidth,height:img.naturalHeight}:undefined)
}
function cropBackground(change:Crop,group=''){
 editBackground(f=>{if(!isFlat(f.bg))f.bg=transformBackground(f.bg,change)},group)
}
function zoomBackground(factor:number){
 const [w,h]=formats[read().doc.format]
 cropBackground({origin:{x:w/2,y:h/2},shift:{x:0,y:0},factor},'bg-wheel')
}
function middle(l:Layer){
 const [x,y,w,h]=localBounds(l)
 return toWorld(l,{x:x+w/2,y:y+h/2})
}
function Selection({layer,k}:{layer:Layer;k:number}){
 const center=middle(layer),[,,w,h]=localBounds(layer)
 return <div className="selection" style={{left:center.x*k,top:center.y*k,width:w*layer.scale*k+10,height:h*layer.scale*k+10,transform:'translate(-50%,-50%) rotate('+layer.angle+'deg)'}}>
  {['nw','ne','se','sw'].map(c=><span className={'handle '+c} key={c} data-action={c} title="Изменить размер"/>)}
  <span className="rotate" data-action="rotate" title="Повернуть"><RotateCw size={12}/></span>
 </div>
}
function quantize(x:number){return round(x,100)}
function penLayer(points:Point[],s:ReturnType<typeof read>):Stroke{
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity
 for(const p of points){minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y)}
 const x=(minX+maxX)/2,y=(minY+maxY)/2
 return {...base('Штрих',s.doc.format),x,y,kind:'stroke',w:Math.max(1,maxX-minX),h:Math.max(1,maxY-minY),points:points.map(p=>({x:quantize(p.x-x),y:quantize(p.y-y)})),...s.brush}
}
function CameraTools(){
 const zoom=useEditor(s=>s.zoom),tool=useEditor(s=>s.tool),guides=useEditor(s=>s.guides),onion=useEditor(s=>s.onion)
 const setTool=(next:'select'|'pan')=>{ui({tool:next});stop()}
 const changeZoom=(to:number)=>{
  if(Math.abs(to-1)<.01)fit()
  else ui({zoom:clamp(round(to,100),.25,5)})
 }
 return <div className="stage-toolbar">
 <div className="tools-left">
 <Icon icon={MousePointer2} active={tool==='select'} label="Выбор (V)" onClick={()=>setTool('select')}/>
 <JointTool/>
 <Icon icon={Hand} active={tool==='pan'} label="Перемещение холста (H)" onClick={()=>setTool('pan')}/>
 <Icon icon={Image} active={tool==='background'} className="bg-button" label="Двигать и масштабировать фон" onClick={()=>{stop();if(tool==='background')ui({tool:'select'});else ui({tool:'background',layer:null,showInspector:true})}}/>
 <i className="divider"/>
 <SceneButton/>
 </div>
 <div className="tools-right">
 <FormatButton/>
 <Icon icon={Grid2x2} active={guides} label="Направляющие (G)" onClick={()=>ui({guides:!guides})}/>
 <Icon icon={Layers2} active={onion} label="Калька соседних кадров (O)" onClick={()=>ui({onion:!onion})}/>
 <i className="divider"/>
 <div className="zoom">
  <Icon icon={Minus} size={15} label="Уменьшить холст" onClick={()=>changeZoom(zoom-.25)} disabled={zoom<=.25}/>
  <Pop align="center" width={146} button={toggle=><button className="zoom-value" onClick={toggle} title="Масштаб холста">{Math.round(zoom*100)}%<ChevronDown size={12}/></button>}>
  {close=><>{[.5,.75,1,1.25,1.5,2,3].map(n=><Item key={n} onClick={()=>{changeZoom(n);close()}}>{Math.round(n*100)}% {n===zoom&&<Check size={14}/>}</Item>)}<hr/><Item icon={Scan} onClick={()=>{fit();close()}}>Вписать</Item></>}
  </Pop>
  <Icon icon={Plus} size={15} label="Увеличить холст" onClick={()=>changeZoom(zoom+.25)} disabled={zoom>=5}/>
 </div>
 <Icon icon={Focus} label="Вписать в окно (0)" onClick={fit}/>
 <Icon icon={Maximize2} className="mobile-only" label="Просмотр мультика" onClick={()=>modal('present')}/>
 </div></div>
}
function useSpace(){
 const pressed=useRef(false)
 useEffect(()=>{
  const clear=()=>{pressed.current=false}
  const key=(e:KeyboardEvent)=>{if(e.code==='Space'&&!e.repeat)pressed.current=e.type==='keydown'}
  window.addEventListener('keydown',key);window.addEventListener('keyup',key);window.addEventListener('blur',clear)
  return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',clear)}
 },[])
 return pressed
}
export function Stage(){
 const s=useEditor()
 const mobile=useMedia(smallScreen)
 const scene=currentScene(s),frame=currentFrame(s),selected=selection(s)
 const [w,h]=formats[s.doc.format]
 const can=useRef<HTMLCanvasElement>(null),root=useRef<HTMLDivElement>(null),stageBox=useRef<HTMLDivElement>(null)
 const [area,setArea]=useState({w:1,h:1})
 const active=useRef<Drag|null>(null),[drag,setDrag]=useState<Drag|null>(null)
 const pointers=useRef(new Map<number,Point>())
 const space=useSpace()
 const [loading,setLoading]=useState(false)
 const marginX=mobile?22:Math.max(28,Math.min(area.w*.078,72))
 const marginY=mobile?30:Math.max(36,Math.min(area.h*.108,76))
 const fitRatio=Math.max(.01,Math.min((area.w-marginX)/w,(area.h-marginY)/h))
 const k=s.zoom*fitRatio
 const view=drag?.next??selected
 const source=drag?.bg?{...frame,bg:drag.bg}:frame
 if(drag?.bg&&source.layers.some(l=>l.kind==='actor'&&l.dock))source.layers=placeActors(source,s.doc.format)
 useLayoutEffect(()=>{
  const el=root.current!
  const resize=()=>setArea({w:el.clientWidth,h:el.clientHeight})
  resize()
  const obs=new ResizeObserver(resize);obs.observe(el);return ()=>obs.disconnect()
 },[])
 const prev=s.onion&&!s.playing?scene.frames[s.i-1]:undefined
 const next=s.onion&&!s.playing?scene.frames[s.i+1]:undefined
 useLayoutEffect(()=>{
  const canvas=can.current!
  const scale=Math.min(4096/Math.max(w,h),Math.max(.15,k*Math.max(1.35,Math.min(devicePixelRatio,2.4))))
  const pixelsX=Math.round(scale*w),pixelsY=Math.round(scale*h)
  if(canvas.width!==pixelsX||canvas.height!==pixelsY){canvas.width=pixelsX;canvas.height=pixelsY}
  let disposed=false
  const paint=()=>{
   if(disposed)return
   const ctx=drawFrame(canvas,source,[w,h],[prev,next].filter((f):f is Frame=>!!f),drag?.next)
   if(drag?.points?.length)line(ctx,{points:drag.points,...s.brush})
   setLoading(false)
  }
  if([...frameImages(source)].every(id=>peekImage(id)))paint()
  else{
   setLoading(true)
   ensureFrame(s.doc,source).then(paint,()=>{if(!disposed){paint();toast('Не удалось загрузить изображение')}})
  }
  return ()=>{disposed=true}
 },[source,prev,next,drag,w,h,k,s.brush,s.doc.media])
 useEffect(()=>{
  for(const near of [scene.frames[s.i-1],scene.frames[s.i+1]])if(near)ensureFrame(s.doc,near).catch(()=>{})
 },[s.i,scene,s.doc])
 const point=(e:{clientX:number;clientY:number})=>{
  const r=stageBox.current!.getBoundingClientRect()
  return {x:(e.clientX-r.left)*w/r.width,y:(e.clientY-r.top)*h/r.height}
 }
 function zoomAt(client:Point,amount:number){
  const st=read(),b=root.current!.getBoundingClientRect(),value=round(clamp(amount,.25,5),100)
  const x=client.x-b.left-b.width/2,y=client.y-b.top-b.height/2
  ui({zoom:value,panX:x-(x-st.panX)*value/st.zoom,panY:y-(y-st.panY)*value/st.zoom})
 }
 useEffect(()=>{
  const el=root.current!
  const wheel=(e:WheelEvent)=>{
   e.preventDefault()
   const st=read()
   const mult=Math.exp(-clamp(e.deltaY*(e.deltaMode===1?18:1),-400,400)*.002)
   const box=stageBox.current!.getBoundingClientRect()
   if(st.tool==='background'&&!isFlat(currentFrame(st).bg)&&!e.altKey&&e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom){
    const [dw,dh]=formats[st.doc.format]
    cropBackground({origin:{x:dw*(e.clientX-box.left)/box.width,y:dh*(e.clientY-box.top)/box.height},shift:{x:0,y:0},factor:mult},'bg-wheel')
   }else zoomAt({x:e.clientX,y:e.clientY},st.zoom*mult)
  }
  el.addEventListener('wheel',wheel,{passive:false})
  return ()=>el.removeEventListener('wheel',wheel)
 },[])
 function down(e:PE<HTMLDivElement>){
  if(e.button!==0&&e.button!==1)return
  e.preventDefault();stop()
  const el=e.currentTarget,client={x:e.clientX,y:e.clientY},p=point(e)
  const grab=(e.target as Element).closest('.joint-point')??el
  grab.setPointerCapture(e.pointerId);pointers.current.set(e.pointerId,client)
  if(pointers.current.size===2){
    const [l,r]=[...pointers.current.values()]
    const center={x:(l.x+r.x)/2,y:(l.y+r.y)/2}
    active.current={p,mode:'pinch',client:center,zoom:s.zoom,pan:{x:s.panX,y:s.panY},pinch:Math.max(1,Math.hypot(l.x-r.x,l.y-r.y))}
    if(s.tool==='background'&&!isFlat(frame.bg)){
     active.current.bg=frame.bg
     active.current.p=point({clientX:center.x,clientY:center.y})
    }
    setDrag(null);return
  }
  if(pointers.current.size>2)return
  const action=(e.target as HTMLElement).closest<HTMLElement>('[data-action]')?.dataset.action
  const inside=p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h
  const d:Drag={mode:'layer',p,client}
  if(s.tool==='pan'||space.current||e.button===1||(!inside&&!action&&s.zoom>1)){
   d.mode='pan';d.pan={x:s.panX,y:s.panY}
  }else if(s.tool==='pen'&&inside){
   d.mode='pen';d.points=[p]
  }else if(s.tool==='background'&&inside){
   if(isFlat(frame.bg)){openPane('location');return}
   d.mode='bg';d.bg=frame.bg
  }else{
   const hit=action?selected:inside?hitLayer(frame,p,(mobile?7:3)/k):null
   if(!hit){selectLayer(null);return}
   if(hit.locked)return
   if(hit.id!==s.layer)selectLayer(hit.id)
   d.initial=hit
   if(action?.startsWith('joint:')&&hit.kind==='actor'&&hit.rig){
    d.mode='joint'
    d.joint=action.slice(6) as Handle
   }else if(action==='rotate'){
    d.mode='rotate';d.anchor=middle(hit)
    d.startAngle=Math.atan2(p.y-d.anchor.y,p.x-d.anchor.x)
   }else if(action){
    d.mode='scale'
    const [x,y,bw,bh]=localBounds(hit)
    d.anchor=toWorld(hit,{x:action.endsWith('w')?x+bw:x,y:action.startsWith('n')?y+bh:y})
   }
  }
  active.current=d;setDrag(d)
 }
 function move(e:PE<HTMLDivElement>){
  if(!pointers.current.has(e.pointerId))return
  pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY})
  const d=active.current
  if(!d)return
  const p=point(e),dx=p.x-d.p.x,dy=p.y-d.p.y
  if(d.mode==='pinch'&&pointers.current.size===2){
   const [l,r]=[...pointers.current.values()]
   if(d.bg){
    d.crop={origin:d.p,factor:Math.hypot(l.x-r.x,l.y-r.y)/d.pinch!,shift:{x:((l.x+r.x)/2-d.client.x)/k,y:((l.y+r.y)/2-d.client.y)/k}}
    d.bg=transformBackground(frame.bg,d.crop)
    setDrag({...d});return
   }
   const b=e.currentTarget.getBoundingClientRect()
   const value=clamp(d.zoom!*Math.hypot(l.x-r.x,l.y-r.y)/d.pinch!,.25,5)
   const x=d.client.x-b.left-b.width/2,y=d.client.y-b.top-b.height/2
   ui({zoom:value,panX:(l.x+r.x)/2-b.left-b.width/2-(x-d.pan!.x)*value/d.zoom!,
    panY:(l.y+r.y)/2-b.top-b.height/2-(y-d.pan!.y)*value/d.zoom!})
   return
  }
  if(d.mode==='pan'){
   ui({panX:d.pan!.x+e.clientX-d.client.x,panY:d.pan!.y+e.clientY-d.client.y});return
  }
  if(d.mode==='pen'){
   const last=d.points!.at(-1)!
   if(Math.hypot(last.x-p.x,last.y-p.y)*k>.85)d.points!.push(p)
  }
  if(d.mode==='bg'){
   d.crop={origin:d.p,factor:1,shift:{x:dx,y:dy}}
   d.bg=transformBackground(frame.bg,d.crop)
  }
  const start=d.initial
  if(start){
    const l={...start}
    if(d.mode==='joint'&&d.joint&&l.kind==='actor'&&l.rig){
     d.delta={x:dx,y:dy}
     try{l.rig=shiftedJoint(l,l.rig,d.joint,d.delta)}
     catch(error){toast(error instanceof Error?error.message:'Не удалось переместить сустав');return}
    }
    if(d.mode==='layer'){
     l.x+=dx;l.y+=dy
     const snap=(mobile?6:4)/k
     d.guides=''
     if(!e.altKey&&Math.abs(l.x-w/2)<snap){l.x=w/2;d.guides+='x'}
     if(!e.altKey&&Math.abs(l.y-h/2)<snap){l.y=h/2;d.guides+='y'}
    }
    if(d.mode==='scale'){
      const fixed=d.anchor!,vx=d.p.x-fixed.x,vy=d.p.y-fixed.y
      const factor=((p.x-fixed.x)*vx+(p.y-fixed.y)*vy)/Math.max(1,vx*vx+vy*vy)
      l.scale=clamp(start.scale*factor,.04,12)
      const ratio=l.scale/start.scale
      l.x=fixed.x+(start.x-fixed.x)*ratio
      l.y=fixed.y+(start.y-fixed.y)*ratio
    }
    if(d.mode==='rotate'){
      const fixed=d.anchor!
      const a=start.angle+(Math.atan2(p.y-fixed.y,p.x-fixed.x)-d.startAngle!)*180/Math.PI
      const step=e.shiftKey?15:90
      const snap=Math.round(a/step)*step
      l.angle=e.shiftKey||Math.abs(snap-a)<3?snap:a
      l.angle=((l.angle%360+540)%360)-180
      const delta=rotate({x:start.x-fixed.x,y:start.y-fixed.y},l.angle-start.angle)
      l.x=fixed.x+delta.x;l.y=fixed.y+delta.y
    }
    d.next=l
  }
  setDrag({...d})
 }
 function end(e:PE<HTMLDivElement>,cancel=false){
  pointers.current.delete(e.pointerId)
  const d=active.current
  active.current=null;setDrag(null)
  if(!d||cancel)return
  if(d.next&&d.initial&&Math.hypot(e.clientX-d.client.x,e.clientY-d.client.y)>.9){
   if(d.joint&&d.delta)commitJoint(d.joint,d.delta)
   else updateTransform(d.next,d.initial)
  }
  if(d.crop&&d.bg){
    if(d.bg.x===frame.bg.x&&d.bg.y===frame.bg.y&&d.bg.zoom===frame.bg.zoom){
     if(Math.hypot(d.crop.shift.x,d.crop.shift.y)*k>12)toast('Край изображения. Приблизьте фон, чтобы сдвинуть его дальше.')
    }else cropBackground(d.crop)
  }
  if(d.points?.length)addLayer(penLayer(d.points,s),{tool:'pen',layer:null,sheet:s.sheet})
 }
 const hide=s.playing||s.tool==='pen'||s.tool==='background'||s.modal==='present'
 return <main className="stage" aria-label="Сцена">
  <CameraTools/>
  <div className={'work-area '+(s.tool==='select'?'selecting':s.tool)+(drag?' dragging':'')} ref={root} onPointerDown={down} onPointerMove={move}
    onPointerUp={e=>end(e)} onPointerCancel={e=>end(e,true)} onLostPointerCapture={e=>{if(pointers.current.has(e.pointerId))end(e,true)}}
    onDoubleClick={e=>{if((e.target as Element).closest('.joint-point'))return;if(s.tool==='select'&&!selected)ui({tool:'background',showInspector:true});else if(selected)openPane('properties')}} onContextMenu={e=>e.preventDefault()}>
    <div className="paper" ref={stageBox} style={{width:w*k,height:h*k,left:'calc(50% + '+s.panX+'px)',top:'calc(50% + '+s.panY+'px)'}}>
      <canvas className="film" aria-label={'Кадр '+(s.i+1)+'. '+scene.name} ref={can}/>
      {loading&&<div className="loading-canvas"><i/></div>}
      {s.guides&&!s.playing&&<div className="grid-lines"/>}
      {drag?.guides?.includes('x')&&<div className="guide x"/>}
      {drag?.guides?.includes('y')&&<div className="guide y"/>}
      {view&&!view.locked&&!view.hidden&&!hide&&(s.tool==='joints'&&view.kind==='actor'&&view.rig?
       <Joints actor={view} pose={view.rig} k={k} active={drag?.joint} mobile={mobile}/>:<Selection layer={view} k={k}/> )}
      {!s.playing&&s.modal!=='present'&&<AnchorOverlay scale={k}/>} 
    </div>
    {s.onion&&!s.playing&&<span className="tool-hint"><Layers2 size={14}/>Калька</span>}
    {s.tool==='background'&&!mobile&&!isFlat(source.bg)&&<div className="bg-toolbar" onPointerDown={e=>e.stopPropagation()} onDoubleClick={e=>e.stopPropagation()}>
     <Image size={15}/><span>Фон</span>
     <Icon icon={Minus} size={15} label="Уменьшить фон" onClick={()=>zoomBackground(1/1.125)}/>
     <span>{Math.round(source.bg.zoom*100)}%</span>
     <Icon icon={Plus} size={15} label="Увеличить фон" onClick={()=>zoomBackground(1.125)}/>
     <i className="divider"/>
     <button className="ink-link" onClick={()=>ui({tool:'select'})}><Check size={15}/> Готово</button>
    </div>}
    {drag?.next&&<span className="tool-hint right">{drag.joint?jointLabel(drag.joint):drag.mode==='scale'?Math.round(drag.next.scale*100)+'%':drag.mode==='rotate'?Math.round(drag.next.angle)+'°':Math.round(drag.next.x)+' × '+Math.round(drag.next.y)}</span>}
  </div>
  {mobile&&<div className="mobile-selection">{s.tool==='pen'?<>
   <button className="flex" onClick={()=>openPane('draw')}><i className="dot" style={{background:s.brush.color}}/>Кисть · {s.brush.size} px</button>
   <button className="ink-link" onClick={()=>ui({tool:'select',pane:'actor',sheet:null})}>Готово</button>
  </>:s.tool==='background'?<>
   <button className="flex" onClick={()=>openPane('properties')}>Положение фона <span className="ink-link">{Math.round(source.bg.zoom*100)}%</span></button>
   {!isFlat(source.bg)&&<>
    <Icon icon={Minus} size={15} label="Уменьшить фон" onClick={()=>zoomBackground(1/1.125)}/>
    <Icon icon={Plus} size={15} label="Увеличить фон" onClick={()=>zoomBackground(1.125)}/>
   </>}
   <button className="ink-link" onClick={()=>ui({tool:'select',sheet:null})}>Готово</button>
  </>:selected?<>
   <button className="flex" onClick={()=>openPane('properties')}><span>{selected.name}</span><span className="ink-link">Настроить</span><ChevronDown size={14}/></button>
   <JointTool mobile/>
   <Icon icon={Copy} label="Дублировать слой" onClick={()=>duplicateLayer()}/>
   <Icon icon={Trash2} label="Удалить слой" disabled={selected.locked} onClick={removeLayer}/>
   <Icon icon={X} label="Снять выделение" onClick={()=>selectLayer(null)}/>
  </>:<><button className="flex" onClick={()=>openPane('location')}><Image size={16}/>Изменить фон</button>
   <button className="ink-link" onClick={()=>{ui({tool:'background'});openPane('properties')}}>Положение фона</button></>}</div>}
 </main>
}
