import {useEffect,useRef,useState} from 'react'
import {CheckCircle2,Download,FileArchive,Film,Image,Share2,Video,X} from 'lucide-react'
import type {LucideIcon} from 'lucide-react'
import {dimensions,renderFile} from '../core/export'
import {audible,planAudio} from '../core/sceneAudio'
import type {ExportKind,Result} from '../core/export'
import {download} from '../core/persistence'
import {formats,positionAt,tickCount,timecode,totalTicks} from '../core/model'
import {currentFrame,elapsed,goScene,modal,play,read,stop,ui,useEditor} from '../core/store'
import {Dialog,Icon,Range,Row,Segment,Select,Toggle} from './Atoms'
import {Preview} from './Preview'
import {Timer,Transport} from './Timeline'

const kinds:[ExportKind,string,LucideIcon][]=[
 ['mp4','MP4',Video],['webm','WebM',Film],['gif','GIF',Film],['png','PNG',Image],['zip','PNG · ZIP',FileArchive],['slon','Проект',FileArchive]
]
export function ExportDialog(){
 const a=useEditor(),doc=a.doc
 const [kind,pick]=useState<ExportKind>('mp4'),[size,setSize]=useState(720)
 const [quality,setQuality]=useState<'share'|'high'>('share')
 const [single,setSingle]=useState(false),[audio,setAudio]=useState(!!doc.sounds.length)
 const [result,setResult]=useState<Result>(),[error,setError]=useState(''),[progress,report]=useState(-1)
 const abort=useRef<AbortController|null>(null)
 const busy=progress>=0,video=kind==='mp4'||kind==='webm',project=kind==='slon',one=kind==='png'
 const hasSound=video&&doc.sounds.length>0&&planAudio(doc,single?a.s:null).slices.some(audible)
 const len=single&&!project?tickCount(doc.scenes[a.s]):totalTicks(doc)
 const short=kind==='gif'||kind==='zip'
 const sizes=kind==='gif'?[270,360,540,720]:[360,540,720,1080,...(one?[2160]:[])]
 const effective=sizes.includes(size)?size:short?540:1080
 const dims=dimensions(doc,effective)
 function reset(){setResult(undefined);setError('')}
 async function begin(){
  abort.current=new AbortController()
  report(0);setError('')
  try{
   const res=await renderFile(doc,{kind,frame:currentFrame(a),size:effective,audio,quality,scene:single&&!project&&!one?a.s:null},abort.current.signal,p=>report(Math.min(99,Math.round(p*100))))
   if(abort.current.signal.aborted)return
   setResult(res);download(res.file,res.name)
  }catch(e){if(!abort.current.signal.aborted)setError(e instanceof Error?e.message:'Экспорт прервался')}
  finally{report(-1)}
 }
 async function share(res:Result){
  try{await navigator.share({files:[new File([res.file],res.name,{type:res.file.type})]})}
  catch(e){if((e as Error).name!=='AbortError')setError('Отправка недоступна на этом устройстве. Скачайте файл.')}
 }
 return <Dialog title="Экспорт" className="export-dialog" close={()=>modal(null)} busy={busy}>
 <div className="modal-body stack">
  <div className="export-summary">
   <Preview frame={currentFrame(a)} format={doc.format} media={doc.media}/>
   <div><h3>{doc.title}</h3>
   <p>{one?'Кадр '+(a.i+1):timecode(len/doc.fps)} · {doc.format} {!one&&' · '+doc.fps+' к/с'}</p>
   <small>{project?'Файл проекта .slon':dims.join(' × ')+' px'}</small></div>
  </div>
  {result?<div className="complete">
   <CheckCircle2 size={32}/><h3>Файл готов</h3>
   <p>{result.name} · {(result.file.size/1048576).toFixed(2)} МБ</p>
  </div>:busy?<div className="rendering" role="status">
    <strong>Экспорт · {progress}%</strong>
    <div><span style={{width:progress+'%'}}/></div>
    <p>Оставьте вкладку открытой до конца экспорта.</p>
  </div>:<>
   <div className="export-kinds">{kinds.map(([id,text,I])=>
    <button className={id===kind?'picked':''} key={id} onClick={()=>{pick(id);setSize(id==='gif'?360:id==='png'?1080:720);reset()}} aria-pressed={kind===id}><I size={17}/>{text}</button>)}</div>
   {doc.scenes.length>1&&!one&&!project&&<Segment label="Состав ролика" value={single?'scene':'all'} options={[['all','Весь мультфильм'],['scene','Эта сцена']]} onChange={v=>setSingle(v==='scene')}/>}
   {video&&<Segment label="Качество" value={quality} onChange={v=>{setQuality(v);setSize(v==='share'?720:1080)}} options={[['share','Для телефона'],['high','Высокое качество']]}/>}
   {!project&&<Row label="Разрешение"><Select value={String(effective)} label="Разрешение" options={sizes.map(n=>[String(n),dimensions(doc,n).join(' × ')+' px'])} onChange={v=>setSize(Number(v))}/></Row>}
   {hasSound&&<Row label="Звук"><Toggle checked={audio} onChange={setAudio} label="Включить звуковые дорожки"/></Row>}
   <p className="hint muted">{project?'Все сцены, слои и загруженные файлы для дальнейшего редактирования.':one?'Выбранный кадр в PNG. Прозрачный фон сохранится.':kind==='zip'?'Все рисунки по порядку и таблица длительностей. На большой сцене потребуется больше памяти.':kind==='gif'?'Зацикленная анимация без звука. Для длинных сцен лучше выбрать небольшой размер.':hasSound&&audio?(single?'В ролик войдут звук этой сцены и соответствующий отрывок общих дорожек.':'В ролик войдут включённые звуковые дорожки.'):'Видео без звука. Обработка выполняется в этом браузере.'}</p>
  </>}
  {error&&<p className="error">{error}</p>}
 </div>
 <footer>
  {result?<><button className="ghost" onClick={reset}>Другой формат</button>
    {typeof navigator.share==='function'&&<Icon icon={Share2} label="Поделиться" onClick={()=>void share(result)}/>}
    <button className="primary" onClick={()=>download(result.file,result.name)}><Download size={16}/>Скачать ещё раз</button></>:
   busy?<button className="ghost" onClick={()=>abort.current?.abort()}>Остановить</button>:
    <><button className="ghost" onClick={()=>modal(null)}>Отмена</button>
    <button className="primary" onClick={begin}><Download size={16}/>Скачать {kind==='slon'?'проект':kind.toUpperCase()}</button></>}
 </footer></Dialog>
}
export function Present(){
 const a=useEditor(),len=totalTicks(a.doc)
 const [w,h]=formats[a.doc.format]
 const original=useRef({i:a.i,s:a.s,layer:a.layer,anchor:a.anchor})
 useEffect(()=>{
  goScene(0);play()
  const b=original.current
  return ()=>ui({...b,playing:false})
 },[])
 return <div className="present" role="dialog" aria-label="Просмотр мультфильма">
 <div className="present-bar"><strong>{a.doc.title}</strong><Icon label="Выйти из просмотра" icon={X} onClick={()=>modal(null)}/></div>
 <div className="presentation-canvas" style={{aspectRatio:w+'/'+h,width:'min(96vw, calc((100dvh - 185px) * '+w/h+'))'}}>
  <Preview frame={currentFrame(a)} format={a.doc.format} media={a.doc.media} pixels={Math.min(w,Math.round(innerWidth*Math.min(devicePixelRatio,2)))}/>
 </div>
 <div className="present-bottom"><Range label="Позиция просмотра" min={0} max={Math.max(1,len-1)} value={elapsed(a)} onChange={tick=>{
   stop();const p=positionAt(read().doc,tick);ui({i:p.i,s:p.s,playTick:tick})
 }}/>
 <div><Transport expanded/><Timer/></div></div>
 </div>
}
