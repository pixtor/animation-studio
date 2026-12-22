import {useRef,useState} from 'react'
import type {PointerEvent} from 'react'
import {ArrowLeftRight,ChevronDown,ChevronUp,Copy,Eye,EyeOff,Layers3,Plus,Search,Trash2,X} from 'lucide-react'
import {clamp,round} from '../../core/model'
import {Icon,NumberField,Range} from '../../ui/Atoms'
import {groupNames,sharesLane,laneName,motions,motionInfo,trackIssue,trackLimit} from './motions.mjs'
import type {MotionGroup,MotionId,MotionSide,MotionTrack} from './motions.mjs'
import './motion-tracks.css'

type Props={
 value:MotionTrack[]
 update:(list:MotionTrack[])=>void
 seconds:number
 jump:(at:number)=>void
 embedded?:boolean
 near?:MotionSide
}
const pos=(n:number)=>round(n*100)+'%'
const middle=(t:MotionTrack)=>((t.start??0)+(t.end??1))/2
const groups=Object.keys(groupNames) as MotionGroup[]
const format=(v:number)=>String(round(v,100)).replace('.',',')
const freeSlot=(list:MotionTrack[],track:MotionTrack)=>{
 const others=list.filter(t=>!t.muted&&sharesLane(t,track)).sort((a,b)=>(a.start??0)-(b.start??0))
 let left=0,from=0,to=0
 for(const t of others){
   if((t.start??0)-left>to-from){from=left;to=t.start??0}
   left=Math.max(left,t.end??1)
 }
 if(1-left>to-from){from=left;to=1}
 return to-from>=.04?{start:from,end:to}:null
}
type Drag={index:number;edge:number;x:number;pixels:number;start:number;end:number;moved:boolean}

function Library({add,close}:{add:(motion:MotionId)=>void;close:()=>void}){
 const [filter,search]=useState('')
 const [group,select]=useState<MotionGroup>()
 const normalize=(text:string)=>text.toLowerCase().replaceAll('ё','е')
 const words=normalize(filter.trim()).split(/\s+/)
 const matches=motions.filter(t=>{
   if(group&&t.group!==group)return false
   const text=normalize([t.name,groupNames[t.group],t.hint,t.keywords,t.id].join(' '))
   return words.every(word=>text.includes(word))
 })
 return <div className="mt-library">
  <div className="mt-search"><Search size={16}/><input aria-label="Поиск движения" value={filter} placeholder="Найти движение" onChange={e=>search(e.target.value)}/>
   <Icon icon={X} size={15} label="Закрыть каталог" onClick={close}/>
  </div>
  <div className="mt-tabs">
   <button type="button" aria-pressed={!group} onClick={()=>select(undefined)}>Все {motions.length}</button>
   {groups.map(id=><button type="button" aria-pressed={group===id} key={id} onClick={()=>select(id)}>{groupNames[id]}</button>)}
  </div>
  <div className="mt-shelf">
   {matches.map(m=><button type="button" data-channel={m.channel} key={m.id} onClick={()=>add(m.id)} title={m.hint} aria-label={'Добавить движение «'+m.name+'»'}>
    <i/><span>{m.name}<small>{groupNames[m.group]}</small></span><Plus size={14}/>
   </button>)}
   {!matches.length&&<small>Попробуйте другое название или категорию.</small>}
  </div>
 </div>
}

export function MotionTracks({value:list,update,seconds:duration,jump,embedded=false,near='right'}:Props){
 const [opened,toggle]=useState(!embedded||!!list.length)
 const [library,show]=useState(!list.length&&!embedded)
 const [index,focus]=useState(0)
 const [hint,say]=useState('')
 const drag=useRef<Drag|null>(null)
 const seconds=duration>0?duration:1
 const active=Math.min(index,list.length-1)
 const t=list[active]
 const m=t&&motionInfo[t.motion]
 const start=t?.start??0,end=t?.end??1
 const full=list.length>=trackLimit
 function change(i:number,patch:Partial<MotionTrack>,quiet=false){
  const next=list.map((t,j)=>i===j?{...t,...patch}:t)
  const issue=trackIssue(next)
  if(issue){say(issue);return}
  say('')
  update(next)
  if(!quiet)jump(middle(next[i]))
 }
 function append(motion:MotionId,copy?:MotionTrack){
   if(full){say('В такте уже '+trackLimit+' движений.');return}
   const info=motionInfo[motion]
   let clip:MotionTrack=copy?{...copy,muted:false}:{motion}
   if(info.sided)clip.side=copy?(copy.side==='left'?'right':'left'):near
   let slot=freeSlot(list,clip)
   if(!slot&&info.sided&&!copy){
    clip.side=near==='left'?'right':'left'
    slot=freeSlot(list,clip)
   }
   if(!slot){
    say('Дорожка «'+laneName(clip)+'» занята. Сократите отрезок или выключите его, чтобы освободить время.')
    return
   }
   if(!copy||trackIssue([...list,clip]))clip={...clip,...slot}
   say('');focus(list.length);update([...list,clip]);show(false)
 }
 function down(e:PointerEvent<HTMLButtonElement>,i:number){
   if(e.button!==0)return
   const target=e.target as HTMLElement
   drag.current={index:i,x:e.clientX,edge:Number(target.dataset.edge||0),pixels:e.currentTarget.parentElement!.getBoundingClientRect().width,start:list[i].start??0,end:list[i].end??1,moved:false}
   e.currentTarget.setPointerCapture(e.pointerId)
   focus(i)
 }
 function move(e:PointerEvent<HTMLButtonElement>){
   const d=drag.current
   if(!d||!e.currentTarget.hasPointerCapture(e.pointerId))return
   if(!d.moved&&Math.abs(e.clientX-d.x)<3)return
   d.moved=true
   const diff=(e.clientX-d.x)/Math.max(1,d.pixels)
   const size=d.end-d.start
   const left=d.edge>0?d.start:clamp(d.start+diff,0,d.edge<0?d.end-.02:1-size)
   const right=d.edge<0?d.end:d.edge>0?clamp(d.end+diff,d.start+.02,1):left+size
   if(right-left>=.009)change(d.index,{start:round(left),end:round(right)},true)
 }
 const mirror=()=>{
  update(list.map(t=>motionInfo[t.motion].sided||motionInfo[t.motion].directed?{...t,side:t.side==='left'?'right':'left'}:t))
  say('')
 }
 return <section className={'mt-editor'+(embedded?' mt-embedded story-span':'')} aria-label="Дорожки движений">
  <div className="mt-head">
   <button type="button" className="mt-title" aria-expanded={opened} onClick={()=>{toggle(!opened);if(!list.length)show(true)}}>
    <Layers3 size={16}/> Дорожки <b>{list.length||'0'}</b>{opened?<ChevronUp size={14}/>:<ChevronDown size={14}/>}
   </button>
   {opened&&list.some(t=>motionInfo[t.motion].directed||motionInfo[t.motion].sided)&&<Icon label="Поменять стороны всех движений" icon={ArrowLeftRight} size={16} onClick={mirror}/>}
   <button type="button" className="mt-add" disabled={full} aria-expanded={opened&&library} onClick={()=>{show(!opened||!library);toggle(true);say('')}}>
     <Plus size={14}/> {library&&opened?'Каталог':'Движение'}
   </button>
  </div>
  {opened&&<>
   {library&&<Library add={append} close={()=>show(false)}/>}
   {hint&&<p className="mt-warning" role="status">{hint}</p>}
   {!list.length?<p className="mt-empty">Совмещайте движения разных частей тела. Добавьте взмах руки и раскройте ладонь чуть позже.</p>:<>
    <div className="mt-sheet">
     <div className="mt-axis"><small>Время</small><span>{[0,.25,.5,.75,1].map(n=><i key={n}>{format(seconds*n)}{n===1?' с':''}</i>)}</span><b/></div>
     {list.map((v,i)=>{
       const info=motionInfo[v.motion]
       const from=v.start??0,to=v.end??1,name=laneName(v)
       const title=name+' · '+info.name+' · '+format(seconds*from)+'–'+format(seconds*to)+' с'
       return <div key={i} className={'mt-row'+(v.muted?' muted':'')+(active===i?' current':'')} data-channel={info.channel}>
        <button type="button" className="mt-label" onClick={()=>{focus(i);jump(middle(v))}} title={title}>{name}</button>
        <div className="mt-bed">
         <button type="button" className="mt-bar" aria-pressed={active===i} title={title} aria-label={title} style={{left:pos(from),width:pos(to-from)}}
          onClick={e=>{focus(i);if(!e.detail||!drag.current?.moved)jump(middle(v));drag.current=null}}
          onPointerDown={e=>down(e,i)} onPointerMove={move}
          onPointerCancel={()=>{drag.current=null}}
          onKeyDown={e=>{
           if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
           e.preventDefault()
           const step=(e.shiftKey?.05:.01)*(e.key==='ArrowRight'?1:-1)
           const diff=clamp(step,-from,1-to)
           change(i,{start:round(from+diff),end:round(to+diff)})
          }}>
          <i data-edge="-1"/><span>{info.name}{(v.repeat??1)>1?' ×'+v.repeat:''}</span><i data-edge="1"/>
         </button>
        </div>
        <Icon size={15} icon={v.muted?EyeOff:Eye} label={(v.muted?'Включить':'Выключить')+' · '+name+' · '+info.name} onClick={()=>change(i,{muted:!v.muted},true)}/>
       </div>
      })}
    </div>
    <div className="mt-detail" data-channel={m.channel}>
     <div className="mt-current">
      <select aria-label="Движение на дорожке" value={m.id} onChange={e=>{
       const motion=e.target.value as MotionId
       change(active,{motion,hold:motionInfo[motion].cyclic?false:t.hold})
      }}>
       {motions.filter(el=>el.group===m.group).map(el=><option key={el.id} value={el.id}>{el.name}</option>)}
      </select>
      {(m.channel==='arm'||m.channel==='hand')&&<Icon icon={Copy} label="Дублировать на другую сторону" disabled={full} size={16} onClick={()=>append(m.id,t)}/>}
      <Icon icon={Trash2} label={'Удалить движение · '+m.name} size={16} onClick={()=>{
       update(list.filter((_,i)=>i!==active));say('');focus(Math.max(active-1,0));if(list.length===1)show(true)
      }}/>
     </div>
     <small>{m.hint}</small>
     {(m.group==='props'||m.group==='dialogue')&&<small>Это движение занимает руку и кисть с выбранной стороны.</small>}
     {(m.sided||m.directed)&&<div className="mt-sides">
      {(['left','right'] as const).map(s=><button type="button" key={s} aria-pressed={(t.side??'right')===s} onClick={()=>change(active,{side:s})}>
       {m.sided?(s==='left'?'Левая':'Правая'):(s==='left'?'Влево':'Вправо')}
      </button>)}
     </div>}
     <div className="mt-values">
      <span>Начало<NumberField label="Начало движения, с" value={start*seconds} min={0} max={Math.max(0,end*seconds-.01)} onChange={v=>change(active,{start:round(v/seconds,10000)})} suffix="с" step={.05} precision={2}/></span>
      <span>Конец<NumberField label="Конец движения, с" value={end*seconds} min={Math.min(seconds,start*seconds+.01)} max={seconds} onChange={v=>change(active,{end:round(v/seconds,10000)})} suffix="с" step={.05} precision={2}/></span>
      <span>Повторы<NumberField label="Число повторов" value={t.repeat??1} min={1} max={8} onChange={v=>change(active,{repeat:v},true)} suffix="×" precision={0}/></span>
     </div>
     <div className="mt-strength"><span>Сила</span><Range label="Сила движения" min={10} max={125} value={round((t.strength??1)*100,1)} onChange={v=>change(active,{strength:v/100},true)}/><b>{round((t.strength??1)*100,1)}%</b></div>
     {!m.cyclic&&<label className="mt-check"><input type="checkbox" checked={!!t.hold} onChange={e=>change(active,{hold:e.target.checked},true)}/>Удержать позу после движения</label>}
    </div>
   </>}
  </>}
 </section>
}
