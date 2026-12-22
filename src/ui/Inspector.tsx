import {useState} from 'react'
import {AlignCenter,AlignLeft,AlignRight,ArrowDown,ArrowUp,Bold,ChevronDown,Copy,Eye,EyeOff,FlipHorizontal2,Italic,LockKeyhole,Maximize2,MoveDown,MoveUp,RotateCcw,RotateCw,Trash2,UnlockKeyhole} from 'lucide-react'
import {catalog,findVariant,getSlots,options} from '../art/vector'
import type {Adjustment,Part,Slot,Slots} from '../art/vector'
import {actorComponent} from '../art/paint'
import {byLocation,formats,round} from '../core/model'
import type {Actor,Caption,Layer,Shape} from '../core/model'
import {bounds,currentFrame,currentScene,duplicateLayer,editActor,editLayer,editBackground,moveLayer,openPane,read,removeLayer,selection,ui,useEditor} from '../core/store'
import {lookup,mirrorActor,setPart,stepIndex,transformBody} from '../core/animation'
import {propName} from '../core/restDay'
import {Anchors} from '../rig/Anchors'
import {PuppetInspector} from './PuppetInspector'
import {ReplaceCast} from './Cast'
import {ArmDepth} from './ArmDepth'
import {enableJoints} from '../core/puppets'
import {Art,Color,Icon,NumberField,Pop,Range,Row,Section,Segment,Select,Toggle} from './Atoms'

function PartMenu({a,slot,prop,title,visual=false,filter=false}:{a:Actor;slot?:Slot;prop:string;title:string;visual?:boolean;filter?:boolean}){
 if(!slot||!slot.set||!slot.values[prop])return null
 const part=slot.part
 const items=options(slot.set,prop,filter?{Ракурс:slot.values.Ракурс}:undefined)
 if(!items.length)return null
 const current=slot.values[prop]
 const preview=(v:string)=>findVariant(slot.set,{...slot.values,[prop]:v})??findVariant(slot.set,{[prop]:v})
 function choose(v:string){
  editActor(l=>{
    if(prop==='Эмоция'){
     delete l.changes.eyes;delete l.changes.mouth;delete l.changes.brows
    }
    const change:Adjustment={values:{[prop]:v}}
    if(part.endsWith('Foot')&&prop==='Ракурс'){
     const list=options(slot!.set,'Фаза',{Ракурс:v})
     const prev=l.changes[part]?.values?.Фаза??slot!.values.Фаза
     change.values!.Фаза=list.includes(prev)?prev:list[0]
    }
    setPart(l,part,change)
  })
 }
 if(!visual)return <Row label={title}><Select value={current} label={title} options={items} onChange={choose}/></Row>
 const now=preview(current)
 return <Row label={title}><Pop width={302} align="right" className="visual-choice" button={(toggle,open)=>
   <button className="choice-trigger" aria-label={title} title={current} onClick={toggle} aria-expanded={open}>
    {now&&<span className="micro-art"><Art art={now} pad={.03}/></span>}
    <span>{current}</span><ChevronDown size={14}/>
   </button>}>
   {close=><>
    <h4>{title} · {a.name}</h4>
    <div className={'picker-grid '+(prop==='Ракурс'?'views':'')}>
    {items.map(v=>{
     const shown=preview(v)
     return <button key={v} title={v} className={current===v?'picked':''} onClick={()=>{choose(v);close()}}>
     <span>{shown&&<Art art={shown} pad={.07}/>}</span><small>{v}</small></button>
    })}
    </div>
   </>}
 </Pop></Row>
}
function resetParts(parts:Part[]){
 editActor(l=>{for(const k of parts)delete l.changes[k]})
}
function JointAdjustment({a,part,label,max=90}:{a:Actor;part:Part;label:string;max?:number}){
 const value=a.changes[part]?.angle??0
 const update=(angle:number)=>editActor(x=>setPart(x,part,{angle}),part+'-angle')
 return <Row label={label} className="joint-row">
  <div className="range-value"><Range value={value} min={-max} max={max} label={label} onChange={update}/>
   <NumberField value={value} precision={0} label={'Угол · '+label} suffix="°" min={-max} max={max} onChange={update}/></div>
 </Row>
}
function Limb({a,slots,arms}:{a:Actor;slots:Slots;arms:boolean}){
 const [side,setSide]=useState<'left'|'right'>('right')
 const base=(side+(arms?'Arm':'Leg')) as Part, end=(side+(arms?'Hand':'Foot')) as Part
 const main=slots[base],child=slots[end]
 function visible(part:Part){
   return <Toggle checked={!a.changes[part]?.hidden} label={part==='watch'?'Часы':arms?'Показывать кисть':'Показывать обувь'}
     onChange={v=>editActor(l=>setPart(l,part,{hidden:!v}))}/>
 }
 const resets:Part[]=arms?['rightArm','leftArm','leftHand','rightHand','watch','item']:['rightFoot','rightLeg','leftFoot','leftLeg']
 return <Section title={arms?'Руки и кисти':'Ноги и обувь'} initial={false}
  extra={<Icon icon={RotateCcw} size={14} onClick={()=>resetParts(resets)} label={arms?'Сбросить руки':'Сбросить ноги'}/>}>
  <Segment label={arms?'Рука Эмиля':'Нога Эмиля'} value={side} options={[['right','Правая'],['left','Левая']]} onChange={setSide}/>
  {main&&<>
   <PartMenu a={a} slot={main} prop="Сгиб" title="Сгиб" visual/>
   <PartMenu a={a} slot={main} prop="Ракурс" title={arms?'Рукав':'Брюки'} />
   <JointAdjustment a={a} part={base} label={arms?'Плечо':'Бедро'} max={arms?170:105}/>
  </>}
  {child&&<>
   <div className="little-title">{arms?'Кисть':'Кроссовок'}{visible(end)}</div>
   {!a.changes[end]?.hidden&&<>
    {arms&&<PartMenu a={a} slot={child} prop="Жест" title="Жест" visual/>}
    <PartMenu a={a} slot={child} prop="Ракурс" title="Ракурс" visual/>
    {!arms&&<PartMenu a={a} slot={child} prop="Фаза" title="Стопа" filter visual/>}
    <JointAdjustment a={a} part={end} label={arms?'Запястье':'Наклон'} max={180}/>
   </>}
  </>}
  {!main&&!child&&<p className="muted hint">В этой фазе {arms?'рука':'нога'} скрыта или входит в цельный рисунок. Выберите другую фазу или позу.</p>}
  {arms&&side==='left'&&slots.watch&&<>
   <Row label="Часы">{visible('watch')}</Row>
   {!a.changes.watch?.hidden&&<PartMenu a={a} slot={slots.watch} prop="Вид" title="Циферблат" visual/>}
  </>}
  {arms&&slots.item&&<Row label="Предмет">{visible('item')}</Row>}
 </Section>
}
export function actorName(l:Actor){
 const v=catalog(l.set)[l.index]?.values
 if(l.set==='curls')return 'Подъём на бицепс'
 if(l.set==='toasts')return 'Тост'
 if(l.set==='press')return 'Отжимание'
 if(l.set==='curlProfile')return 'Бицепс в профиль'
 return v?.Поза||v?.Движение||v?.Упражнение||v?.Действие||'Эмиль'
}
function BodyPanel({a,slots}:{a:Actor;slots:Slots}){
 const v=actorComponent(a).values
 const changePhase=(i:number)=>editActor(l=>{l.set=a.set;l.index=i})
 const label=a.set==='walk'?'Движение':a.set==='poses'?'Поза':'Действие'
 const key=v.Движение?'Движение':v.Поза?'Поза':v.Упражнение?'Упражнение':v.Действие?'Действие':''
 const choices=key?options(a.set,key):[]
 function replace(value:string){
  editActor(x=>{
   const full={...v,[key]:value}
   let index=lookup(a.set,full)
   if(!findVariant(a.set,full))index=lookup(a.set,{[key]:value})
   transformBody(x,a.set,index,false)
  })
 }
 const toggle=(part:Part,title:string)=><Row label={title}><Toggle label={title} checked={!a.changes[part]?.hidden} onChange={val=>editActor(l=>setPart(l,part,{hidden:!val}))}/></Row>
 const list=catalog(a.set)
 const phaseList=list.filter(c=>!key||c.values[key]===v[key])
 const pos=phaseList.findIndex(c=>c===actorComponent(a))
 return <Section title={a.set==='walk'?'Движение':'Поза'} extra={
   <Icon icon={RotateCcw} label="Вернуть исходные детали позы" size={14} onClick={()=>editActor(l=>{l.changes={}})}/>
 }>
 {choices.length>1?<Row label={label==='Движение'?'Тип':label}><Select label={label} value={v[key]} onChange={replace} options={choices}/></Row>:<strong className="hint">{actorName(a)}</strong>}
 {a.set==='walk'&&<>
  <Row label="Ракурс"><Select label="Ракурс тела" value={v.Ракурс} options={options('walk','Ракурс')} onChange={view=>editActor(x=>{
   const q=actorComponent(x).values
   const index=stepIndex(q.Движение||v.Движение,view,Number(q.Фаза||v.Фаза)-1)
   transformBody(x,'walk',index,false)
  })}/></Row>
  <div className="phases-label"><span>Фаза</span><span>{Number(v.Фаза)} / 8</span></div>
  <div className="phase-tabs">
    {Array.from({length:8},(_,i)=><button key={i} title={'Фаза '+(i+1)} aria-label={'Фаза '+(i+1)}
      aria-pressed={i===Number(v.Фаза)-1}
      onClick={()=>changePhase(stepIndex(v.Движение,v.Ракурс,i))}>{i+1}</button>)}
  </div>
 </>}
 {v.Разворот&&<Row label="Разворот"><Select label="Разворот" options={['Прямой','Зеркальный']} value={v.Разворот} onChange={val=>editActor(l=>{
  const q=actorComponent(l).values
  if(q.Разворот&&q.Разворот!==val)mirrorActor(l)
 })}/></Row>}
 {!v.Разворот&&a.set!=='walk'&&phaseList.length>1&&<Row label="Фаза">
  <div className="range-value"><Range value={pos+1} min={1} max={phaseList.length} label="Фаза позы" onChange={n=>changePhase(list.indexOf(phaseList[n-1]))}/><span>{pos+1} / {phaseList.length}</span></div>
 </Row>}
 {slots.mat&&toggle('mat','Коврик')}{slots.saloon&&toggle('saloon','Фон бара')}
 </Section>
}
function CharacterInspector({a}:{a:Actor}){
 const slots=getSlots(actorComponent(a),a.changes)
 return <>
 <BodyPanel a={a} slots={slots}/>
 {slots.head&&<Section title="Голова" extra={<Icon label="Сбросить мимику и поворот" icon={RotateCcw} size={14} onClick={()=>resetParts(['head','eyes','brows','mouth'])}/>}>
  <PartMenu a={a} slot={slots.head} prop="Поворот" title="Поворот" visual/>
  {slots.eyes&&<PartMenu a={a} slot={slots.head} prop="Эмоция" title="Эмоция" visual/>}
  <JointAdjustment a={a} part="head" label="Наклон" max={35}/>
 </Section>}
 {(slots.eyes||slots.mouth)&&<Section title="Мимика" initial={false} extra={<Icon label="Закрыть или открыть глаза" icon={slots.eyes?.values.Взгляд==='Закрыты'?EyeOff:Eye} size={15}
  onClick={()=>editActor(l=>setPart(l,'eyes',{values:{Взгляд:slots.eyes?.values.Взгляд==='Закрыты'?'Прямо':'Закрыты'}}))}/>}>
  <PartMenu a={a} slot={slots.eyes} prop="Взгляд" title="Взгляд" visual/>
  <PartMenu a={a} slot={slots.brows} prop="Изгиб" title="Брови" visual/>
  <PartMenu a={a} slot={slots.mouth} prop="Форма" title="Рот" visual/>
 </Section>}
 <Limb a={a} slots={slots} arms/>
 <Limb a={a} slots={slots} arms={false}/>
 {a.set!=='press'&&a.set!=='toasts'&&<Section title="Тень" initial={false}>
  <Row label="Под ногами"><Toggle label="Тень под ногами" checked={a.shadow} onChange={val=>editActor(l=>{l.shadow=val})}/></Row>
 </Section>}
 </>
}
function TextInspector({l}:{l:Caption}){
 function patch(p:Partial<Caption>,group=''){
  editLayer(x=>{if(x.kind==='text')Object.assign(x,p)},group)
 }
 return <Section title="Текст">
  <textarea aria-label="Текст реплики" value={l.text} maxLength={4000} rows={3} onChange={e=>patch({text:e.target.value},'text-content')}/>
  <div className="font-row"><Select label="Шрифт" value={l.font} options={['Inter','Manrope','Georgia',['monospace','Моно']]} onChange={v=>patch({font:v as Caption['font']})}/>
   <NumberField value={l.size} label="Размер текста" suffix="px" min={6} max={700} onChange={v=>patch({size:v},'font-size')}/>
  </div>
  <div className="format-row">
   <Icon label="Жирный" active={l.bold} icon={Bold} size={16} onClick={()=>patch({bold:!l.bold})}/>
   <Icon label="Курсив" active={l.italic} icon={Italic} size={16} onClick={()=>patch({italic:!l.italic})}/>
   <i className="divider"/>
   <Icon label="Слева" active={l.align==='left'} icon={AlignLeft} size={16} onClick={()=>patch({align:'left'})}/>
   <Icon label="По центру" active={l.align==='center'} icon={AlignCenter} size={16} onClick={()=>patch({align:'center'})}/>
   <Icon label="Справа" active={l.align==='right'} icon={AlignRight} size={16} onClick={()=>patch({align:'right'})}/>
  </div>
  <Row label="Цвет"><Color label="Цвет текста" value={l.color} onChange={color=>patch({color},'color')}/></Row>
  <Row label={l.style==='title'||l.style==='text'?'Обводка':'Фон'}><Color label="Цвет фона текста" value={l.back} onChange={back=>patch({back},'back')}/></Row>
  <Row label="Ширина"><NumberField value={l.width} min={80} max={4000} onChange={width=>patch({width})} label="Ширина блока" suffix="px"/></Row>
  {(l.style==='thought'||l.style==='speech')&&<Row label="Хвостик"><Range value={l.tail} min={-1} max={1} step={.02} onChange={v=>patch({tail:v},'tip')} label="Положение хвостика"/></Row>}
 </Section>
}
function ShapeInspector({l}:{l:Shape}){
 const patch=(p:Partial<Shape>)=>editLayer(x=>{if(x.kind==='shape')Object.assign(x,p)},Object.keys(p)[0])
 return <Section title={l.name}>
  <Row label="Заливка"><Color label="Заливка" value={l.color} onChange={color=>patch({color})}/></Row>
  <div className="two-fields">
   <NumberField label="Ширина" prefix="Ш" value={l.w} min={1} max={8000} onChange={w=>patch({w})}/>
   <NumberField label="Высота" prefix="В" value={l.h} min={1} max={8000} onChange={h=>patch({h})}/>
  </div>
  {l.shape==='box'&&<Row label="Углы"><NumberField value={l.round} min={0} max={800} onChange={round=>patch({round})} label="Скругление" suffix="px"/></Row>}
  <Row label="Контур"><div className="pair"><Color compact label="Цвет контура" value={l.outline} onChange={outline=>patch({outline})}/>
   <NumberField label="Толщина контура" value={l.weight} min={0} max={200} suffix="px" onChange={weight=>patch({weight})}/></div></Row>
 </Section>
}
function Position({l}:{l:Layer}){
 const realMirror=l.kind==='actor'&&['poses','actions','walk'].includes(l.set)
 const lockedFlip=l.kind==='actor'&&(!realMirror||!!l.rig?.u.pair)
 function update(key:'scale'|'angle'|'x'|'y',v:number){
  // Absolute fields set precisely the same value on all selected frames.
  editLayer(item=>{item[key]=round(v)},key)
 }
 return <Section title="Положение" initial={l.kind!=='actor'||!l.rig||!!l.dock} extra={<div className="side-buttons">
   {!lockedFlip&&<Icon icon={FlipHorizontal2} size={16} label={realMirror?'Сменить разворот персонажа':'Отразить по горизонтали'} onClick={()=>editLayer(x=>{if(x.kind==='actor')mirrorActor(x);else x.flip=!x.flip})}/>}
   <Icon icon={RotateCcw} size={14} label="Сбросить положение" onClick={()=>{const [w,h]=formats[read().doc.format];editLayer(x=>{x.x=w/2;x.y=h/2;x.angle=0;x.scale=1;x.flip=false})}}/>
  </div>}>
 {l.kind==='actor'&&l.dock&&<Row label="Привязка">
  <button className="ink-link" onClick={()=>editActor(a=>{delete a.dock})}>Освободить</button>
 </Row>}
 <div className="two-fields">
  <NumberField value={l.x} prefix="X" label="Положение X" min={-25000} max={25000} onChange={v=>update('x',v)}/>
  <NumberField value={l.y} prefix="Y" label="Положение Y" min={-25000} max={25000} onChange={v=>update('y',v)}/>
  <NumberField value={l.scale*100} prefix={<Maximize2 size={14}/>} suffix="%" label="Масштаб" step={1} min={2} max={1200} onChange={v=>update('scale',v/100)}/>
  <NumberField value={l.angle} prefix={<RotateCw size={14}/>} suffix="°" label="Угол поворота" min={-1080} max={1080} onChange={v=>update('angle',v)}/>
 </div>
 </Section>
}
function BackgroundPanel(){
 const s=useEditor(),bg=currentFrame(s).bg
 function adjust(p:Partial<typeof bg>){editBackground(f=>{Object.assign(f.bg,p)},'bg-'+Object.keys(p)[0])}
 const simple=['solid','transparent'].includes(bg.source)
 const [w,h]=formats[s.doc.format]
 return <>
  <Section title="Фон сцены" extra={<Icon label="Вернуть исходное кадрирование" size={14} icon={RotateCcw} onClick={()=>adjust({zoom:1,x:.5,y:byLocation.get(bg.source)?.offset??.5,flip:false,fit:'cover'})}/>}>
   <button className="wide-btn" onClick={()=>openPane('location')}>{byLocation.get(bg.source)?.name??(simple?'Выбрать локацию':'Сменить фон')}</button>
   {!simple&&<>
   <Segment label="Заполнение" value={bg.fit} options={[['cover','Заполнить'],['contain','Вписать']]} onChange={v=>adjust({fit:v,zoom:1,x:.5,y:.5})}/>
   <Row label="Масштаб"><NumberField value={bg.zoom*100} min={10} max={2000} step={5} suffix="%" label="Масштаб фона" onChange={v=>adjust({zoom:v/100})}/></Row>
   <Range value={bg.zoom} min={.1} max={Math.max(bg.zoom,5)} step={.01} label="Приближение фона" onChange={v=>adjust({zoom:v})}/>
   <Row label="По оси X"><Range value={bg.x} min={0} max={1} step={.005} onChange={v=>adjust({x:v})} label="Сдвиг фона по горизонтали"/></Row>
   <Row label="По оси Y"><Range value={bg.y} min={0} max={1} step={.005} onChange={v=>adjust({y:v})} label="Сдвиг фона по вертикали"/></Row>
   <Row label="Отразить"><Toggle label="Отразить фон" checked={bg.flip} onChange={v=>adjust({flip:v})}/></Row>
   <button className={'wide-btn '+(s.tool==='background'&&!s.sheet?'pressed':'')} onClick={()=>ui({tool:s.tool==='background'&&!s.sheet?'select':'background',layer:null,sheet:null})}>{s.tool==='background'&&!s.sheet?'Завершить кадрирование':'Двигать фон на холсте'}</button>
   <p className="hint muted">Перетащите локацию на холсте. Приближайте колёсиком или двумя пальцами. Увеличьте фон, чтобы появился запас для сдвига.</p>
   </>}
   {!simple&&<Row label="Размыть поля" className="full-label">
    <Toggle label="Размыть поля фона" checked={!!bg.extend} onChange={extend=>adjust({extend})}/>
   </Row>}
   {bg.source!=='transparent'&&<Row label="Цвет"><Color value={bg.color} onChange={v=>adjust({color:v})} label="Цвет подложки"/></Row>}
  </Section>
  <Anchors/>
  <Section title="Холст">
    <Row label="Формат"><span>{s.doc.format}</span></Row><Row label="Размер"><span>{w} × {h}</span></Row>
    <p className="hint muted">Выберите слой на холсте или откройте список слоёв.</p>
    <button className="wide-btn" onClick={()=>openPane('layers')}>К слоям</button>
  </Section>
 </>
}
function Details({l}:{l:Layer}){
 if(l.kind==='actor')return l.rig?<PuppetInspector actor={l} pose={l.rig}/>:<>
  <CharacterInspector a={l}/>
  <Section title="Суставы" initial={false}>
   <p className="hint muted">Замените готовый рисунок на редактируемую позу. Сохранятся ракурс и доступные настройки лица.</p>
   <button className="wide-btn" onClick={()=>{editActor(enableJoints);ui({tool:'joints',sheet:null})}}>Включить суставы</button>
  </Section>
 </>
 if(l.kind==='text')return <TextInspector l={l}/>
 if(l.kind==='shape')return <ShapeInspector l={l}/>
 if(l.kind==='decor')return <Section title="Предмет">
  <Select label="Вариант предмета" value={String(l.index)}
    options={catalog(l.set).map((_,i)=>[String(i),propName(l.set,i)])}
    onChange={v=>editLayer(item=>{if(item.kind==='decor'){item.index=Number(v);item.set=l.set;item.name=propName(l.set,item.index)}})}/>
 </Section>
 if(l.kind==='stroke')return <Section title="Линия">
  <Row label="Толщина"><NumberField value={l.size} min={.5} max={240} label="Толщина линии" onChange={v=>editLayer(x=>{if(x.kind==='stroke')x.size=v})} suffix="px"/></Row>
  <Row label="Цвет"><Color label="Цвет линии" value={l.color} onChange={v=>editLayer(x=>{if(x.kind==='stroke')x.color=v},'stroke-color')}/></Row>
 </Section>
 return null
}
export function Scope({background=false}:{background?:boolean}={}){
 const s=useEditor(),[start,end]=bounds(s)
 if(currentScene(s).frames.length<2)return null
 return <Select value={background?s.bgScope:s.scope} className="scope" label="Область правок" onChange={v=>ui(background?{bgScope:v as 'scene'|'frame'}:{scope:v as 'scene'|'frame'})}
  options={[[ 'frame',start===end?'Этот кадр':(end-start+1)+' выбрано'],['scene','Вся сцена']]}/>
}
export function Inspector({mobile=false}:{mobile?:boolean}){
 const s=useEditor(),l=s.tool==='background'?undefined:selection(s)
 const key=l?.id||'bg'
 return <aside className={'inspector'+(mobile?' on-phone':'')} aria-label="Свойства слоя">
  <div className="inspect-top">{!mobile&&<h2>Свойства</h2>}{mobile&&<strong>{l?.name||'Фон'}</strong>}
    <Scope background={!l}/>
  </div>
  {l&&<div className="object-head">
   <span title={l.name}>{l.name}</span>
   <div className="side-buttons">
   <Icon icon={l.locked?LockKeyhole:UnlockKeyhole} size={15} active={l.locked} label={l.locked?'Разблокировать слой':'Заблокировать слой'} onClick={()=>editLayer(x=>{x.locked=!l.locked},'',true)}/>
   <Icon icon={Copy} size={15} label="Дублировать слой" onClick={()=>duplicateLayer()}/>
   <Icon icon={Trash2} size={15} label="Удалить слой" disabled={l.locked} onClick={removeLayer}/>
   </div>
  </div>}
  <div className="scroll-content" key={key}>
   {l?<fieldset disabled={l.locked}>
   {l.locked&&<p className="hint locked">Слой защищён от изменений</p>}
   {l.kind==='actor'&&<ReplaceCast actor={l}/>}
   {l.kind==='text'&&<TextInspector l={l}/>}
   <Position key={l.kind==='actor'&&l.dock?'attached':'free'} l={l}/>
   {l.kind==='actor'&&l.rig&&<ArmDepth actor={l} frame={currentFrame(s)}/>}
   {l.kind!=='text'&&<Details l={l}/>}
   <Section title="Слой" initial={l.kind!=='actor'}>
   <Row label="Название"><input aria-label="Название слоя" className="input" value={l.name} maxLength={90} onChange={e=>editLayer(x=>{x.name=e.target.value},'name')}/></Row>
   <Row label="Виден"><Toggle label="Видимость слоя" checked={!l.hidden} onChange={v=>editLayer(x=>{x.hidden=!v})}/></Row>
   <Row label="Плотность"><NumberField value={l.opacity*100} min={0} max={100} label="Непрозрачность" suffix="%" onChange={v=>editLayer(x=>{x.opacity=v/100},'opacity')}/></Row>
   <Range value={l.opacity*100} min={0} max={100} label="Прозрачность слоя" onChange={v=>editLayer(x=>{x.opacity=v/100},'opacity')}/>
   <div className="layer-order">
    {[[-999,MoveDown,'На задний план'],[-1,ArrowDown,'Слой ниже'],[1,ArrowUp,'Слой выше'],[999,MoveUp,'На передний план']].map(([d,C,title])=>
      <Icon key={String(d)} icon={C as typeof MoveDown} label={String(title)} size={16} onClick={()=>moveLayer(l.id,Number(d))}/>)}
   </div></Section>
   </fieldset>:<BackgroundPanel/>}
  </div>
 </aside>
}
