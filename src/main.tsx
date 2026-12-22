import {useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {initArt,localFile} from './art/resources'
import {autosave,restore,saveNow} from './core/persistence'
import {disposeAudio} from './core/audio'
import {copyLayer,copyFrames,currentScene,duplicateFrames,duplicateLayer,editLayer,fit,go,goScene,modal,openPane,paste,play,read,removeFrames,removeLayer,selectAll,selection,stop,toggleJoints,ui,undo,useEditor} from './core/store'
import {Top} from './ui/Top'
import {Library,QuickPoses,Rail} from './ui/Library'
import {Stage} from './ui/Stage'
import {Inspector} from './ui/Inspector'
import {Timeline,stepFrame,usePlayback} from './ui/Timeline'
import {Dialogs} from './ui/Dialogs'
import {smallScreen,useMedia} from './ui/Atoms'
import {firstVisit} from './ui/Tour'
import './styles.css'

function onKey(e:KeyboardEvent){
 const s=read(),cmd=e.ctrlKey||e.metaKey,k=e.code,el=e.target as HTMLElement|null
 if(e.defaultPrevented)return
 if(s.modal&&s.modal!=='present')return
 if(k==='Escape'){
  if(s.modal){modal(null);return}
  if(el?.matches('input,textarea,select')){el.blur();return}
  stop()
  if(s.sheet)ui({sheet:null})
  else if(s.tool==='joints')ui({tool:'select'})
  else if(s.anchor!==null)ui({anchor:null})
  else ui({layer:null,tool:'select',scope:'frame'})
  return
 }
 if(el?.matches('input:not([type=range]),textarea,select,[contenteditable=true]'))return
 if(el?.matches('input[type=range]')&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End'].includes(k))return
 if(s.modal==='present'&&!['Space','ArrowLeft','ArrowRight','Period','Comma','Home','End'].includes(k))return
 if(cmd){
  if(k==='KeyZ')undo(e.shiftKey)
  else if(k==='KeyY')undo(true)
  else if(k==='KeyS')void saveNow(true)
  else if(k==='KeyO')document.querySelector<HTMLInputElement>('[data-project-file]')?.click()
  else if(k==='KeyA')selectAll()
  else if(k==='KeyD'){if(e.shiftKey)duplicateLayer();else duplicateFrames()}
  else if(k==='KeyC'){if(e.shiftKey||!selection(s))copyFrames();else copyLayer()}
  else if(k==='KeyV')paste()
  else if(k==='KeyE')modal('export')
  else return
 }else if(k==='Space'){if(!e.repeat)play()}
 else if(k==='Delete'||k==='Backspace'){if(e.shiftKey||!selection(s))removeFrames();else removeLayer()}
 else if(k==='Comma'||k==='Period')stepFrame(k==='Comma'?-1:1,e.shiftKey)
 else if(k==='Home')goScene(0)
 else if(k==='End'){goScene(s.doc.scenes.length-1);go(currentScene(read()).frames.length-1)}
 else if(k.startsWith('Arrow')){
  const sign=k==='ArrowLeft'||k==='ArrowUp'?-1:1
  if(!selection(s)||s.modal==='present'||e.altKey)stepFrame(sign,e.shiftKey)
  else editLayer(l=>{if(k==='ArrowUp'||k==='ArrowDown')l.y+=sign*(e.shiftKey?10:1);else l.x+=sign*(e.shiftKey?10:1)},'nudge')
 }else if(k==='KeyV')ui({tool:'select'})
 else if(k==='KeyH')ui({tool:'pan'})
 else if(k==='KeyK')toggleJoints()
 else if(k==='KeyT'&&currentScene(s).frames.length>1)modal(e.shiftKey?'partTween':'tween')
 else if(k==='KeyM'&&e.shiftKey)modal('motions')
 else if(k==='KeyB')openPane('draw')
 else if(k==='KeyG')ui({guides:!s.guides})
 else if(k==='KeyO')ui({onion:!s.onion})
 else if(k==='Digit0')fit()
 else if(k==='Slash'&&e.shiftKey)modal('keys')
 else return
 e.preventDefault()
}
function Editor(){
 usePlayback()
 const mobile=useMedia(smallScreen)
 const notice=useEditor(s=>s.notice)
 const book=useEditor(s=>s.doc.id)
 const expanded=useEditor(s=>s.panelOpen)
 const inspector=useEditor(s=>s.showInspector)
 useEffect(()=>{
  window.addEventListener('keydown',onKey)
  const unsub=autosave()
  return ()=>{window.removeEventListener('keydown',onKey);unsub()}
 },[])
 useEffect(()=>{disposeAudio(read().doc)},[book])
 return <div className={'editor'+(expanded?'':' collapsed')}>
  <Top/>
  <div className="workbench">
   <Rail/>
   <Library key={book}/>
   <Stage/>
   {!mobile&&inspector&&<Inspector/>}
  </div>
  {mobile&&<QuickPoses/>}
  <Timeline/>
  <Dialogs/>
  {notice&&<div className="notice" role="status">{notice}</div>}
 </div>
}
async function main(){
 const root=createRoot(document.getElementById('root')!)
 root.render(<div className="splash"><img src={localFile('studio.svg')} alt=""/>Слонята<div className="splash-bar"/></div>)
 try{
  await initArt()
  await Promise.all([document.fonts.load('600 13px Inter','Эмиль · 123'),document.fonts.load('800 18px Manrope','Слонята'),restore()])
  if(firstVisit())modal('tour')
  root.render(<Editor/>)
 }catch(e){
  console.error(e)
  root.render(<div className="splash fail"><h2>Не удалось открыть студию</h2><p>{e instanceof Error?e.message:'Проверьте файлы проекта.'}</p><button className="primary" onClick={()=>location.reload()}>Повторить</button></div>)
 }
}
void main()
