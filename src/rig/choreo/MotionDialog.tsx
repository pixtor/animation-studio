import {useMemo,useRef,useState} from 'react'
import {BookmarkPlus,Check,Plus,Trash2} from 'lucide-react'
import {z} from 'zod'
import {bounds,currentFrame,currentScene,modal,read,addActor,insertFrames,totalFrames,toast} from '../../core/store'
import {clamp,round,uid} from '../../core/model'
import type {Actor} from '../../core/model'
import {Dialog,Icon,NumberField} from '../../ui/Atoms'
import {LoopPreview} from '../../ui/LoopPreview'
import {characters} from '../index'
import {skeleton} from './previewSkeleton'
import {movementSpan,previewMotion} from './editMotion'
import type {MotionTrack} from './motions.mjs'
import {tracks as tracksSchema,trackIssue,motions,channelNames} from './motions.mjs'
import {MotionTracks} from './MotionTracks'
import './motion-dialog.css'

const close=()=>modal(null)
const bookmarkKey='slonyata-motion-clips-v1'
const bookmarkSchema=z.array(z.strictObject({name:z.string().min(1).max(64),tracks:tracksSchema})).max(100)
type Preset=z.infer<typeof bookmarkSchema>[number]
function loadPresets(){
 try{
  return bookmarkSchema.parse(JSON.parse(localStorage.getItem(bookmarkKey)||'[]'))
 }catch{return []}
}
function Combos({value,choose}:{value:MotionTrack[];choose:(tracks:MotionTrack[])=>void}){
 const [library,setLibrary]=useState<Preset[]>(loadPresets)
 const [name,type]=useState('')
 const [pick,select]=useState('')
 const [editing,show]=useState(false)
 const [message,tell]=useState('')
 function update(sets:Preset[]){
   try{
    localStorage.setItem(bookmarkKey,JSON.stringify(bookmarkSchema.parse(sets)))
    setLibrary(sets);tell('');return true
   }catch{tell('Не удалось сохранить набор в браузере. Проверьте доступ к локальному хранилищу.');return false}
 }
 function save(){
   const title=name.trim()
   if(!title||!value.length)return
   if(library.length>=100){tell('Сохранено 100 наборов. Освободите одно место.');return}
   if(library.some(l=>l.name===title)){tell('Такое название уже есть. Укажите другое.');return}
   if(update([...library,{name:title,tracks:value}])){
    select(title);show(false);type('');tell('Сохранено в этом браузере для всех героев.')
   }
 }
 const set=library.find(l=>l.name===pick)
 return <div className="track-combos">
  <div><b>Мои наборы</b><button type="button" className="ghost" disabled={!value.length} aria-expanded={editing} onClick={()=>{tell('');show(!editing)}}><BookmarkPlus size={14}/>Сохранить набор</button></div>
  {editing&&<div><input value={name} onChange={e=>type(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')save()}} maxLength={64} aria-label="Название набора" placeholder="Например, Приветствие"/><button type="button" className="ghost" disabled={!name.trim()||!value.length} onClick={save}>Сохранить</button></div>}
  {!!library.length&&<div>
   <select aria-label="Мои наборы" value={pick} onChange={e=>{select(e.target.value);tell('')}}><option value="">Выбрать набор</option>
    {library.map(l=><option key={l.name} value={l.name}>{l.name} · {l.tracks.length}</option>)}
   </select>
   <button type="button" className="ghost" disabled={!set} onClick={()=>{if(set){choose(set.tracks);tell('')}}}>{value.length?'Заменить':'Применить'}</button>
   <Icon icon={Trash2} size={15} label="Удалить набор" disabled={!set} onClick={()=>{if(set&&update(library.filter(l=>l!==set)))select('')}}/>
  </div>}
  {!!message&&<small role="status">{message}</small>}
 </div>
}

function EditActor({actor,project:state}:{actor:Actor;project:ReturnType<typeof read>}){
 const frames=currentScene(state).frames
 const {doc}=state
 const [from,to]=bounds(state)
 const span=movementSpan(frames,state.i,actor)
 const live=actor.movement&&(from===to||from===span.start&&to===span.end)
 const [region,mark]=useState(live?span:{start:from,end:to})
 const {start,end}=region
 const [duration,retime]=useState(()=>clamp(frames[from].ticks>=3?frames[from].ticks/doc.fps:2,.25,12))
 const [tracks,adjust]=useState<MotionTrack[]>(()=>live?actor.movement!.tracks:[])
 const [id]=useState(uid)
 const cursor=useRef<HTMLDivElement>(null)
 const [jump,seek]=useState<{index:number}>()
 const [before,compare]=useState(false)
 const [bones,showBones]=useState(false)
 const [flatten,bake]=useState(false)
 const view=actor.rig!.view
 const existing=actor.movement&&start===span.start&&end===span.end
 const single=start===end&&!existing
 const plan=useMemo(()=>{
   try{return previewMotion(frames,{actor,id,tracks,duration,fps:doc.fps,start,end,flatten})}
   catch(e){return e instanceof Error?e.message:'Движение недоступно для этой позы.'}
 },[actor,frames,id,tracks,duration,doc.fps,start,end,flatten])
 const sample=typeof plan==='string'?undefined:plan
 const count=sample?.frames.length||0
 const over=totalFrames(doc)+count-(end-start+1)>5000
 const error=typeof plan==='string'?plan:plan.error||(over?'В проекте может быть до 5 000 кадров. Сократите длительность.':trackIssue(tracks))
 const seconds=(sample?.frames.reduce((n,f)=>n+f.ticks,0)??0)/doc.fps||duration
 function playhead(i:number){
  cursor.current?.style.setProperty('--mt-play',(sample?.steps[i]??0)*100+'%')
 }
 const canCommit=!error&&!!sample?.frames.length&&(sample.existing||!flatten&&!!tracks.length)
 function selectRange(start:number,end:number){
   const sameGroup=actor.movement&&start===span.start&&end===span.end
   if(!sameGroup&&existing)adjust([])
   else if(sameGroup&&!existing)adjust(actor.movement!.tracks)
   mark({start,end});seek(undefined);bake(false)
 }
 function focus(at:number){
  if(!sample?.steps.length)return
  const i=sample.steps.reduce((best,n,j)=>Math.abs(n-at)<Math.abs(sample.steps[best]-at)?j:best,0)
  seek({index:i})
 }
 function commit(){
  if(!canCommit||!sample)return
  if(read().doc!==doc){toast('Проект изменился. Откройте дорожки повторно.');return}
  insertFrames(sample.frames,end-start+1,start,{modal:null,i:start,anchor:count>1?start+count-1:null,layer:actor.id,scope:'frame',bgScope:'frame',sheet:null})
  toast(flatten?'Рисунки сохранены без дорожек':tracks.length?'Движение применено · '+count+' кадр.':'Исходные позы восстановлены')
 }
 return <>
  <div className="track-work" ref={cursor}>
   <div className="track-scene">
    <div className="track-preview">
     <div className="track-compare">
      <div className="mt-sides">
       <button type="button" aria-pressed={before} onClick={()=>compare(true)}>До</button>
       <button type="button" aria-pressed={!before} onClick={()=>compare(false)}>После</button>
      </div>
      <label><input type="checkbox" checked={bones} onChange={e=>showBones(e.target.checked)}/>Скелет</label>
     </div>
     {sample&&count>0?<LoopPreview onFrame={playhead} frames={sample.frames} display={before?sample.base:undefined} media={doc.media} fps={doc.fps} format={doc.format}
       label="Движения героя" keepFrame jump={jump} overlay={bones?skeleton:undefined} firstNumber={start+1}/>:<div className="track-off">Проверьте диапазон</div>}
    </div>
    <div className="track-source">
     <div className="track-scope">
      <b>{existing?'Правка дорожек':single?'Новый фрагмент':'Поверх готовых поз'}</b>
      {frames.length>1&&<button type="button" className="ghost" onClick={()=>selectRange(0,frames.length-1)}>Вся сцена</button>}
     </div>
     <div className="track-times">
      <span>С кадра<NumberField label="С кадра" value={start+1} min={1} max={end+1} precision={0} onChange={n=>selectRange(n-1,end)}/></span>
      <span>По кадр<NumberField label="По кадр" value={end+1} min={start+1} max={frames.length} precision={0} onChange={n=>selectRange(start,n-1)}/></span>
      {single?<span>Длительность<NumberField label="Длительность движения, с" value={round(duration,100)} min={Math.max(.25,3/doc.fps)} max={12} step={.25} suffix="с" precision={2} onChange={retime}/></span>:
       <span>Длительность<b>{round(seconds,100)} с</b></span>}
     </div>
     <small>{single?'Выбранный рисунок станет основой для '+count+' кадров.':existing?'Можно менять время, отключать движения или удалять их по одному.':'Количество кадров и время показа сохранятся. Остальные слои не изменятся.'}</small>
     {existing&&<label className="track-flatten"><input type="checkbox" checked={flatten} onChange={e=>bake(e.target.checked)}/>Свести в кадры и убрать дорожки</label>}
     {sample?.notes.map(note=><p key={note} className="mt-warning">{note}</p>)}
    </div>
   </div>
   <div className="track-controls">
    {flatten?<p className="mt-warning">Сохранится текущий рисунок каждого кадра. Чтобы вернуться к редактированию дорожек сразу после сведения, нажмите Ctrl + Z.</p>:<>
     <MotionTracks value={tracks} seconds={seconds} jump={focus} near={view>0&&view<4?'left':'right'} update={adjust}/>
     <Combos value={tracks} choose={t=>{adjust(t);seek(undefined)}}/>
    </>}
   </div>
  </div>
  {error&&<div className="track-error" role="alert">{error}</div>}
  <footer>
   <span>{sample&&count>0?count+' кадр. · '+round(seconds,100)+' с':''}</span>
   <button type="button" className="ghost" onClick={close}>Отмена</button>
   <button type="button" className="primary" onClick={commit} disabled={!canCommit}>
    <Check size={16}/>{flatten?'Свести в кадры':existing&&!tracks.length?'Восстановить позы':existing?'Обновить':single?'Создать фрагмент':'Применить'}
   </button>
  </footer>
 </>
}

export function MotionDialog(){
 const [state]=useState(()=>read())
 const actors=currentFrame(state).layers.filter((a):a is Actor=>a.kind==='actor'&&!!a.rig&&!a.hidden&&!a.locked)
 const [target,pick]=useState(state.layer)
 const actor=actors.find(a=>a.id===target)??actors[0]
 return <Dialog title="Дорожки движений" close={close} className="movement-dialog">
  {actor?<>
   <div className="track-cast">
    <label>Герой<select value={actor.id} onChange={e=>pick(e.target.value)}>
     {actors.map((a,i)=><option key={a.id} value={a.id}>{a.name}{actors.filter(b=>b.name===a.name).length>1?' · слой '+(i+1):''}</option>)}
    </select></label>
    <small>{motions.length} движений · {Object.keys(channelNames).length} частей тела</small>
   </div>
   <EditActor key={actor.id} actor={actor} project={state}/>
  </>:<div className="modal-body stack">
    <p>В этом кадре нужен герой с доступным скелетом. Добавьте персонажа или откройте видимость и снимите блокировку его слоя.</p>
    {characters.map(c=><button type="button" className="ghost" key={c.id} onClick={()=>{close();addActor(c.id);modal('motions')}}><Plus size={16}/>Добавить · {c.name}</button>)}
   </div>}
 </Dialog>
}
