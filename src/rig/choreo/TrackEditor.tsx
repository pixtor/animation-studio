import {useState} from 'react'
import {Camera,Plus,Trash2} from 'lucide-react'
import {Icon} from '../../ui/Atoms'
import {directions,props} from '../index'
import type {CharacterId} from '../types'
import type {Beat,Performance} from '../storyboard'
import type {CameraKey} from './script.mjs'
import {KeyEditor} from './KeyEditor'
import {MotionTracks} from './MotionTracks'
import dict from '../plan.json'

const autoView=new Set(['lift','pullup','pushup','sit','stand'])
function Role({beat:b,cast,update,location,locked,jump,seconds}:{seconds:number;beat:Performance;cast:CharacterId[];update:(p:Partial<Performance>)=>void;location:string;locked:boolean;jump:(at:number)=>void}){
 return <div className="story-fields">
  <label>Герой<select value={b.actor} onChange={e=>update({actor:e.target.value as CharacterId})}>
   {cast.map(id=><option key={id} value={id}>{dict.actors[id]}</option>)}
  </select></label>
  <label>Действие<select disabled={locked} value={b.action} onChange={e=>{
    const action=e.target.value as Performance['action']
    update({action,text:action==='speak'?b.text||'Привет!':action==='pose'?b.text:undefined,prop:action==='hold'?3:undefined,to:undefined,view:undefined})
   }}>
   {Object.entries(dict.actions).map(([id,name])=><option value={id} key={id}>{name}</option>)}
  </select></label>
  {b.note&&<small className="story-span">{b.note}</small>}
  {!locked&&<label className="story-span">Реплика{b.action!=='speak'?' · по желанию':''}
   <input maxLength={480} value={b.text??''} onChange={e=>update({text:e.target.value||undefined})}/>
  </label>}
  {b.action==='hold'&&<label className="story-span">Предмет<select value={b.prop||3} onChange={e=>update({prop:Number(e.target.value)})}>{props.map((name,n)=>n>0&&<option key={n} value={n}>{name}</option>)}</select></label>}
  <label>Выражение лица<select value={b.mood??''} onChange={e=>update({mood:(e.target.value||undefined) as Beat['mood']})}>
   <option value="">По действию</option>{Object.entries(dict.moods).map(([id,name])=><option key={id} value={id}>{name}</option>)}
  </select></label>
  {!autoView.has(b.action)&&<label>Ракурс<select value={b.view??''} onChange={e=>update({view:e.target.value===''?undefined:Number(e.target.value)})}>
   <option value="">Авто</option>{directions.map((t,i)=><option key={i} value={i}>{t}</option>)}
  </select></label>}
  {(b.actor==='timur'||b.actor==='emil')&&<label>Одежда<select value={b.outfit??''} onChange={e=>update({outfit:e.target.value as Performance['outfit']||undefined})}>
   <option value="">Из позы</option><option value="classic">Обычная</option><option value="resort">Летняя</option>
  </select></label>}
  {(b.action==='walk'||b.action==='run')&&<label>Финиш по X, %<input type="number" min={13} max={87} placeholder="Авто" value={b.to??''} onChange={e=>update({to:e.target.value===''?undefined:Math.max(0,Math.min(100,Number(e.target.value)))})}/></label>}
  {!locked&&<MotionTracks embedded seconds={seconds} value={b.tracks??[]} near={b.view&&b.view<4?'left':'right'} jump={jump} update={tracks=>update({tracks:tracks.length?tracks:undefined})}/>}
  <KeyEditor key={b.actor} poseOnly={locked} jump={jump} keys={b.keys??[]} update={keys=>update({keys})} location={location} character={b.actor}/>
 </div>
}

function Lens({track=[],update}:{track?:CameraKey[];update:(p?:CameraKey[])=>void}){
 const [expanded,toggle]=useState(false)
 const next=track.length?Math.min(1,track.at(-1)!.at+.25):1
 return <div className="story-lens">
  <button className="ghost" aria-expanded={expanded} type="button" onClick={()=>toggle(!expanded)}><Camera size={15}/> Камера{track.length?' · '+track.length:''}</button>
  {expanded&&<div className="lens-controls">
   <small>Задайте время в долях действия, масштаб и центр приближения по горизонтали и вертикали в процентах.</small>
   {track.map((k,j)=><div key={j} className="lens-step">
    {(['at','zoom','x','y'] as const).map((field,i)=>{
     const min=i===1?1:i===0&&j?+(track[j-1].at+.01).toFixed(2):0
     const max=i===1?4:i>1?100:track[j+1]?+(track[j+1].at-.01).toFixed(2):1
     return <label key={field}>{['Время','Зум','X','Y'][i]}
      <input type="number" value={k[field]??50} min={min} max={max} step={i>=2?1:.01} onChange={e=>update(track.map((a,v)=>j===v?{...a,[field]:Math.min(max,Math.max(min,+e.target.value))}:a))}/>
     </label>
    })}
    <Icon icon={Trash2} label="Удалить ключ камеры" onClick={()=>update(track.length>1?track.filter((_,v)=>v!==j):undefined)}/>
   </div>)}
   {track.length<12&&<button type="button" className="ghost" onClick={()=>{
    const a=track.slice()
    if(!a.length)a.push({at:1,zoom:1.35,x:50,y:45})
    else if(a.at(-1)!.at<.99)a.push({...a.at(-1)!,at:next})
    else{
     const gap=a.map((z,j)=>({j,value:z.at-(a[j-1]?.at||0)})).sort((l,r)=>r.value-l.value)[0]
     const index=gap.j,m=a[index]
     if(gap.value<.02)return
     a.splice(index,0,{...m,at:+(m.at-gap.value/2).toFixed(2)})
    }
    update(a)
   }}><Plus size={14}/>Ключ камеры</button>}
  </div>}
 </div>
}
export function StageBeat({beat:b,cast,update,location,locked=false,jump}:{beat:Beat;cast:CharacterId[];update:(p:Partial<Beat>)=>void;location:string;locked?:boolean;jump:(at:number,id:CharacterId)=>void}){
 const group=[b,...b.parallel||[]]
 const used=group.map(s=>s.actor)
 const next=cast.find(id=>!used.includes(id))
 return <div className="story-directions">
  <label className="story-duration">Длительность, с<input type="number" step={.05} min={.25} max={12} value={b.seconds||''} onChange={e=>update({seconds:Number(e.target.value)})}/></label>
  {group.map((role,i)=><div className="story-role" key={i+'-'+role.actor}>
   {!!i&&<div className="story-casting"><b>Одновременно</b><Icon icon={Trash2} label={'Убрать из такта · '+dict.actors[role.actor]} onClick={()=>update({parallel:b.parallel?.filter((_,j)=>j!==i-1)})}/></div>}
   <Role seconds={b.seconds} beat={role} jump={at=>jump(at,role.actor)} location={location} cast={cast.filter(id=>!used.includes(id)||id===role.actor)} locked={locked} update={patch=>i===0?update(patch):update({parallel:b.parallel?.map((t,j)=>i-1===j?{...t,...patch}:t)})}/>
  </div>)}
  {!locked&&<div className="story-rail">
   {next&&<button type="button" className="ghost" onClick={()=>update({parallel:[...b.parallel||[],{actor:next,action:'pose'}]})}><Plus size={16}/>Одновременно</button>}
   <Lens track={b.camera} update={camera=>update({camera})}/>
  </div>}
 </div>
}
