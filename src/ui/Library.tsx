import {memo,useEffect,useMemo,useRef,useState} from 'react'
import {ArrowDown,ArrowUp,Blend,Expand,FlipHorizontal2,Shrink,Brush,Check,ChevronLeft,Eye,EyeOff,Images,Keyboard,Layers,LockKeyhole,Music2,PanelLeftClose,PencilLine,Play,Plus,Search,Shapes,SlidersHorizontal,Type,UnlockKeyhole,Upload,UserRound,X} from 'lucide-react'
import type {LucideIcon} from 'lucide-react'
import {actor,base,byLocation,clamp,formats,layerText,makeBackground,scenes,shape,shapeNames,uid} from '../core/model'
import type {Actor,Background,Body,Layer,ShapeKind,TextStyle} from '../core/model'
import {makeDecor,propName} from '../core/restDay'
import {addLayer,currentFrame,editActor,editBackground,forFrames,modal,moveLayer,openPane,read,selectLayer,selectedActor,toast,ui,useEditor} from '../core/store'
import type {Pane} from '../core/store'
import {viewAction,isExercise,motions,motionSequence,transformBody} from '../core/animation'
import type {Motion} from '../core/animation'
import {catalog} from '../art/vector'
import {imageUrl,loadImage,readURL} from '../art/resources'
import {Art,Color,Icon,NumberField,Range,Row,Search as Query,Segment,Select,smallScreen,useMedia} from './Atoms'
import {Inspector} from './Inspector'
import {ActorArt} from './PuppetArt'
import {CastLibrary, QuickCast, ReplaceCast} from './Cast'
import {AudioPanel} from './Sound'

const tools:[Pane,string,LucideIcon][]=[
 ['actor','Персонаж',UserRound],['location','Локации',Images],['objects','Предметы',Shapes],
 ['text','Текст',Type],['draw','Рисунок',PencilLine],['audio','Звук',Music2],['layers','Слои',Layers]
]
export function Rail(){
 const a=useEditor(),mobile=useMedia(smallScreen)
 return <nav aria-label="Инструменты" className="rail">
  {tools.map(([id,text,I])=>
   <button key={id} data-pane={id} title={text} aria-pressed={mobile?a.sheet===id:a.pane===id&&a.panelOpen}
    onClick={()=>openPane(id,true)}>
    <I size={22} strokeWidth={1.85}/><span>{text}</span>
   </button>)}
   <button className="shortcuts" onClick={()=>modal('keys')} title="Горячие клавиши"><Keyboard size={22}/><span>Клавиши</span></button>
 </nav>
}
function SearchBox({value,label,onChange}:{value:string;label:string;onChange:(s:string)=>void}){
 return <div className="searchbox"><Search size={16}/><Query label={label} value={value} onChange={e=>onChange(e.target.value)}/>
  {value&&<Icon icon={X} size={14} onClick={()=>onChange('')} label="Сбросить поиск"/>}
 </div>
}
type Pose={set:Body;index:number;title:string}
export function mainPoses():Pose[]{
 const first:[string,Body,number][]=[
 ['Стоит','poses',2],['Идёт','walk',75],['Бежит','walk',11],['Приветствует','poses',28],['На поясе','poses',48],['Смотрит время','poses',22],['Сидит','actions',4],['Показывает','poses',24],['С телефоном','actions',0],['Пьёт воду','actions',2],['Объясняет','poses',26],['Оглянулся','poses',34],
 ['С гантелью','curls',7],['Подтягивается','sport',1],['Отжимается','press',4],['Тост','toasts',9],['С пакетом','poses',42],['Сидит боком','poses',20],['Окей','poses',52],['Зовёт к себе','poses',56]
 ]
 const rows=first.map(([title,set,index])=>({title,set,index}))
 catalog('poses').forEach((p,index)=>{
  if(p.values.Разворот==='Прямой'&&!rows.some(a=>a.set==='poses'&&a.index===index))rows.push({set:'poses',index,title:p.values.Поза})
 })
 return rows
}
export function dayPoses():Pose[]{
 return catalog('rest').flatMap((x,index)=>index%5===0?[{set:'rest' as const,index:index+3,title:x.values.Действие}]:[])
}
function clean(s:string){return s.trim().toLowerCase().replaceAll('ё','е')}
export function choosePose(p:Pose){
 const state=read()
 const old=selectedActor(state)
 if(!old){
  addLayer(actor(state.doc.format,p.set,p.index));return
 }
 if(old.locked){toast('Слой заблокирован');return}
 editActor(a=>transformBody(a,p.set,p.index))
 ui({tool:'select',showInspector:true,sheet:null})
}
function poseActive(p:Pose,layer?:Actor){
 if(!layer||layer.set!==p.set)return false
 if(layer.set==='walk')return Math.floor(layer.index/64)===Math.floor(p.index/64)
 if(layer.set==='rest')return Math.floor(layer.index/5)===Math.floor(p.index/5)
 if(p.set==='poses'||p.set==='actions'){
  const name=p.set==='poses'?'Поза':'Действие'
  return catalog(p.set)[p.index].values[name]===catalog(p.set)[layer.index].values[name]
 }
 return true
}
const Tile=memo(function Tile({set,index,title,on}:{on:boolean}&Pose){
 const art=catalog(set)[index]
 return <button className={'visual-tile'+(on?' chosen':'')} title={title} aria-label={title} aria-pressed={on}
  onClick={()=>choosePose({title,set,index})}>
   <div className="pose-art"><Art art={art} pad={.075}/></div>
   <span>{title}</span>{on&&<b className="choice"><Check size={11} strokeWidth={3}/></b>}
 </button>
})
function MotionTile({actor:a,name}:{actor:Actor;name:Motion}){
 const [step,set]=useState(0),[over,hover]=useState(false)
 // A fresh actor object arrives on every key. Hold the gallery previews during
 // playback, while the insertion button still uses the actor at the current key.
 const playing=useEditor(s=>s.playing),previous=useRef(a)
 const last=previous.current
 const sameActor=last.id===a.id&&last.character===a.character&&!!last.rig===!!a.rig
 const preview=playing&&sameActor&&last.rig?.outfit===a.rig?.outfit?last:a
 useEffect(()=>{previous.current=preview},[preview])
 const clip=useMemo(()=>motionSequence(preview,name),[preview,name])
 useEffect(()=>{
  if(!over||playing)return
  const t=setInterval(()=>set(v=>(v+1)%clip.length),108)
  return ()=>clearInterval(t)
 },[over,clip.length,playing])
 const poster=a.rig&&(viewAction(name)||isExercise(name))?Math.floor(clip.length/2):0
 const pose=clip[(poster+step)%clip.length]??a
 return <button className="motion-tile" onClick={()=>{ui({cycle:name,cycleSource:a});modal('cycle')}} title={'Вставить движение · '+name}
  onPointerEnter={()=>hover(true)} onPointerLeave={()=>{hover(false);set(0)}}>
  <span className="motion-icon"><ActorArt actor={pose} whole={!!pose.rig}/><Play size={11} fill="currentColor"/></span>
  <span><strong>{name}</strong><small>{clip.length} кадров</small></span><Plus size={16}/>
 </button>
}
const palette=['#171927','#ffffff','#6647ed','#ff791c','#ffd331','#3e9ce8','#d92b48','#3ca78f']
function QuickBrush(){
 const brush=useEditor(s=>s.brush)
 return <div className="mobile-poses quick-brush">
   <div className="swatches">{palette.map(c=><button key={c} aria-label={'Цвет '+c}
    aria-pressed={brush.color===c} style={{background:c}} onClick={()=>ui({brush:{...brush,color:c}})}>
    {brush.color===c&&<Check size={12}/>}
   </button>)}</div>
   <Range value={brush.size} min={1} max={140} onChange={size=>ui({brush:{...brush,size}})} label="Размер кисти на холсте"/>
 </div>
}
function QuickBackground(){
 const bg=useEditor(s=>currentFrame(s).bg)
 const change=(patch:Partial<Background>)=>editBackground(f=>{Object.assign(f.bg,patch)})
 const fit=(fit:Background['fit'])=>change({fit,x:.5,y:.5,zoom:1})
 return <div className="mobile-poses quick-background">
  <button onClick={()=>openPane('location')}><Images size={17}/>Фон</button>
  {!['solid','transparent'].includes(bg.source)&&<>
   <button aria-pressed={bg.fit==='cover'} onClick={()=>fit('cover')}><Expand size={17}/>Заполнить</button>
   <button aria-pressed={bg.fit==='contain'} onClick={()=>fit('contain')}><Shrink size={17}/>Вписать</button>
   <button aria-pressed={!!bg.extend} onClick={()=>change({extend:!bg.extend})}><Blend size={17}/>Размыть поля</button>
   <button aria-pressed={bg.flip} onClick={()=>change({flip:!bg.flip})}><FlipHorizontal2 size={17}/>Отразить</button>
  </>}
 </div>
}
export function QuickPoses(){
 const layer=useEditor(selectedActor)
 const tool=useEditor(s=>s.tool)
 if(tool==='background')return <QuickBackground/>
 if(tool==='pen')return <QuickBrush/>
 if(layer?.rig||!layer)return <QuickCast actor={layer}/>
 return <div className="mobile-poses">
  <ReplaceCast actor={layer} quick/>
  {mainPoses().slice(0,12).map(p=><Tile key={p.title} {...p} on={poseActive(p,layer)}/>)}
  <button className="more-poses" onClick={()=>openPane('actor')}><Plus size={21}/><span>Все позы</span></button>
 </div>
}
function Poses(){
 const a=useEditor(selectedActor)
 const [classic,setClassic]=useState(!!a&&!a.rig)
 return classic?<ClassicPoses openRig={()=>setClassic(false)}/>:
  <CastLibrary openClassic={()=>setClassic(true)} motionTile={(actor,name)=><MotionTile key={name} name={name} actor={actor}/>}/>
}
function ClassicPoses({openRig}:{openRig:()=>void}){
 const s=useEditor(),a=selectedActor(s)
 const [query,setQuery]=useState('')
 const [group,setGroup]=useState(s.doc.title==='День отдыха'?'rest':'all')
 const primary=mainPoses()
 const rest=dayPoses()
 const filter=clean(query)
 const poses=(filter?[...primary,...rest]:group==='rest'?rest:primary).filter(p=>clean(p.title+' '+Object.values(catalog(p.set)[p.index].values).join(' ')).includes(filter))
 const names=motions.filter(x=>clean(x).includes(filter))
 const source=useMemo(()=>{
  if(!a)return actor(s.doc.format)
  if(!a.rig)return a
  const copy={...a}
  transformBody(copy,'poses',2)
  return copy
 },[a,s.doc.format])
 const av=catalog('head').find(z=>z.values.Поворот==='¾ вправо'&&z.values.Эмоция==='Получилось')!
 return <>
  <div className="lib-top">
   <button className="ink-link classic-back" onClick={openRig}><ChevronLeft size={15}/>Позы с суставами</button>
   <div className="emil-title"><div className="portrait"><Art art={av} pad={-.018}/></div>
    <div><h2>Эмиль</h2><small>Готовые позы</small></div>
    <Icon icon={Plus} label="Добавить Эмиля на сцену" size={18} onClick={()=>addLayer(actor(s.doc.format))}/>
   </div>
   <Segment value={s.tab} label="Библиотека персонажа" options={[['poses','Позы'],['motion','Движения']]} onChange={t=>{ui({tab:t});setQuery('')}}/>
   <div className="search-row">
    <SearchBox label={s.tab==='poses'?'Поиск поз':'Поиск движений'} value={query} onChange={setQuery}/>
    {s.tab==='poses'&&<label className={'filter'+(group==='rest'?' active':'')} title="Набор поз"><SlidersHorizontal size={16}/><select aria-label="Набор поз" value={group} onChange={e=>{setQuery('');setGroup(e.target.value)}}><option value="all">Основные позы</option><option value="rest">День отдыха</option></select></label>}
   </div>
  </div>
  {s.tab==='poses'?<div className="scroll-content" key={query+group}>
   {group==='rest'&&!query&&<button className="collection-link" onClick={()=>setGroup('all')}><ChevronLeft size={14}/>День отдыха</button>}
   <div className="visual-grid">{poses.map(p=><Tile key={p.set+p.index} {...p} on={poseActive(p,a)}/>)}</div>
   {group==='all'&&!query&&<button className="wide-btn" onClick={()=>setGroup('rest')}>Позы из «Дня отдыха»</button>}
   {!poses.length&&<p className="empty">Таких поз пока нет</p>}
  </div>:<div className="scroll-content motions">
    {names.map(name=><MotionTile key={name} name={name} actor={source}/>)}
    {!names.length&&<p className="empty">Попробуйте другое название</p>}
  </div>}
 </>
}
async function addPicture(f:File,background:boolean){
 if(!/^image\/(png|jpeg|webp|gif|avif)$/i.test(f.type))throw Error('Выберите PNG, JPEG, AVIF или WebP')
 if(f.size>20*1024*1024)throw Error('Изображение должно быть меньше 20 МБ')
 const id=uid(),data=await readURL(f),img=await loadImage(id,data)
 if(img.naturalWidth*img.naturalHeight>50000000)throw Error('Слишком большое разрешение')
 const a=read(),[w,h]=formats[a.doc.format],fit=Math.min(1,.72*w/img.naturalWidth,.74*h/img.naturalHeight)
 const name=f.name.slice(0,150)
 const item={...base(name,a.doc.format),kind:'image' as const,w:img.naturalWidth*fit,h:img.naturalHeight*fit,source:id}
 forFrames((fr,_,d)=>{
  d.media[id]={id,data,name,kind:'image'}
  if(background)fr.bg=makeBackground(id)
  else fr.layers.push(item)
 },'',{layer:background?null:item.id,sheet:null,tool:background?'background':'select'},background?a.bgScope:undefined)
}
function ImageImport({bg=false}:{bg?:boolean}){
 return <label className="wide-btn pointer"><Upload size={15}/>{bg?'Загрузить фон':'Загрузить картинку'}
  <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" hidden onChange={e=>{
   const f=e.target.files?.[0]
   if(f)void addPicture(f,bg).catch(e=>toast(e.message))
   e.target.value=''
  }}/>
 </label>
}
export function Locations(){
 const s=useEditor(),current=currentFrame(s).bg
 const [group,setGroup]=useState('Все локации'),[query,setQuery]=useState('')
 const mode=s.bgScope
 const setMode=(bgScope:'frame'|'scene')=>ui({bgScope})
 const visible=scenes.filter(x=>(group==='Все локации'||x.category===group)&&clean(x.name+' '+x.category).includes(clean(query)))
 const update=(id:string)=>{forFrames(f=>{f.bg=makeBackground(id)},'',{tool:'background',layer:null,sheet:null},mode)}
 const uploaded=Object.values(s.doc.media).filter(m=>m.kind==='image')
 return <>
 <div className="lib-top">
 <Segment value={mode} options={[['frame',s.anchor==null?'Кадр':'Выбранные'],['scene','Вся сцена']]} onChange={setMode} label="Применить фон"/>
 <SearchBox value={query} onChange={setQuery} label="Поиск локаций"/>
 <Select label="Категория локации" value={group} options={['Все локации',...new Set(scenes.map(x=>x.category))]} onChange={setGroup}/>
 </div>
 <div className="scroll-content">
 <div className="location-grid">
 {[...uploaded.map(x=>({id:x.id,name:x.name})),...visible].map(item=><button key={item.id} className={'location'+(current.source===item.id?' chosen':'')} title={item.name} onClick={()=>update(item.id)}>
  <img loading="lazy" src={imageUrl(s.doc.media,item.id,true)} alt=""/><span>{item.name}</span>
  {current.source===item.id&&<b className="choice"><Check size={11}/></b>}
 </button>)}
 </div>
 {!visible.length&&<p className="empty">Локаций с таким названием нет</p>}
 </div>
 <div className="lib-bottom">
  {s.sheet&&<button className="wide-btn" onClick={()=>openPane('properties')}><SlidersHorizontal size={15}/>Масштаб и положение фона</button>}
  <div className="bg-flat">
   <button className="flat" onClick={()=>update('solid')}><i style={{background:current.color}}/>Цвет</button>
   <button className="flat" onClick={()=>update('transparent')}><i className="checker"/>Прозрачный</button>
  </div>
  <ImageImport bg/>
 </div>
 </>
}

const shapes:Record<ShapeKind,string>={box:'M4 5H28V27H4Z',oval:'M16 3A13 13 0 1 1 15.99 3',star:'M16 1L20.5 11 31 12 23 19 25 30 16 24 7 30 9 19 1 12 12 11Z',burst:'M16 0L19 6 24 2 24 9 31 8 26 15 32 19 25 21 27 28 20 25 16 32 12 25 5 28 7 21 0 19 6 15 1 8 8 9 8 2 13 6Z',heart:'M16 29C-13 9 8 -4 16 8C24 -4 45 9 16 29Z',arrow:'M1 12H20V6L31 16 20 26V20H1Z',triangle:'M16 2L30 28H2Z',line:'M2 14H30V18H2Z',cloud:'M7 25C-1 25 -2 12 7 12 C9 2 20 2 23 12 C34 9 35 25 25 25Z',lightning:'M15 1H27L16 14H27L6 31 12 18H3Z'}
function Objects(){
 const s=useEditor(),fmt=s.doc.format
 const [category,setCategory]=useState<'props'|'shapes'>('props')
 const add=(id:number)=>{
   const item=makeDecor('decors',id,fmt),c=catalog(item.set)[id]
   item.scale=clamp(Math.min(formats[fmt][0]*.78/c.w,formats[fmt][1]*.75/c.h),.08,3)
   if(id===26){item.scale=Math.max(formats[fmt][0]/c.w,formats[fmt][1]/c.h);item.name='Дорожка в профиль'}
   addLayer(item)
 }
 return <>
 <div className="lib-top">
 <Segment value={category} options={[['props','Реквизит'],['shapes','Фигуры']]} onChange={setCategory} label="Вид предметов"/>
 </div>
 <div className="scroll-content">
 {category==='props'?<div className="visual-grid prop-grid">
 {[0,2,5,6,7,8,15,20,1,3,9,10,11,12,13,14,16,17,18,19,21,22,23,24,25,26].map(id=><button className="visual-tile" key={id} onClick={()=>add(id)} title={propName('decors',id)}>
 <div className="pose-art"><Art art={catalog('decors')[id]} pad={.12}/></div>
 <span>{propName('decors',id)}</span></button>)}</div>:
 <div className="shape-grid">{(Object.keys(shapeNames) as ShapeKind[]).map(k=><button key={k} className="visual-tile" onClick={()=>addLayer(shape(fmt,k))} title={shapeNames[k]}>
 <svg width="35" height="35" viewBox="0 0 32 32"><path d={shapes[k]} fill={shape(fmt,k).color}/></svg>
 <span>{shapeNames[k]}</span></button>)}</div>}
 </div>
 <div className="lib-bottom"><ImageImport/></div>
 </>
}
const labels:Record<TextStyle,string>={text:'Простой текст',title:'Заголовок',speech:'Реплика',thought:'Мысль',subtitle:'Субтитры',tag:'Плашка'}
function TextPanel(){
 const s=useEditor()
 return <div className="scroll-content">
 <div className="text-grid">{(Object.keys(labels) as TextStyle[]).map(k=><button key={k} onClick={()=>{
  const l=layerText(s.doc.format,k)
  l.name=labels[k];addLayer(l)
  openPane('properties')
 }} className={'text-sample '+k}><span>{labels[k]}</span></button>)}</div>
 </div>
}
function PenPanel(){
 const s=useEditor(),brush=s.brush
 return <div className="scroll-content">
 <div className="stack">
  <button className={'wide-btn '+(s.tool==='pen'?'pressed':'')} onClick={()=>ui({tool:'pen',sheet:null,layer:null})}><Brush size={17}/>Кисть</button>
  <Row label="Толщина"><NumberField value={brush.size} min={1} max={140} label="Толщина кисти" onChange={v=>ui({brush:{...brush,size:v}})} suffix="px"/></Row>
  <Range value={brush.size} min={1} max={140} onChange={v=>ui({brush:{...brush,size:v}})} label="Размер кисти"/>
  <Row label="Цвет"><Color label="Цвет кисти" value={brush.color} onChange={v=>ui({brush:{...brush,color:v}})}/></Row>
  <div className="swatches">{palette.map(c=><button key={c} title={c} style={{background:c}} onClick={()=>ui({brush:{...brush,color:c}})}>{brush.color===c&&<Check size={12}/>}</button>)}</div>
  <p className="muted hint">Каждый штрих становится отдельным слоем. Его можно переместить, повернуть или перенести в другой кадр.</p>
  <button className="primary full" onClick={()=>ui({tool:s.tool==='pen'&&s.sheet===null?'select':'pen',sheet:null,layer:null})}>{s.tool==='pen'&&s.sheet===null?'Завершить рисунок':'Рисовать на холсте'}</button>
 </div>
 </div>
}
export function LayersPanel(){
 const s=useEditor(),f=currentFrame(s)
 const changeOne=(l:Layer,fn:(x:Layer)=>void)=>forFrames(fr=>{
  const item=fr.layers.find(x=>x.id===l.id);if(item)fn(item)
 })
 return <div className="scroll-content layers-list">
 {f.layers.slice().reverse().map((l,i)=><div className={'layer-row'+(s.layer===l.id?' picked':'')+(l.hidden?' dim':'')} key={l.id}>
  <button className="layer-label" onClick={()=>{selectLayer(l.id);if(s.sheet)openPane('properties')}}>
   <div className="layer-pic">
   {l.kind==='actor'?<ActorArt actor={l} pad={.1}/>:l.kind==='decor'?<Art art={catalog(l.set)[l.index]} pad={.1}/>:l.kind==='image'?<img src={s.doc.media[l.source]?.data}/>:l.kind==='text'?<Type size={18}/>:l.kind==='stroke'?<PencilLine size={17}/>:<Shapes size={18}/>}
   </div>
   <span title={l.name}>{l.kind==='text'?l.text||l.name:l.name}</span>
  </button>
  <Icon icon={l.locked?LockKeyhole:UnlockKeyhole} size={14} onClick={()=>changeOne(l,x=>{x.locked=!x.locked})} label={l.locked?'Разблокировать':'Заблокировать'} active={l.locked}/>
  <Icon icon={l.hidden?EyeOff:Eye} size={15} onClick={()=>changeOne(l,x=>{x.hidden=!x.hidden})} label={l.hidden?'Показать':'Скрыть'}/>
  {s.layer===l.id&&<div className="layer-action">
   <button onClick={()=>moveLayer(l.id,1)} disabled={i===0||l.locked}><ArrowUp size={14}/>Выше</button>
   <button onClick={()=>moveLayer(l.id,-1)} disabled={i===f.layers.length-1||l.locked}><ArrowDown size={14}/>Ниже</button>
  </div>}
 </div>)}
 <button className="layer-bg" onClick={()=>{openPane('location');ui({layer:null})}}><Images size={15}/><span>Фон · {byLocation.get(f.bg.source)?.name??(f.bg.source==='solid'?'Цвет':f.bg.source==='transparent'?'Прозрачный':'Мой фон')}</span></button>
 </div>
}
export function Library(){
 const s=useEditor(),mobile=useMedia(smallScreen)
 const current=mobile?s.sheet:s.pane
 const start=useRef(0)
 useEffect(()=>{
  if(!mobile&&s.sheet)ui({sheet:null})
 },[mobile,s.sheet])
 if(!current||(!mobile&&!s.panelOpen))return null
 const close=()=>ui(mobile?{sheet:null}:{panelOpen:false})
 const content=()=>{switch(current){
  case 'actor':return <Poses key={selectedActor(s)?.id}/>
  case 'location':return <Locations/>
  case 'objects':return <Objects/>
  case 'text':return <TextPanel/>
  case 'draw':return <PenPanel/>
  case 'audio':return <AudioPanel/>
  case 'layers':return <LayersPanel/>
  case 'properties':return <Inspector mobile/>
 }}
 const title=current==='properties'?'Свойства':tools.find(t=>t[0]===current)![1]
 return <>
  {mobile&&<div className="sheet-backdrop" onClick={close}/>}
  <aside className={'library pane-'+current+(mobile?' mobile-sheet':'')} aria-label={title} key={current}>
   {(mobile||current!=='actor')&&<div className="lib-heading" onTouchStart={e=>{start.current=e.touches[0].clientY}} onTouchEnd={e=>{if(mobile&&e.changedTouches[0].clientY-start.current>40)close()}}>
   <h2>{title}</h2><Icon icon={mobile?X:PanelLeftClose} label="Скрыть панель" onClick={close} size={17}/></div>}
   {content()}
  </aside>
 </>
}
