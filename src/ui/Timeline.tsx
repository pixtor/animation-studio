import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {BetweenHorizontalStart,ChevronFirst,ChevronLast,Clock3,Copy,MoreHorizontal,Pause,Plus,Repeat2,SquareDashed,StepBack,StepForward,Trash2,ZoomIn,ZoomOut,Play,ArrowLeft,ArrowRight,CopyPlus,ClipboardPaste,CheckCheck} from 'lucide-react'
import {fpsOptions,clamp,tickAt,timecode,totalTicks,positionAt,formats} from '../core/model'
import {bounds,change,copyFrames,currentFrame,currentScene,duplicateFrames,elapsed,forFrames,go,goScene,modal,moveFrame,openPane,paste,play,read,removeFrames,reverseFrames,selectAll,stop,ui,useEditor} from '../core/store'
import {startSound} from '../core/audio'
import {planAudio} from '../core/sceneAudio'
import {Icon,Item,NumberField,Pop,Range,Select,smallScreen,useMedia} from './Atoms'
import {Preview} from './Preview'
import {Layers3} from 'lucide-react'
import {Wave} from './Sound'

export function usePlayback(){
 const playing=useEditor(s=>s.playing),doc=useEditor(s=>s.doc)
 useEffect(()=>{
  if(!playing)return
  const length=totalTicks(doc)
  if(!length){stop();return}
  let base=Math.min(read().playTick,length-1)
  let clock:number,last=base-1,id=0
  function begin(){clock=performance.now();step(clock)}
  let endAudio=startSound(doc,base/doc.fps,begin)
  function step(now:number){
   let target=base+Math.max(0,Math.floor((now-clock)*doc.fps/1000))
   if(target>=length){
    if(!read().loop){
     const {s,i}=positionAt(doc,length-1)
     ui({playing:false,s,i,playTick:length-1})
     return
    }
    endAudio()
    target%=length;base=target
    endAudio=startSound(doc,target/doc.fps,begin)
    return
   }
   if(target!==last){
    const {s,i,frame}=positionAt(doc,target)
    const selection=read().layer
    const layer=frame.layers.some(l=>l.id===selection)?selection:frame.layers.find(x=>x.kind==='actor')?.id??frame.layers.at(-1)?.id??null
    ui({s,i,layer,playTick:target,scope:'frame'})
    last=target
   }
   id=requestAnimationFrame(step)
  }
  const hidden=()=>{if(document.hidden)stop()}
  document.addEventListener('visibilitychange',hidden)
  return ()=>{endAudio();cancelAnimationFrame(id);document.removeEventListener('visibilitychange',hidden)}
 },[playing,doc])
}
export function stepFrame(delta:number,extend=false){
 const a=read()
 if(a.i+delta>=currentScene(a).frames.length&&a.s<a.doc.scenes.length-1&&!extend)goScene(a.s+1)
 else if(a.i+delta<0&&a.s>0&&!extend){goScene(a.s-1);go(currentScene(read()).frames.length-1)}
 else go(a.i+delta,extend)
}
export function Transport({expanded=false}:{expanded?:boolean}){
 const s=useEditor()
 const last=s.s===s.doc.scenes.length-1&&s.i===currentScene(s).frames.length-1
 const begin=s.s===0&&s.i===0
 return <div className={'transport'+(expanded?' expanded':'')}>
  <Icon icon={ChevronFirst} label="В начало проекта (Home)" size={18} onClick={()=>goScene(0)} disabled={begin&&!s.playing}/>
  <Icon icon={StepBack} label="Предыдущий кадр" size={17} onClick={()=>stepFrame(-1)} disabled={begin&&!s.playing}/>
  <button className="play" aria-label={s.playing?'Пауза':'Воспроизвести'} onClick={play} title="Воспроизведение (Пробел)">{s.playing?<Pause size={17} fill="currentColor"/>:<Play size={17} fill="currentColor"/>}</button>
  <Icon icon={StepForward} label="Следующий кадр" size={17} onClick={()=>stepFrame(1)} disabled={last&&!s.playing}/>
  <Icon icon={ChevronLast} label="В конец проекта (End)" size={18} onClick={()=>{goScene(s.doc.scenes.length-1);go(currentScene(read()).frames.length-1)}} disabled={last&&!s.playing}/>
 </div>
}
export function Timer(){
 const s=useEditor(),fps=s.doc.fps
 return <div className="timecode"><span>{timecode(elapsed(s)/fps)}</span><i>/</i>{timecode(totalTicks(s.doc)/fps)}</div>
}
function FrameMenu(){
 const s=useEditor(),f=currentFrame(s),scene=currentScene(s)
 return <Pop width={245} button={toggle=><Icon label="Действия с кадрами" icon={MoreHorizontal} onClick={toggle}/>}>
 {close=>{
  const action=(fn:()=>void)=>()=>{close();fn()}
  return <>
   <h4>Длительность кадра</h4>
   <div className="timing"><NumberField value={f.ticks} onChange={v=>forFrames(fr=>{fr.ticks=v},'ticks',{},'frame')} label="Длительность в тактах" min={1} max={3600} precision={0} suffix="×"/><span>{(f.ticks/s.doc.fps).toFixed(2)} с</span></div>
   <hr/>
   <Item icon={SquareDashed} onClick={action(()=>duplicateFrames(true))}>Пустой кадр</Item>
   <Item icon={Copy} onClick={action(()=>duplicateFrames())} shortcut="Ctrl D">Дублировать</Item>
   <Item icon={Layers3} onClick={action(()=>modal('motions'))} shortcut="Shift M">Дорожки движений</Item>
   <Item icon={BetweenHorizontalStart} onClick={action(()=>modal('tween'))} disabled={scene.frames.length<2}>Промежуточные кадры</Item>
   <Item icon={ArrowLeft} disabled={!s.i} onClick={action(()=>moveFrame(s.i,s.i-1))}>Переместить влево</Item>
   <Item icon={ArrowRight} disabled={s.i>=scene.frames.length-1} onClick={action(()=>moveFrame(s.i,s.i+1))}>Переместить вправо</Item>
   <Item icon={CheckCheck} onClick={action(selectAll)} shortcut="Ctrl A">Выбрать все</Item>
   <Item icon={CopyPlus} onClick={action(copyFrames)}>Копировать кадры</Item>
   <Item icon={ClipboardPaste} disabled={!s.copiedFrames?.length} onClick={action(paste)}>Вставить кадры</Item>
   <Item icon={Repeat2} onClick={action(reverseFrames)}>Обратный порядок</Item>
   <Item icon={Trash2} danger onClick={action(removeFrames)}>Удалить кадры</Item>
  </>
 }}
 </Pop>
}
function FPS(){
 const fps=useEditor(a=>a.doc.fps)
 return <Select value={String(fps)} label="Частота кадров" className="fps" options={fpsOptions.map(k=>[String(k),k+' к/с'])} onChange={v=>change(d=>{d.fps=Number(v)})}/>
}
function FrameControls(){
 const s=useEditor(),f=currentFrame(s),[from,to]=bounds(s)
 const multi=from!==to
 return <div className="timeline-tools">
  <div className="frame-tools">
   <h2>Кадры</h2><span className="frame-count">{multi?(to-from+1)+' выбрано':currentScene(s).frames.length}</span>
   <i className="divider"/>
   <button className="add-frame" title="Добавить пустой кадр" aria-label="Добавить кадр" onClick={()=>duplicateFrames(true)}><Plus size={16}/> <span>Кадр</span></button>
   <Icon label="Дублировать кадр (Ctrl D)" icon={Copy} onClick={()=>duplicateFrames()} size={17}/>
   <button className="tween" aria-label="Промежуточные кадры" title="Промежуточные кадры (T)" onClick={()=>modal('tween')} disabled={currentScene(s).frames.length<2}><BetweenHorizontalStart size={17}/><span>Между</span></button>
   <button className="motion-entry" type="button" aria-label="Дорожки движений" title="Дорожки движений (Shift M)" onClick={()=>modal('motions')}><Layers3 size={16}/><span>Дорожки</span></button>
   <Icon label="Удалить кадр" icon={Trash2} className="delete-frame" onClick={removeFrames} size={17}/>
   <FrameMenu/>
  </div>
  <div className="center-tools"><Transport/><Timer/></div>
  <div className="timeline-settings">
   <Icon label="Зациклить воспроизведение" icon={Repeat2} active={s.loop} onClick={()=>ui({loop:!s.loop})} size={18}/>
   <FPS/>
   <div className="ticks-field" title={'Длительность кадра '+(f.ticks/s.doc.fps).toFixed(2)+' с'}><NumberField label="Время показа кадра" prefix={<Clock3 size={14}/>} value={f.ticks} min={1} max={3600} suffix="×" precision={0} onChange={n=>forFrames(fr=>{fr.ticks=n},'ticks',{},'frame')}/></div>
   <i className="divider"/>
   <div className="timeline-zoom">
    <Icon icon={ZoomOut} label="Уменьшить кадры" size={15} onClick={()=>ui({timelineWidth:Math.max(s.timelineWidth-12,54)})}/>
    <Range min={54} max={158} value={s.timelineWidth} label="Масштаб шкалы кадров" onChange={k=>ui({timelineWidth:k})}/>
    <Icon icon={ZoomIn} label="Увеличить кадры" size={15} onClick={()=>ui({timelineWidth:Math.min(s.timelineWidth+12,158)})}/>
   </div>
  </div>
 </div>
}
export function Timeline(){
 const s=useEditor(),mobile=useMedia(smallScreen)
 const scene=currentScene(s),[from,to]=bounds(s)
 const [aw,ah]=formats[s.doc.format]
 const portrait=aw<ah
 const boxW=Math.max(42,Math.round((mobile?.79:1)*s.timelineWidth*(portrait?.61:aw===ah?.84:1)))
 const gap=mobile?6:8,slot=boxW+gap
 const track=useRef<HTMLDivElement>(null)
 const [drag,setDrag]=useState<number|null>(null),[point,setPoint]=useState<number|null>(null)
 const [view,setView]=useState({left:0,width:1500})
 const count=scene.frames.length
 const pad=mobile?12:22
 const start=tickAt(s.doc,s.s,0)
 const ticks=[0]
 for(const f of scene.frames)ticks.push(ticks.at(-1)!+f.ticks)
 function screenTime(t:number){
  const pos=t*s.doc.fps
  if(pos<=0)return 0
  if(pos>=ticks[count])return count*slot
  const i=ticks.findIndex(n=>n>pos)-1
  return slot*(i+(pos-ticks[i])/(ticks[i+1]-ticks[i]))
 }
 useLayoutEffect(()=>{
   const el=track.current!
   const item=pad+slot*s.i
   if(item+boxW+pad>el.scrollLeft+el.clientWidth||item<el.scrollLeft+pad-1){
    el.scrollLeft=Math.max(0,item-(s.playing?el.clientWidth*.3:el.clientWidth*.5))
   }
   setView(old=>old.left===el.scrollLeft&&old.width===el.clientWidth?old:{left:el.scrollLeft,width:el.clientWidth})
 },[s.s,s.i,slot,count,s.playing,boxW,pad])
 useEffect(()=>{
  const el=track.current!
  const resize=new ResizeObserver(()=>setView({left:el.scrollLeft,width:el.clientWidth}));resize.observe(el)
  const wheel=(e:WheelEvent)=>{
   if(e.ctrlKey||e.metaKey){
    e.preventDefault();ui({timelineWidth:clamp(read().timelineWidth-Math.sign(e.deltaY)*8,54,158)})
   }else if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&el.scrollWidth>el.clientWidth&&el.scrollHeight<=el.clientHeight){
    el.scrollLeft+=e.deltaY;e.preventDefault()
   }
  }
  el.addEventListener('wheel',wheel,{passive:false})
  return ()=>{el.removeEventListener('wheel',wheel);resize.disconnect()}
 },[])
 const leftIndex=Math.max(0,Math.floor(view.left/slot)-6),rightIndex=Math.min(count,Math.ceil((view.left+view.width)/slot)+6)
 const tracks=useMemo(()=>s.doc.sounds.length?planAudio(s.doc,s.s).slices:[],[s.doc,s.s])
 const [long,hold]=useState<number|null>(null)
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null)
 function cancel(){if(timer.current)clearTimeout(timer.current);timer.current=null}
 useEffect(()=>()=>cancel(),[])
 return <div className={'timeline'+(portrait?' portrait':'')+(tracks.length?' has-sound':'')}>
  <FrameControls/>
  {mobile&&<div className="mobile-time">
    <strong>Кадр {s.i+1} <span>из {count}</span></strong>
    <Timer/>
    <FPS/>
  </div>}
  <div className="timeline-scroll" ref={track} onScroll={e=>setView({left:e.currentTarget.scrollLeft,width:e.currentTarget.clientWidth})}>
   <div className="timeline-inner" style={{width:count*slot+pad*2+Math.min(62,boxW)}}>
    <div className="strip" style={{marginLeft:pad}}>
     {scene.frames.slice(leftIndex,rightIndex).map((f,n)=>{
      const i=n+leftIndex,selected=i===s.i
      const available=i>=from&&i<=to
      return <button key={f.id} className={'cel'+(selected?' current':'')+(available?' in-range':'')+(drag===i?' moving':'')+(point===i?' target':'')}
       style={{left:i*slot,width:boxW}}
       aria-label={'Кадр '+(i+1)} aria-pressed={selected} title={'Кадр '+(i+1)+' · '+timecode((start+ticks[i])/s.doc.fps)}
       onClick={e=>{if(long===i){hold(null);return}go(i,e.shiftKey)}}
       onPointerDown={e=>{if(e.pointerType==='touch'){cancel();timer.current=setTimeout(()=>{hold(i);go(i,true)},550)}}}
       onPointerUp={cancel} onPointerCancel={cancel} onPointerMove={e=>{if(Math.abs(e.movementX)>3)cancel()}}
       draggable={!mobile} onDragStart={e=>{setDrag(i);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(i))}}
       onDragOver={e=>{if(drag!==null){e.preventDefault();setPoint(i)}}} onDrop={e=>{
        if(drag!==null){e.preventDefault();moveFrame(drag,i)}setPoint(null);setDrag(null)
       }} onDragEnd={()=>{setPoint(null);setDrag(null)}}>
       <span className="cel-number">{String(i+1).padStart(2,'0')}</span>
       <div className="still">
        <Preview small frame={f} format={s.doc.format} media={s.doc.media} label={'Рисунок '+(i+1)}/>
        {f.ticks>1&&<span className="hold-time">×{f.ticks}</span>}
       </div>
      </button>
     })}
     <button className="plus-cel" style={{left:count*slot,width:Math.min(62,boxW)}} title="Добавить кадр в конец" aria-label="Добавить кадр в конец" onClick={()=>{go(count-1);duplicateFrames()}}><Plus size={21}/></button>
    </div>
    {!!tracks.length&&<div className="audio-tracks" style={{marginLeft:pad}}>
     {tracks.map(slice=>{
      const c=slice.clip,label=(c.sceneId?'Сцена':'Проект')+' · '+c.name
      const x=screenTime(slice.start),end=screenTime(slice.start+slice.length)
      return <div key={c.id} className="audio-line"><button className={'audio-region'+(c.sceneId?' scene-track':'')+(c.muted?' muted':'')} style={{left:x,width:Math.max(8,end-x)}} onClick={()=>{ui({activeSound:c.id});openPane('audio')}} title={label} aria-label={label}>
       <Wave item={c} slice={slice} media={s.doc.media[c.media]}/><span>{c.name}</span>
      </button></div>
     })}
    </div>}
    <div className="playhead" aria-hidden style={{left:pad+s.i*slot+Math.round((s.playing?(s.playTick-start-ticks[s.i])/currentFrame(s).ticks:0)*boxW)}}/>
   </div>
  </div>
 </div>
}
