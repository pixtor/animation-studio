import {useRef,useState} from 'react'
import {Check,ChevronDown,CloudCheck,CloudOff,Copy,Download,FileDown,FilePlus2,FolderOpen,Frame,HelpCircle,Keyboard,LoaderCircle,MonitorPlay,PanelsTopLeft,Pencil,Plus,Redo2,Save,Settings2,Sparkles,Trash2,Undo2} from 'lucide-react'
import {formats,reformat} from '../core/model'
import type {Format} from '../core/model'
import {addScene,change,copyScene,currentScene,fit,goScene,modal,removeScene,stop,toast,undo,useEditor} from '../core/store'
import {downloadProject,importProject,saveNow} from '../core/persistence'
import {Icon,Item,Pop} from './Atoms'
import {localFile} from '../art/resources'

export function Top(){
 const {doc,save,past,future}=useEditor()
 const [rename,setRename]=useState(false)
 const file=useRef<HTMLInputElement>(null)
 const name=useRef<HTMLInputElement>(null)
 const cancel=useRef(false)
 function startRename(){
  stop();cancel.current=false;setRename(true)
  requestAnimationFrame(()=>name.current?.select())
 }
 const hint={busy:'Сохранение на устройстве',saved:'Сохранено на устройстве',error:'Сбой автосохранения. Скачайте проект'}[save]
 const SaveIcon=save==='busy'?LoaderCircle:save==='error'?CloudOff:CloudCheck
 return <header className="top">
  <button className="brand" onClick={()=>modal('library')} title="Мои проекты и примеры" aria-label="Слонята · Мои проекты и примеры">
   <img alt="" src={localFile('studio.svg')}/><span>Слонята</span>
  </button>
  <i className="divider"/>
  <div className="file-title">
   {rename?<input className="rename" aria-label="Название мультфильма" ref={name} defaultValue={doc.title} autoFocus maxLength={70} onKeyDown={e=>{
    if(e.key==='Escape'){cancel.current=true;e.currentTarget.blur()}
    if(e.key==='Enter')e.currentTarget.blur()
   }} onBlur={e=>{
    const v=e.target.value.trim();if(v&&!cancel.current)change(d=>{d.title=v});setRename(false)
   }}/>:<Pop className="file-trigger" width={252} button={(toggle,open)=>
   <button className="project-title" aria-label={'Меню проекта · '+doc.title} aria-expanded={open} onClick={toggle}>
    <span>{doc.title}</span><ChevronDown size={16}/>
   </button>}>
    {close=>{
     function run(fn:()=>unknown){return ()=>{close();fn()}}
     return <>
      <Item icon={FilePlus2} onClick={run(()=>modal('new'))}>Новый проект</Item>
      <Item icon={PanelsTopLeft} onClick={run(()=>modal('library'))}>Мои проекты и примеры</Item>
      <Item icon={FolderOpen} shortcut="Ctrl O" onClick={run(()=>file.current?.click())}>Открыть файл</Item>
      <hr/>
      <Item icon={Pencil} onClick={run(startRename)}>Переименовать</Item>
      <Item icon={Save} shortcut="Ctrl S" onClick={run(()=>saveNow(true))}>Сохранить</Item>
      <Item icon={FileDown} onClick={run(()=>downloadProject(doc))}>Скачать проект</Item>
      <hr/>
      <Item icon={Settings2} onClick={run(()=>modal('scenes'))}>Сцены и формат</Item>
      <Item icon={HelpCircle} onClick={run(()=>modal('tour'))}>Показать подсказки</Item>
      <Item icon={Keyboard} shortcut="?" onClick={run(()=>modal('keys'))}>Помощь и клавиши</Item>
      <div className="menu-note"><SaveIcon size={15}/>{hint}</div>
     </>
    }}
   </Pop>}
   <input ref={file} hidden data-project-file type="file" accept=".slon,.slon.json,.json,application/json" onChange={async e=>{
     const f=e.target.files?.[0];e.target.value=''
     if(f)await importProject(f).catch(e=>toast(e.message))
   }}/>
   <button onClick={()=>saveNow(true)} aria-label={hint} className={'saved '+save} title={hint}><SaveIcon size={17}/></button>
  </div>
  <i className="divider history-divider"/>
  <div className="history">
   <Icon label="Отменить (Ctrl Z)" icon={Undo2} disabled={!past.length} onClick={()=>undo()}/>
   <Icon label="Повторить (Ctrl Shift Z)" icon={Redo2} disabled={!future.length} onClick={()=>undo(true)}/>
  </div>
  <div className="top-actions">
   <button className="examples-btn ghost" onClick={()=>modal('examples')} title="Примеры проектов" aria-label="Примеры проектов"><PanelsTopLeft size={17}/><span>Примеры</span></button>
   <button className="projects-btn ghost" onClick={()=>modal('library')} title="Проекты и примеры" aria-label="Проекты"><FolderOpen size={17}/><span>Проекты</span></button>
   <button className="director-btn ghost" onClick={()=>modal('director')} title="Создать сцену по сценарию" aria-label="ИИ · Сценарий"><Sparkles size={16}/><span>Сценарий</span><b>ИИ</b></button>
   <Icon icon={HelpCircle} className="help" label="Помощь и сочетания клавиш (?)" onClick={()=>modal('keys')}/>
   <i className="divider"/>
   <button className="ghost preview-btn" title="Предпросмотр всего мультфильма" aria-label="Предпросмотр" onClick={()=>modal('present')}><MonitorPlay size={19}/><span>Просмотр</span></button>
   <button className="primary export-btn" title="Выгрузить мультфильм" aria-label="Экспорт" onClick={()=>modal('export')}><Download size={17}/><span>Экспорт</span></button>
  </div>
 </header>
}
export function FormatButton(){
 const format=useEditor(s=>s.doc.format)
 return <Pop width={210} align="center" button={(toggle,open)=>
  <button className="tool-text" title="Формат проекта" aria-label="Формат проекта" aria-expanded={open} onClick={toggle}>
   <span className="ratio" style={{aspectRatio:format.replace(':',' / '),height:formats[format][0]<=formats[format][1]?16:undefined,width:formats[format][0]>formats[format][1]?17:undefined}}/>{format}<ChevronDown size={13}/>
  </button>}>
 {close=><><h4>Формат всего проекта</h4>{(Object.keys(formats) as Format[]).map(k=><Item key={k} icon={format===k?Check:Frame} onClick={()=>{change(d=>reformat(d,k));fit();close()}} shortcut={formats[k].join(' × ')}>{k}</Item>)}</>}
 </Pop>
}
export function SceneButton(){
 const a=useEditor()
 const scene=currentScene(a)
 return <><Pop width={254} button={(toggle,open)=>
  <button className="tool-text scene-name" aria-expanded={open} onClick={toggle} title={scene.name} aria-label="Выбрать сцену"><span>{scene.name}</span><b>№{a.s+1}</b><ChevronDown size={14}/></button>}>
  {close=><>
    <h4>Сцены</h4>
    <div className="scroll-menu">{a.doc.scenes.map((scene,i)=><Item icon={i===a.s?Check:Frame} key={scene.id} onClick={()=>{goScene(i);close()}} shortcut={scene.frames.length+' к.'}>{scene.name}</Item>)}</div>
    <hr/>
    <Item icon={Plus} onClick={()=>{addScene();close()}}>Добавить сцену</Item>
    <Item icon={Copy} onClick={()=>{copyScene();close()}}>Дублировать сцену</Item>
    <Item icon={Settings2} onClick={()=>{close();modal('scenes')}}>Управление сценами</Item>
  </>}
 </Pop>
 {a.doc.scenes.length>1&&<Pop key={scene.id} width={254} align="center" className="delete-scene" button={(toggle,open)=>
  <Icon icon={Trash2} label="Удалить текущую сцену" size={16} aria-expanded={open} onClick={()=>{stop();toggle()}}/>}>
  {close=><div className="scene-confirm">
    <strong>Удалить сцену «{scene.name}»?</strong>
    <p>Кадров — {scene.frames.length}. {a.doc.sounds.some(sound=>sound.sceneId===scene.id)&&'Звук этой сцены тоже удалится. '}Действие можно отменить.</p>
    <div><button className="ghost" onClick={close}>Отмена</button>
     <button className="danger" onClick={()=>{close();removeScene();toast('Сцена удалена')}}>Удалить сцену</button>
    </div>
  </div>}
 </Pop>}
 </>
}
