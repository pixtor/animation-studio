import {MotionImport} from './MotionImport'
import {Speech} from './Speech'
import {Cloud} from '../rig/Cloud'
import {Director} from '../rig/Director'
import {MotionDialog} from '../rig/choreo/MotionDialog'
import {characters} from '../rig'
import type {CharacterId} from '../rig'
import {ActorArt} from './PuppetArt'
import {EasingField,PartPanel} from './PartTween'
import {LoopPreview} from './LoopPreview'
import {defaultTween,interpolate,matchesForTween,tweenRange} from '../core/animation'
import {Tour} from './Tour'
import {useEffect,useMemo,useState} from 'react'
import {ArrowDown,ArrowUp,Copy,FilePlus2,FolderOpen,Play,Plus,Trash2} from 'lucide-react'
import {castActor,classicExample,example,formats,fpsOptions,project,reformat,tickCount,timecode,totalTicks} from '../core/model'
import type {Format,Project} from '../core/model'
import {restDay} from '../core/restDay'
import {podcastExample} from '../core/podcast'
import {twoSlicesExample} from '../core/twoSlices'
import {express} from '../core/examples/express'
import {nightWatch} from '../core/examples/nightWatch'
import {atTheDoor} from '../core/examples/atTheDoor'
import {oneTouch} from '../core/examples/oneTouch'
import {bounds,currentScene,addScene,between,change,copyScene,fit,insertSequence,modal,removeScene,reorderScene,selectedActor,ui,useEditor} from '../core/store'
import {forgetProject,openSaved,savedProjects,switchProject} from '../core/persistence'
import type {Saved} from '../core/persistence'
import {direction,viewAction,isExercise,isStep,motionSequence,motionViews} from '../core/animation'
import type {Easing,SequenceOptions} from '../core/animation'
import {Dialog,Icon,NumberField,Nudge,Row,Segment,Select,Toggle} from './Atoms'
import {ExportDialog,Present} from './Export'
import {Preview} from './Preview'

const close=()=>modal(null)
function NewDialog(){
 const a=useEditor()
 const [title,rename]=useState('Новый мультфильм')
 const [format,setFormat]=useState<Format>(a.doc.format)
 const [fps,setRate]=useState(12),[add,setAdd]=useState(true)
 const [hero,choose]=useState<CharacterId>('emil')
 return <Dialog title="Новый проект" close={close}><form onSubmit={e=>{e.preventDefault();const doc=project(title.trim()||'Новый мультфильм',format,fps,false)
   if(add)doc.scenes[0].frames[0].layers.push(castActor(format,hero))
   void switchProject(doc)}}>
  <div className="modal-body stack">
   <label className="stack label">Название<input className="input" value={title} onFocus={e=>e.target.select()} autoFocus maxLength={70} onChange={e=>rename(e.target.value)}/></label>
   <div className="format-cards">{(Object.keys(formats) as Format[]).map(k=><button type="button" aria-pressed={format===k} className={format===k?'picked':''} key={k} onClick={()=>setFormat(k)}>
    <div><i style={{aspectRatio:k.replace(':',' / '),width:formats[k][0]>=formats[k][1]?32:undefined,height:formats[k][0]<formats[k][1]?31:undefined}}/></div>{k}
   </button>)}</div>
   <Row label="Частота кадров"><Select label="Частота нового проекта" options={fpsOptions.map(v=>[String(v),v+' к/с'])} value={String(fps)} onChange={v=>setRate(Number(v))}/></Row>
   {characters.length>1?<Row label="Персонаж"><Select label="Начать с персонажем" value={add?hero:'none'}
    options={[['none','Пустая сцена'],...characters.map(p=>[p.id,p.name] as [string,string])]}
    onChange={v=>{setAdd(v!=='none');if(v!=='none')choose(v as CharacterId)}}/></Row>:
    <Row label="Добавить Эмиля"><span onClick={e=>e.preventDefault()}><Toggle label="Начать с Эмилем" checked={add} onChange={setAdd}/></span></Row>}
  </div>
  <footer><button type="button" className="ghost" onClick={close}>Отмена</button><button type="submit" className="primary"><Plus size={16}/>Создать</button></footer>
 </form></Dialog>
}
type Poster=[number,number][]
type ExampleItem={title:string;doc?:Project;poster:Poster;retry?:()=>void}
function useExample(enabled:boolean,load:()=>Project|Promise<Project>,title:string,poster:Poster):ExampleItem{
 const [doc,setDoc]=useState<Project>()
 const [error,setError]=useState(false)
 useEffect(()=>{
   if(!enabled||doc||error)return
   let active=true
   void Promise.resolve().then(()=>active?load():undefined).then(p=>{if(active)setDoc(p)},()=>{if(active)setError(true)})
   return ()=>{active=false}
 },[enabled,load,doc,error])
 return {title,doc,poster,retry:error?()=>setError(false):undefined}
}
function ProjectDialog(){
 const a=useEditor()
 const [saved,setSaved]=useState<Saved[]>([])
 const [error,setError]=useState('')
 const [confirm,ask]=useState('')
 const [busy,loading]=useState(false)
 const [tab,setTab]=useState<'cloud'|'local'|'examples'>(a.modal==='examples'?'examples':location.protocol==='file:'?'local':'cloud')
 const [watch,show]=useState<Project>()
 const reel=useMemo(()=>watch?.scenes.flatMap(scene=>scene.frames),[watch])
 const examples=tab==='examples'
 const call=useExample(examples,atTheDoor,'Я у входа',[[0,8],[2,34]])
 const beach=useExample(examples,oneTouch,'В одно касание',[[1,24]])
 const forest=useExample(examples,nightWatch,'Ты один?',[[2,11],[1,1]])
 const elevator=useExample(examples,express,'Экспресс',[[0,16],[1,28],[4,10]])
 const slices=useExample(examples,twoSlicesExample,'По два куска',[[2,34]])
 const podcast=useExample(examples,podcastExample,'Общение на подкасте',[[0,18]])
 const demos=useMemo<ExampleItem[]>(()=>examples?[restDay(),example(),{...classicExample(),title:'Пробежка · готовые позы'}]
   .map((doc,i):ExampleItem=>({doc,title:doc.title,poster:i===0?[[0,20],[1,17],[5,18],[8,34]]:[[0,0]]})):[],[examples])
 const refresh=()=>savedProjects().then(setSaved).catch(()=>setError('Автосохранение в этом браузере недоступно. Скачивайте файлы проекта из меню.'))
 useEffect(()=>{void refresh()},[])
 function open(p:Project|string){
  if(busy)return
  loading(true)
  void (typeof p==='string'?openSaved(p):switchProject(p)).catch(e=>{setError(e.message);loading(false)})
 }
 if(watch&&reel)return <Dialog title={watch.title} className={'projects-dialog example-watch'+(watch.format==='16:9'?' example-wide':'')} close={close} busy={busy}>
  <div className="modal-body stack">
   <LoopPreview frames={reel} media={watch.media} format={watch.format} fps={watch.fps} soundtrack={watch} label={'Просмотр примера «'+watch.title+'»'}/>
   {!!error&&<p className="error">{error}</p>}
  </div>
  <footer>
   <button className="ghost" disabled={busy} onClick={()=>show(undefined)}>К примерам</button>
   <button className="primary" disabled={busy} onClick={()=>open(watch)}>Открыть копию</button>
  </footer>
 </Dialog>
 return <Dialog title="Проекты и примеры" className={examples?'projects-dialog example-list':'projects-dialog'} close={close} busy={busy}>
 <div className="modal-body stack">
  {tab!=='examples'&&<><div className="two-fields">
   <button className="wide-btn" onClick={()=>modal('new')}><FilePlus2 size={16}/>Новый проект</button>
   <button className="wide-btn" onClick={()=>document.querySelector<HTMLInputElement>('[data-project-file]')?.click()}><FolderOpen size={16}/>Открыть файл</button>
  </div>
  <MotionImport/></>}
  <Segment label="Проекты" value={tab} options={[[ 'cloud','Сервер'],['local','Устройство'],['examples','Примеры']]} onChange={setTab}/>
  {tab==='cloud'?<Cloud/>:tab==='examples'?<>
  <div className="projects-grid demos">
  {[call,beach,forest,elevator,slices,podcast,...demos].map(({doc:d,title,poster,retry})=>!d?<div className="example-placeholder" role="status" key={title}>
    <strong>{title}</strong>
    {retry?<button onClick={retry}>Повторить загрузку</button>:<span>Готовим пример…</span>}
  </div>:<div className="example-card" key={d.id}>
   <button onClick={()=>open(d)} aria-label={'Открыть пример «'+d.title+'»'}>
   <div className="poster">
    {poster.map(([s,f])=><Preview key={s+'-'+f} frame={d.scenes[s].frames[f]} format={d.format} media={d.media}/>)}
    <b>{timecode(totalTicks(d)/d.fps,true)}</b>
   </div>
   <span>{d.title}</span><small>{d.format} · {d.sounds.length?'Со звуком':'Без звука'}</small>
   </button>
   <button className="example-play" onClick={()=>show(d)} aria-label={'Смотреть пример «'+d.title+'»'}><Play size={14} fill="currentColor"/>Смотреть</button>
  </div>)}
  </div>
  <p className="muted hint">Смотрите примеры прямо здесь. Нажмите на обложку, чтобы открыть редактируемую копию.</p>
  </>:<>
  <h3>На этом устройстве</h3>
  {saved.length===0&&!error&&<p className="muted">Здесь появятся сохранённые проекты</p>}
  <div className="recent-list">{saved.map(x=><div className="recent" key={x.id}>
    <button onClick={()=>open(x.id)}><span className="thumb">{x.thumb&&<img src={x.thumb} alt=""/>}</span>
     <span><strong>{x.title}</strong><small>{x.format} · {x.count} к. · {new Date(x.modified).toLocaleDateString('ru-RU')}</small></span></button>
    {x.id===a.doc.id?<span className="ink-link">Открыт</span>:confirm===x.id?
     <><button className="danger small" onClick={()=>void forgetProject(x.id).then(refresh)}>Удалить</button><button className="small" onClick={()=>ask('')}>Отмена</button></>
     :<Icon icon={Trash2} size={16} label="Удалить из проектов" onClick={()=>ask(x.id)}/>}
  </div>)}</div>
  </>}
  {error&&tab!=='cloud'&&<p className="error">{error}</p>}
 </div>
 </Dialog>
}
function SceneDialog(){
 const a=useEditor()
 const [confirm,ask]=useState(false)
 const scene=currentScene(a)
 return <Dialog title="Сцены и формат" close={close} className="scenes-dialog">
  <div className="modal-body stack">
   <Row label="Холст"><Select label="Формат холста" options={Object.keys(formats)} value={a.doc.format} onChange={k=>{change(d=>reformat(d,k as Format));fit()}}/></Row>
   <div className="scene-list">{a.doc.scenes.map((s,i)=><div className={'scene-row'+(a.s===i?' picked':'')} key={s.id}>
    <button className="scene-preview" onClick={()=>{ui({s:i,i:0,anchor:null,scope:'frame',layer:s.frames[0].layers.at(-1)?.id??null});ask(false)}}>
     <Preview small frame={s.frames[0]} format={a.doc.format} media={a.doc.media}/>
     <span><strong>{s.name}</strong><small>{s.frames.length} к. · {timecode(tickCount(s)/a.doc.fps)}</small></span>
    </button>
    <Icon icon={ArrowUp} size={16} label="Сдвинуть сцену вверх" disabled={i===0} onClick={()=>reorderScene(i,i-1)}/>
    <Icon icon={ArrowDown} size={16} label="Сдвинуть сцену вниз" disabled={i===a.doc.scenes.length-1} onClick={()=>reorderScene(i,i+1)}/>
   </div>)}</div>
   <input aria-label="Название сцены" className="input" value={scene.name} maxLength={65} onChange={e=>change(d=>{d.scenes[a.s].name=e.target.value},{},'scene-title')}/>
   <div className="inline-buttons">
    <button className="ghost" onClick={()=>addScene()}><Plus size={15}/>Сцена</button>
    <button className="ghost" onClick={copyScene}><Copy size={15}/>Копия</button>
    {a.doc.scenes.length>1&&<button className="danger ghost" onClick={()=>confirm?removeScene():ask(true)}><Trash2 size={15}/>{confirm?'Подтвердить':'Удалить'}</button>}
   </div>
  </div>
  <footer><button className="primary" onClick={close}>Готово</button></footer>
 </Dialog>
}
function Cycle(){
 const a=useEditor(),name=a.cycle??'Бег'
 const [from,to]=bounds(a)
 const fallback=useMemo(()=>castActor(a.doc.format),[a.doc.format])
 const subject=a.cycleSource??selectedActor(a)??fallback
 const [ops,set]=useState<SequenceOptions>({name,cycles:1,view:direction(subject)??'¾ влево',ticks:subject.rig?Math.max(1,Math.round(a.doc.fps/(name==='Ходьба'?8:12))):['Подтягивание','Бицепс в профиль'].includes(name)?3:1,dx:0,dy:0,method:'after'})
 const list=useMemo(()=>motionSequence(subject,ops.name,ops.view),[subject,ops.name,ops.view])
 const [i,advance]=useState(0)
 useEffect(()=>{
  const id=window.setInterval(()=>advance(i=>(i+1)%list.length),Math.max(45,ops.ticks*1000/a.doc.fps))
  return ()=>clearInterval(id)
 },[list.length,a.doc.fps,ops.ticks])
 const l=list[i%list.length],count=ops.cycles*list.length
 const update=(v:Partial<SequenceOptions>)=>set({...ops,...v})
 return <Dialog title={name} close={close} className="motion-dialog">
  <div className="modal-body stack">
   <div className="cycle-preview">
    <ActorArt actor={l} whole pad={.018}/>
    <span>{i+1} / {list.length}</span>
   </div>
   {!selectedActor(a)&&<p className="muted hint">В кадре появится новый персонаж «{subject.name}».</p>}
   {subject.rig&&isExercise(name)&&<p className="muted hint">Двуручный хват {name==='Подтягивание'?'перекладины':'штанги'} доступен только анфас.{subject.rig.view!==0?' В начале движения персонаж повернётся к зрителю.':''}</p>}
   {subject.rig&&viewAction(name)&&<Row label="Ракурс"><Select value={ops.view} onChange={view=>update({view})} label="Ракурс движения" options={motionViews}/></Row>}
   {isStep(name)&&<Row label="Направление"><Select value={ops.view} onChange={view=>update({view})} label="Направление движения" options={motionViews}/></Row>}
   <Row label="Повторы"><Nudge label="Число повторов" min={1} max={20} value={ops.cycles} onChange={cycles=>update({cycles})}/></Row>
   <Row label="Тактов на фазу"><Nudge label="Длительность фазы" min={1} max={25} value={ops.ticks} onChange={ticks=>update({ticks})}/></Row>
   <Row label="Смещение"><div className="two-fields">
    <NumberField value={ops.dx} prefix="X" label="Смещение по X" onChange={dx=>update({dx})}/>
    <NumberField value={ops.dy} prefix="Y" label="Смещение по Y" onChange={dy=>update({dy})}/>
   </div></Row>
   <Row label="Вставка"><Select label="Способ вставки" value={ops.method} onChange={v=>update({method:v as SequenceOptions['method']})}
    options={[[ 'after','После кадра '+(to+1)],['replace',from===to?'Вместо кадра '+(from+1):'Вместо выделения'],['scene','Новая сцена']]}/></Row>
   <div className="muted hint">{count} кадров · {(count*ops.ticks/a.doc.fps).toFixed(2)} с при {a.doc.fps} к/с</div>
  </div>
  <footer><button className="ghost" onClick={close}>Отмена</button><button className="primary" onClick={()=>insertSequence(ops,subject)}><Plus size={16}/>Вставить движение</button></footer>
 </Dialog>
}
function Tween({part=false}:{part?:boolean}){
 const [scope,setScope]=useState<'all'|'part'>(part?'part':'all')
 return <Dialog title="Промежуточные кадры" close={close} className={'tween-dialog'+(scope==='part'?' tween-parts':'')}>
  <div className="tween-scope">
   <Segment label="Что изменить" value={scope} onChange={setScope} options={[[ 'all','Весь кадр'],['part','Части тела']]}/>
  </div>
  {scope==='part'?<PartPanel/>:<FullTween/>}
 </Dialog>
}
function FullTween(){
 const state=useEditor(),scene=currentScene(state)
 const [start,end]=tweenRange(state.i,state.anchor,scene.frames.length)
 const [count,set]=useState(Math.min(120,end-start>1?end-start-1:5))
 const [mode,choose]=useState<Easing>('smooth')
 const [opts,adjust]=useState(defaultTween)
 const a=scene.frames[start],b=scene.frames[end]
 const left=a.layers.filter(l=>l.kind==='actor'),right=b.layers.filter(l=>l.kind==='actor')
 const pairable=left.length===1&&right.length===1&&left[0].character===right[0].character
 const separate=pairable&&a.layers.find(l=>l.kind==='actor')?.id!==b.layers.find(l=>l.kind==='actor')?.id
 const shared=matchesForTween(a,b,opts.pairActor)
 const list=useMemo(()=>[a,...interpolate(a,b,count,mode,opts),b],[a,b,count,mode,opts])
 const amount=end-start-1
 const tooLarge=state.doc.scenes.reduce((n,s)=>n+s.frames.length,0)+count-amount>5000
 return <>
  <div className="modal-body stack">
   <h4>Кадр {start+1} → кадр {end+1}</h4>
   <LoopPreview frames={list} format={state.doc.format} fps={state.doc.fps} media={state.doc.media} repeatDelay={.48}/>
   <Row label="Между ними"><Nudge label="Добавить кадров" min={1} max={120} value={count} onChange={set}/></Row>
   <EasingField value={mode} onChange={choose}/>
   {separate&&<Row label="Связать позы героя"><Toggle checked={opts.pairActor} label="Связать позы героя" onChange={pairActor=>adjust({...opts,pairActor})}/></Row>}
   {a.layers.some(l=>l.kind==='actor'&&shared.has(l.id))&&<Row label="Фазы и поворот головы"><Toggle checked={opts.variants} label="Промежуточные фазы и поворот головы" onChange={variants=>adjust({...opts,variants})}/></Row>}
   {(shared.size<a.layers.length||shared.size<b.layers.length)&&<Row label="Появление и исчезновение"><Toggle checked={opts.fade} label="Плавное появление разных слоёв" onChange={fade=>adjust({...opts,fade})}/></Row>}
   {amount>0&&<p className="hint replace-note">Между выбранными кадрами будут заменены рисунки с {start+2} по {end}. Оба крайних кадра сохранятся.</p>}
   <p className="muted hint">{tooLarge?'В проекте может быть до 5 000 кадров.':shared.size?'Положение, размер, наклон и прозрачность меняются по выбранной кривой. Для одного персонажа редактор рассчитает движение суставов и мимику.':'Для движения одного предмета сделайте копию кадра и переместите предмет на ней.'}</p>
  </div>
  <footer><button className="ghost" onClick={close}>Отмена</button><button className="primary" disabled={start===end||tooLarge} onClick={()=>between(count,mode,opts)}>{amount>0?'Заменить':'Добавить'} · {count}</button></footer>
 </>
}
const keyboard=[
 ['Пробел','Воспроизвести или поставить на паузу'],['← →','Листать кадры без выделенного слоя'],['↑ ↓ ← →','Сдвинуть выбранный слой на 1 пиксель'],['Shift + стрелки','Сдвинуть на 10 пикселей'],[',  .','Предыдущий или следующий кадр'],['Shift + клик','Выделить диапазон кадров'],['Ctrl A','Выделить все кадры сцены'],['Ctrl D','Дублировать кадр или выделение'],['T','Промежуточные кадры'],['Shift T','Переход для выбранных частей тела'],['K','Изменить позу за суставы'],['Ctrl C / V','Скопировать и вставить слой'],['Delete','Удалить выделенный слой'],['Shift Delete','Удалить кадры'],['Ctrl Z / Ctrl Shift Z','Отменить или повторить'],['Ctrl S / Ctrl O','Сохранить или открыть проект'],['V / H / B','Выбор, перемещение холста, кисть'],['G / O','Направляющие или калька'],['0','Вписать сцену в окно'],['Esc','Закрыть панель или снять выделение']
]
function Keys(){
 return <Dialog title="Как работать в студии" close={close} className="keys-dialog"><div className="modal-body stack">
  <button className="wide-btn" onClick={()=>modal('tour')}>Показать подсказки ещё раз</button>
  <p>Выберите персонажа на холсте, включите «Суставы» и потяните точки. Кнопка «Ключ» скопирует позу в новый кадр. Настройте в нём поворот, эмоцию и жест.</p>
  <p>Дублируйте кадр, переместите персонажа и добавьте промежуточные кадры между ними. Для проверки включите кальку.</p>
  <p>Чтобы изменить только руку в готовой сцене, задайте две позы. Выделите кадры между ними вместе с крайними, нажмите Shift + T или выберите «Между» → «Части тела». Выберите героя и отметьте руку. Чтобы одновременно менять жест, отметьте и кисть. Можно выбрать все части и снять галочку «Рот», чтобы сохранить речь. Сравните «До» и «После».</p>
  <p>Откройте «Дорожки движений» рядом со шкалой кадров или нажмите Shift + M. На одном кадре можно создать фрагмент, в диапазоне — совместить действия поверх существующих поз. Нажмите на отрезок, чтобы настроить его, или потяните край для изменения времени.</p>
  <p>На телефоне увеличивайте холст двумя пальцами. Удержание миниатюры выделяет диапазон. Перемещать кадры можно через меню с тремя точками.</p>
  <h3>Горячие клавиши</h3>
  <div className="key-list">{keyboard.map(([k,label])=><div key={k}><span>{label}</span><kbd>{k}</kbd></div>)}</div>
  <p className="hint muted">Автосохранение работает в текущем браузере. Для переноса на другое устройство скачайте проект .slon и откройте его в редакторе. На Mac используйте ⌘ вместо Ctrl.</p>
 </div></Dialog>
}
export function Dialogs(){
 const dialog=useEditor(s=>s.modal)
 switch(dialog){
 case 'tour':return <Tour/>
 case 'new':return <NewDialog/>
 case 'examples':
 case 'library':return <ProjectDialog/>
 case 'director':return <Director/>
 case 'motions':return <MotionDialog/>
 case 'speech':return <Speech/>
 case 'export':return <ExportDialog/>
 case 'scenes':return <SceneDialog/>
 case 'cycle':return <Cycle/>
 case 'present':return <Present/>
 case 'tween':return <Tween/>
 case 'partTween':return <Tween part/>
 case 'keys':return <Keys/>
 default:return null
 }
}
