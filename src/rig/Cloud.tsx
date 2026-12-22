import {useEffect,useRef,useState} from 'react'
import {Archive,ArchiveRestore,CloudUpload,Copy,Database,History,LoaderCircle,RefreshCw} from 'lucide-react'
import {uid} from '../core/model'
import {read,toast,useEditor} from '../core/store'
import {switchProject} from '../core/persistence'
import {validate} from '../core/validation'
import {api,describe} from './api'
import type {ServiceState} from './api'
import './cloud.css'

type Link={id:string;revision:number}
type Version={revision:number;changedAt:string;frameCount:number;title:string;format:string}
type Saved=Version&{id:string;sceneCount:number;archived:boolean}
type Pull={doc:unknown;revision:number;latest:number;archived:boolean}
const links=new Map<string,Link|null>()
function link(id:string) {
 if(!links.has(id)){
  let binding=null
  try{
   const v=JSON.parse(localStorage.getItem('studio.db.'+id)??'null')
   if(v&&typeof v.id==='string'&&/^[a-z0-9_-]+$/i.test(v.id)&&Number.isSafeInteger(v.revision)&&v.revision>0)binding=v
  }catch{ /* A new project can still be saved without persistent browser storage. */ }
  links.set(id,binding)
 }
 return links.get(id)??null
}
function remember(id:string,value:Link){
 links.set(id,value)
 try{localStorage.setItem('studio.db.'+id,JSON.stringify(value))}catch{ /* Session only. */ }
}
const time=(d:string)=>new Date(d).toLocaleString('ru-RU',{year:'2-digit',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
const path=(id:string)=>'projects/'+encodeURIComponent(id)

export function Cloud(){
 const {id,title}=useEditor(s=>s.doc)
 const [service,setService]=useState<ServiceState>()
 const [items,setItems]=useState<Saved[]>([])
 const [archived,setArchived]=useState(false)
 const [busy,setBusy]=useState(true)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [history,setHistory]=useState<{id:string;list:Version[]}>()
 const active=useRef<AbortController|null>(null)
 const current=link(id)
 const remote=items.find(a=>a.id===current?.id)
 const conflict=remote&&remote.revision!==current?.revision
 const disabled=busy||!service
 async function run(task:(signal:AbortSignal)=>Promise<void>){
  active.current?.abort()
  const controller=active.current=new AbortController()
  setBusy(true);setError('');setNotice('')
  try{await task(controller.signal)}
  catch(e){if(!controller.signal.aborted)setError(describe(e))}
  finally{if(!controller.signal.aborted)setBusy(false)}
 }
 async function refresh(signal:AbortSignal){
  const [server,rows]=await Promise.all([api<ServiceState>('status','GET',undefined,signal),api<{projects:Saved[]}>('projects?archived='+(archived?'1':'0'),'GET',undefined,signal)])
  if(signal.aborted)return
  setService(server);setItems(rows.projects);setHistory(undefined)
 }
 useEffect(()=>{
  setItems([]);setHistory(undefined)
  void run(refresh)
  return ()=>active.current?.abort()
 },[id,archived])
 function save(copy=false){
  void run(async signal=>{
   const doc=read().doc
   const dest=copy?null:link(doc.id)
   const remoteId=dest?.id??uid()
   const row=await api<Saved>(path(remoteId),'PUT',{expected:dest?.revision??0,doc:{...doc,id:remoteId}},signal)
   remember(id,{id:row.id,revision:row.revision})
   setNotice('Сохранена версия '+row.revision+' · '+row.title)
   await refresh(signal)
  })
 }
 function open(item:Saved,version?:number){
  void run(async signal=>{
   const data=await api<Pull>(path(item.id)+(version?'/versions/'+version:''),'GET',undefined,signal)
   const doc=validate(data.doc)
   if(signal.aborted)return
   // Keep the user's local working copy intact even when opening a previous revision.
   doc.id=uid()
   const older=data.archived||data.latest!==data.revision
   if(older)doc.title=doc.title.slice(0,272)+' · версия '+data.revision
   else remember(doc.id,{id:item.id,revision:data.revision})
   await switchProject(doc)
   toast(older?'Открыта отдельная копия версии '+data.revision:'Открыта версия '+data.revision+' с сервера')
  })
 }
 function versions(item:Saved){
  if(history?.id===item.id){setHistory(undefined);return}
  void run(async signal=>{
   const result=await api<{versions:Version[]}>(path(item.id)+'/versions','GET',undefined,signal)
   if(!signal.aborted)setHistory({id:item.id,list:result.versions})
  })
 }
 function archive(row:Saved){
  void run(async signal=>{
   await api<Saved>(path(row.id),'PATCH',{archived:!row.archived,expected:row.revision},signal)
   await refresh(signal)
   setNotice(row.archived?'Проект восстановлен':'Проект перенесён в архив')
  })
 }
 return <div className="studio-server" aria-busy={busy}>
  <div className="server-row">
   <h3><Database size={16}/> {service?.database||'База проектов'}</h3>
   <button className="ghost" disabled={busy} onClick={()=>setArchived(v=>!v)}><Archive size={15}/>{archived?'Все проекты':'Архив'}</button>
   <button className="ghost" disabled={busy} onClick={()=>void run(refresh)} title="Обновить список" aria-label="Обновить список">{busy?<LoaderCircle className="spin" size={16}/>:<RefreshCw size={16}/>}</button>
  </div>
  {!archived&&<div className="server-row server-save">
   <div><strong>{title}</strong><small>{conflict?'На сервере версия '+remote.revision:current?'Последнее сохранение · версия '+current.revision:'На устройстве'}</small></div>
   <button className="primary" onClick={()=>save()} disabled={disabled||!!conflict}><CloudUpload size={15}/>{current?'Создать версию':'Сохранить на сервер'}</button>
   {current&&<button className="wide-btn" onClick={()=>save(true)} disabled={disabled} title="Сохранить в новый серверный проект" aria-label="Сохранить в новый серверный проект"><Copy size={15}/>Копия</button>}
  </div>}
  {conflict&&!archived&&<p role="status" className="server-warn">Другая вкладка обновила проект. Откройте свежую версию или сохраните свою копию.</p>}
  {error&&<p className="server-warn" role="alert">{error}</p>}
  {notice&&<p className="server-ok" role="status">{notice}</p>}
  {items.map(item=><div key={item.id} className="server-entry">
   <div className="server-row">
    <button className="server-open" disabled={busy} onClick={()=>open(item)}>
     <strong>{item.title}</strong><small>{time(item.changedAt)} · {item.format} · Кадров {item.frameCount} · Версия {item.revision}</small>
    </button>
    <button className={'ghost'+(history?.id===item.id?' picked':'')} aria-expanded={history?.id===item.id} title="История версий" aria-label={'Версии проекта '+item.title} disabled={busy} onClick={()=>versions(item)}><History size={17}/></button>
    <button className="ghost" title={archived?'Восстановить':'В архив'} aria-label={(archived?'Восстановить ':'В архив ')+item.title} onClick={()=>archive(item)} disabled={busy}>{archived?<ArchiveRestore size={17}/>:<Archive size={17}/>}</button>
   </div>
   {history?.id===item.id&&<div className="server-log">
    {history.list.map(v=><button key={v.revision} className="server-row" disabled={busy} onClick={()=>open(item,v.revision)}>
     <b>Версия {v.revision}</b><small>{time(v.changedAt)} · {v.frameCount} кадр.</small>
     <span>{v.revision===item.revision&&!archived?'Открыть':'Открыть копию'}</span>
    </button>)}
   </div>}
  </div>)}
  {!busy&&!error&&!items.length&&<p className="muted hint">{archived?'Архив пуст.':'Сохраните первый проект, чтобы вернуться к любой версии.'}</p>}
  {!archived&&service&&<p className="hint muted">Автосохранение работает на этом устройстве. Сервер хранит версии по кнопке. Старую версию можно открыть отдельной копией.</p>}
 </div>
}
