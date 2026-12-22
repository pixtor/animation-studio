import {gzipSync} from 'fflate'
import type {Project} from './model'
import {uid} from './model'
import {load,read,toast,totalFrames,ui,useEditor} from './store'
import {recoverSavedPoints,validate} from './validation'
import {ensureFrame} from '../art/resources'
import {drawFrame} from '../art/paint'
import {formats} from './model'

export interface Saved {id:string;title:string;modified:number;thumb:string;count:number;format:string}
let db:Promise<IDBDatabase>|undefined
function database(){
 if(!db)db=new Promise((ok,fail)=>{
   const req=indexedDB.open('slonyata-animation',1)
   req.onupgradeneeded=()=>{
    req.result.createObjectStore('docs',{keyPath:'id'})
    req.result.createObjectStore('summaries',{keyPath:'id'})
    req.result.createObjectStore('settings')
   }
   req.onerror=()=>fail(req.error)
   req.onblocked=()=>fail(Error('База занята другой вкладкой'))
   req.onsuccess=()=>ok(req.result)
 })
 return db
}
async function query<T>(table:string,key?:string):Promise<T>{
 const db=await database()
 return new Promise((ok,fail)=>{
  const store=db.transaction(table,'readonly').objectStore(table)
  const r=key?store.get(key):store.getAll()
  r.onsuccess=()=>ok(r.result as T);r.onerror=()=>fail(r.error)
 })
}
export async function savedProjects(){
 const s=await query<Saved[]>('summaries')
 return s.sort((a,b)=>b.modified-a.modified)
}
export async function forgetProject(id:string){
 if(read().doc.id===id)return
 const db=await database()
 return new Promise<void>((ok,fail)=>{
  const tx=db.transaction(['docs','summaries'],'readwrite')
  tx.objectStore('docs').delete(id);tx.objectStore('summaries').delete(id)
  tx.oncomplete=()=>ok();tx.onerror=()=>fail(tx.error)
 })
}
async function poster(doc:Project){
 const scene=doc.scenes[0]
 const frame=scene.frames[Math.min(2,scene.frames.length-1)]
 await ensureFrame(doc,frame)
 const cv=document.createElement('canvas'),size=formats[doc.format]
 cv.width=274;cv.height=Math.round(cv.width*size[1]/size[0])
 drawFrame(cv,frame,size)
 return cv.toDataURL('image/webp',.8)
}
async function persist(doc:Project){
 const db=await database()
 const summary:Saved={id:doc.id,title:doc.title,modified:Date.now(),thumb:await poster(doc).catch(()=>''),count:totalFrames(doc),format:doc.format}
 return new Promise<void>((ok,fail)=>{
  const t=db.transaction(['docs','summaries','settings'],'readwrite')
  t.objectStore('docs').put(doc)
  t.objectStore('summaries').put(summary)
  t.objectStore('settings').put(doc.id,'last')
  t.oncomplete=()=>ok()
  t.onabort=t.onerror=()=>fail(t.error)
 })
}
let saving=Promise.resolve()
let timer:ReturnType<typeof setTimeout>
let lastSaved:Project|undefined
export async function saveNow(verbose=false){
 clearTimeout(timer)
 const doc=read().doc
 if(lastSaved===doc&&read().save==='saved'){if(verbose)toast('Проект сохранён на устройстве');return true}
 ui({save:'busy'})
 const work=saving.then(()=>persist(doc))
 saving=work.catch(()=>{})
 try{
  await work;lastSaved=doc
  if(read().doc===doc)ui({save:'saved'})
  if(verbose)toast('Проект сохранён на устройстве')
  return true
 }catch{
  if(read().doc===doc)ui({save:'error'})
  if(verbose)toast('Не удалось сохранить в браузере. Скачайте проект через меню.')
  return false
 }
}
export async function restore(){
 try{
  const id=await query<string|undefined>('settings','last')
  if(id){
   const doc=await query<Project>('docs',id)
   if(doc?.version===1&&doc.scenes?.[0]?.frames?.[0]){
    const repaired=recoverSavedPoints(doc)
    load(doc);lastSaved=repaired?undefined:doc;ui({save:'saved'});return
   }
  }
  await saveNow()
 }catch{ui({save:'error'})}
}
export function autosave(){
 const flush=()=>{if(document.visibilityState==='hidden'&&read().save==='busy')void saveNow()}
 const guard=(e:BeforeUnloadEvent)=>{if(read().save!=='saved'){e.preventDefault();e.returnValue=true}}
 document.addEventListener('visibilitychange',flush)
 window.addEventListener('beforeunload',guard)
 const unsub=useEditor.subscribe((s,prev)=>{
  if(s.doc===prev.doc)return
  clearTimeout(timer);timer=setTimeout(()=>void saveNow(),450)
 })
 return ()=>{unsub();clearTimeout(timer);document.removeEventListener('visibilitychange',flush);window.removeEventListener('beforeunload',guard)}
}
export async function switchProject(doc:Project){
 if(read().doc===doc)return
 if(read().save!=='saved'&&!await saveNow()){
  // Preserve a downloadable copy when IndexedDB is disabled.
  downloadProject(read().doc)
  toast('Браузер не сохранил проект. Скачана отдельная копия.')
 }
 load(doc)
}
export async function openSaved(id:string){
 if(id===read().doc.id){ui({modal:null});return}
 const doc=await query<Project>('docs',id)
 if(!doc)throw Error('Проект не найден')
 recoverSavedPoints(doc)
 await switchProject(doc)
}
export function safeName(title:string){
 return title.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'').trim().slice(0,100)||'Мультфильм'
}
export function download(blob:Blob,name:string){
 const url=URL.createObjectURL(blob),a=document.createElement('a')
 a.href=url;a.download=name;a.rel='noopener'
 document.body.appendChild(a);a.click();a.remove()
 window.setTimeout(()=>URL.revokeObjectURL(url),120000)
}
export function projectFile(doc:Project){
 const content=new TextEncoder().encode(JSON.stringify(doc))
 return new Blob([new Uint8Array(gzipSync(content,{level:5}))],{type:'application/octet-stream'})
}
export function downloadProject(doc:Project){download(projectFile(doc),safeName(doc.title)+'.slon')}
export async function readProject(file:Blob):Promise<Project>{
 if(file.size>128*1024*1024)throw Error('Файл больше 128 МБ')
 const magic=new Uint8Array(await file.slice(0,2).arrayBuffer())
 let text=''
 try{
  if(magic[0]===31&&magic[1]===139){
   const stream=file.stream().pipeThrough(new DecompressionStream('gzip')).getReader()
   const decoder=new TextDecoder()
   let total=0
   for(;;){
    const chunk=await stream.read();if(chunk.done)break
    total+=chunk.value.byteLength
    if(total>220*1024*1024){await stream.cancel();throw Error('Файл слишком большой')}
    text+=decoder.decode(chunk.value,{stream:true})
   }
   text+=decoder.decode()
  }else text=await file.text()
 }catch{throw Error('Не удалось распаковать проект')}
 let value:unknown
 try{value=JSON.parse(text)}catch{throw Error('Выберите файл проекта .slon или .json')}
 return validate(value)
}
export async function importProject(file:File){
 const doc=await readProject(file)
 doc.id=uid()
 await switchProject(doc)
 toast('Открыта копия проекта')
}
