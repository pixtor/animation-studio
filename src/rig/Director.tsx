import {memo,useEffect,useRef,useState} from 'react'
import {ArrowDown,ArrowLeft,ArrowUp,Clapperboard,Cloud,Film,HardDrive,LoaderCircle,Plus,Sparkles,Trash2} from 'lucide-react'
import {Dialog,Icon} from '../ui/Atoms'
import {ActorArt} from '../ui/PuppetArt'
import {LoopPreview} from '../ui/LoopPreview'
import {castActor} from '../core/model'
import type {Scene,Actor,Frame} from '../core/model'
import {addScene,totalFrames,currentScene,currentFrame,modal,read,toast,useEditor,selectedActor,insertFrames,change} from '../core/store'
import {characters,neutral,props} from './index'
import type {CharacterId} from './index'
import {api,describe} from './api'
import type {ServiceState} from './api'
import {buildScene,atOnce} from './storyboard'
import type {StoryPlan} from './storyboard'
import {localPlan} from './local-plan.mjs'
import {places} from './catalog'
import dict from './plan.json'
import './director.css'
import {PreviewPose} from './choreo/KeyInput'
import {frameKeys} from './choreo/pose'
import {StageBeat} from './choreo/TrackEditor'
import {bare,directScene,frameSummary,knownPlan,mentioned,recastPlan} from './choreo/client'
import type {DirectionMode,Progress,ProResult} from './choreo/client'
import {timing} from './choreo/script.mjs'
import {JobStatus,JobSummary,SkeletonToggle} from './choreo/Review'
import {skeleton} from './choreo/previewSkeleton'
import {PoseCheck} from './choreo/PoseCheck'
import {duet} from './choreo/duet'
import {greeting,pairedSigns,pairedGreeting} from './choreo/localMotion.mjs'
import './choreo/staging.css'

const demos:{name:string;prompt:string;cast:CharacterId[];summer?:CharacterId[]}[]=[
 {name:'После пробежки',cast:['emil'],prompt:'Эмиль бежит по парку, останавливается и машет. «Всё, сегодня отдыхаю!» Затем смеётся.'},
 {name:'У моря',cast:['timur','emil'],summer:['timur','emil'],prompt:'На пляже Тимур держит кокос и говорит «Твой лёд ещё не растаял?» Эмиль показывает стакан и кивает.'},
 {name:'На скамейке',cast:['ilya','ivan'],prompt:'Илья садится на скамейку. Иван машет ему. Илья говорит «Присаживайся!» Иван садится и смеётся.'},
 {name:'Репетиция',cast:['andrey','vlad','alpha-andrey'],prompt:'Андрей берёт синтезатор. Влад держит микрофон и говорит «Проверка звука!» Альфа-Андрей показывает лайк.'}
]
function currentCast(){
 const set=new Set<CharacterId>()
 for(const l of currentFrame(read()).layers)if(l.kind==='actor'&&!l.hidden)set.add(l.character)
 return set.size?[...set]:['emil' as CharacterId]
}
const Portrait=memo(function Portrait({id,summer}:{id:CharacterId;summer:boolean}){
 const rig=neutral(id,1)
 if(summer)rig.outfit='resort'
 return <ActorArt actor={castActor('1:1',id,rig)}/>
})
type Where=StoryPlan['location']|''
function LocationSelect({value,choose,auto}:{value:Where;choose:(v:Where)=>void;auto?:boolean}){
 return <select value={value} aria-label="Локация сценария" onChange={e=>choose(e.target.value as Where)}>
  {auto&&<option value="">По сценарию</option>}
  {Object.entries(dict.locations).map(([id,name])=><option key={id} value={id}>{name}</option>)}
 </select>
}
export function Director(){
 const {format,fps,media}=useEditor(s=>s.doc)
 const [cast,setCast]=useState(currentCast)
 const [summer,wear]=useState<CharacterId[]>([])
 const [plot,write]=useState('')
 const [location,setLocation]=useState<Where>('')
 const [plan,edit]=useState<StoryPlan>()
 const draftKey='slonyata.plan.v1.'+read().doc.id
 const [previous,saveDraft]=useState<StoryPlan|undefined>(()=>{
  try{return knownPlan(JSON.parse(sessionStorage.getItem(draftKey)||'null'))}catch{return}
 })
 const [method,choose]=useState<'local'|'flash'|'pro'>('local')
 const provider=method==='local'?'local':'deepseek'
 const pro=method==='pro'
 const [target,focus]=useState<DirectionMode>('scene')
 const mode=provider==='deepseek'?target:'scene'
 const original=useEditor(currentScene).story
 const initial=useEditor(currentFrame)
 const picked=useEditor(selectedActor)
 const candidates=initial.layers.filter((l):l is Actor=>l.kind==='actor'&&!l.hidden&&!l.locked&&!!l.rig)
 const chosen=picked?.rig&&!picked.locked&&!picked.hidden?picked:candidates[0]
 const participants=mode==='pose'&&chosen?[chosen.character]:mode==='continue'?[...new Set(candidates.map(a=>a.character))]:cast
 const [progress,setProgress]=useState<Progress>()
 const [outcome,setOutcome]=useState<ProResult>()
 const [instructions,refine]=useState<StoryPlan>()
 const [free,freeMotion]=useState(false)
 const [acting,playRoles]=useState(false)
 const [variant,another]=useState(false)
 const [alternate,compare]=useState<{plan:StoryPlan;result?:ProResult;first:boolean;fix?:boolean;summer:CharacterId[];subtitles:boolean}>()
 const [guidance,setGuidance]=useState<string[]>([])
 const manual=useRef(false)
 const from=useRef<Frame|undefined>(undefined)
 const [active,openBeat]=useState(0)
 const shots=useRef<Array<{frame:number;t:number}[]>>([])
 const cutList=useRef<HTMLElement>(null)
 function markPlaying(frame:number){
  const at=shots.current[active]?.find(sample=>sample.frame===frame)?.t
  cutList.current?.style.setProperty('--mt-play',at===undefined?'-4px':at*100+'%')
 }
 const [jump,seek]=useState<{index:number}>()
 const targetKey=useRef<{beat:number;at:number;actor?:CharacterId}|undefined>(undefined)
 function visibleFrame(beat:number,at:number,actor?:CharacterId){
   const rows=shots.current[beat]
   if(!rows?.length)return
   const entry=plan?.beats[beat]
   const keys=actor&&entry?atOnce(entry).find(r=>r.actor===actor)?.keys:undefined
   const index=keys?.findIndex(k=>k.at===at)??-1
   const time=index<0?at:frameKeys(keys,rows.length)?.[index].at??at
   return rows[Math.round(time*(rows.length-1))]?.frame
 }
 function posed(id:CharacterId,at:number){
   const idx=visibleFrame(active,at,id)
   if(idx==null)return
   const a=scene?.frames[idx]?.layers.find(l=>l.kind==='actor'&&l.character===id&&!l.hidden&&!l.locked)
   return a?.kind==='actor'?a.rig:undefined
 }
 function selectKey(beat:number,at:number,actor?:CharacterId){
   targetKey.current={beat,at,actor}
   const index=visibleFrame(beat,at,actor)
   if(index!==undefined)seek({index})
 }
 const [subtitles,caption]=useState(true)
 const [bones,showBones]=useState(false)
 const [available,setAvailable]=useState<boolean>()
 const [busy,wait]=useState(false)
 const [error,warn]=useState('')
 const [scene,setScene]=useState<Scene>()
 const [invalid,report]=useState('')
 const [pending,prepare]=useState(false)
 const flight=useRef<AbortController|null>(null)
 const top=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const ctrl=new AbortController()
  api<ServiceState>('status','GET',undefined,ctrl.signal).then(status=>setAvailable(status.deepseek)).catch(()=>{if(!ctrl.signal.aborted)setAvailable(false)})
  return ()=>{ctrl.abort();flight.current?.abort()}
 },[])
 useEffect(()=>{
   if(!plan)return
   prepare(true)
   const task=window.setTimeout(()=>{
    try{
     if(plan.beats.flatMap(atOnce).some(b=>b.action==='speak'&&!b.text?.trim()))throw Error('Введите текст реплики.')
     const notes:string[]=[]
     const indices=plan.beats.map(()=>[] as {frame:number;t:number}[])
     const next=buildScene(plan,{format,fps,summer,subtitles,start:from.current,notes,
      inspect:({beat,frame,t})=>indices[beat].push({frame,t})})
     shots.current=indices
     if(targetKey.current)selectKey(targetKey.current.beat,targetKey.current.at,targetKey.current.actor)
     setGuidance([...new Set(notes)])
     if(mode!=='pose'&&next.frames.length+totalFrames(read().doc)>5000)throw Error('После вставки будет больше 5 000 кадров. Сократите сцену.')
     saveDraft(plan)
     try{sessionStorage.setItem(draftKey,JSON.stringify(plan))}catch{/* the preview remains available in memory */}
     setScene(next);report('')
    }catch(e){setScene(undefined);report(describe(e))}
    finally{prepare(false)}
   },90)
   return ()=>window.clearTimeout(task)
 },[plan,format,fps,summer,subtitles,mode])
 function loadBoard(next:StoryPlan,costumes:CharacterId[]=[],cc=true){
  focus('scene');refine(undefined);another(false);compare(undefined);warn('');write('');from.current=undefined
  setOutcome(undefined);setCast(next.cast);setLocation(next.location);wear(costumes);caption(cc);go(next)
 }
 function recast(from:CharacterId,to:CharacterId){
  if(!plan||from===to||mode!=='scene')return
  const p=recastPlan(plan,from,to)
  wear(summer.map(id=>id===from?to:id===to?from:id).filter(id=>id==='timur'||id==='emil'))
  setCast(p.cast);edit(p)
 }
 function loadPair(example:'signs'|'highFive'){
  const pair:CharacterId[]=cast.length>1?cast.slice(0,2):[cast[0],cast[0]==='ilya'?'emil':'ilya']
  const board=example==='signs'?pairedSigns(pair,location||undefined):pairedGreeting(pair,example,location||undefined)
  loadBoard({provider:'local',cast:pair,...board},summer.filter(id=>pair.includes(id)))
 }
 function toggle(id:CharacterId){
  manual.current=true
  if(cast.includes(id)){if(cast.length>1)setCast(cast.filter(k=>k!==id));return}
  if(cast.length<characters.length)setCast([...cast,id])
 }
 function go(p?:StoryPlan){
  edit(p);openBeat(0);setScene(undefined);report('');targetKey.current=undefined;seek(undefined);shots.current=[]
  top.current?.scrollTo(0,0);top.current?.closest('dialog')?.scrollTo(0,0)
 }

 function chooseMethod(value:'local'|'pro'|'flash'){
   choose(value);warn('');setOutcome(undefined)
   if(value==='local'){focus('scene');another(false);refine(undefined);compare(undefined)}
 }
 function revise(changeMotion:boolean){
   if(!plan)return
   if(!changeMotion||method==='local')choose('pro')
   another(changeMotion)
   compare({plan,result:outcome,first:true,summer,subtitles})
   refine(plan);setCast(plan.cast);setLocation(plan.location)
   write(changeMotion?(plot.trim()||'Придумай другие движения для этой сцены. Сохрани героев, предметы и реплики.'):'')
   warn('');go()
 }
 function toggleTake(){
   if(!plan||!alternate)return
   compare({plan,result:outcome,first:!alternate.first,fix:alternate.fix,summer,subtitles})
   setOutcome(alternate.result);warn('')
   setCast(alternate.plan.cast);setLocation(alternate.plan.location)
   wear(alternate.summer);caption(alternate.subtitles)
   go(alternate.plan)
 }
 function type(text:string){
  write(text)
  const named=mentioned(text)
  if(!manual.current&&named.length&&mode==='scene'&&!instructions)setCast(named)
 }
 async function assemble(){
   const prompt=plot.trim()
   if(!prompt||busy||!participants.length)return
   warn('');wait(true);setProgress(undefined);setOutcome(undefined)
   if(!instructions)compare(undefined)
   const ctrl=new AbortController()
   flight.current=ctrl
   const sceneSource=mode==='scene'?undefined:
    mode==='pose'&&chosen?{...initial,layers:initial.layers.map(l=>
     l.kind==='actor'&&l.character===chosen.character&&l.id!==chosen.id?{...l,locked:true}:l)}:initial
   const source=sceneSource?.bg.source
   const input={provider,prompt,cast:participants,location:sceneSource?(source&&Object.hasOwn(dict.locations,source)?source:undefined):location||undefined}
   let draft:StoryPlan|undefined
   try{
    from.current=sceneSource
    if(provider==='deepseek'){
     const result=await directScene({...input,quality:method,mode,free,acting:pro&&acting,variant:variant&&!!instructions,format,fps,summer:summer.filter(id=>participants.includes(id)),draft:bare(instructions),
       snapshot:sceneSource?frameSummary(sceneSource,format,participants,mode==='pose'?chosen:undefined):undefined},ctrl.signal,setProgress,d=>{
        draft=d;saveDraft(d)
        try{sessionStorage.setItem(draftKey,JSON.stringify(d))}catch{/* optional restore */}
       })
     if(!ctrl.signal.aborted){
       if(!instructions&&result.unadjusted)compare({plan:result.unadjusted,fix:true,first:true,summer,subtitles})
       setOutcome(result);go(result.plan)
     }
    }else{
     const p:StoryPlan={provider,cast,...localPlan({prompt,cast,location:location||undefined})}
     const preset=demos.find(x=>x.prompt===prompt)
     if(preset)p.title=preset.name
     if(!ctrl.signal.aborted)go(p)
    }
   }catch(e){
     if(draft){go(draft);warn('Открыт черновик до финальной проверки.')}
     else if(!ctrl.signal.aborted)warn(describe(e))
   }finally{flight.current=null;wait(false);setProgress(undefined)}
 }
 function insert(){
   if(!scene||!plan)return
   if(mode==='pose'&&chosen){
    const actor=scene.frames.at(-1)?.layers.find(a=>a.id===chosen.id)
    if(actor?.kind!=='actor'||!actor.rig)return
    const {s,i}=read()
    change(doc=>{
      const a=doc.scenes[s].frames[i].layers.find(l=>l.id===actor.id)
      if(a?.kind==='actor'){a.rig=actor.rig;delete a.motion;a.dock=actor.dock}
    },{modal:null,layer:chosen.id,tool:'joints'})
    toast('Поза применена. Изменение можно отменить.')
   }else if(mode==='continue'){
    insertFrames(scene.frames,0,read().i+1,{modal:null,sheet:null,tool:'joints'})
    toast('Добавлены кадры после текущего.')
   }else{
    addScene(scene,scene.frames[0].layers.find(x=>x.kind==='actor')?.id)
    toast('Сцена добавлена. Все кадры можно редактировать.')
   }
 }
 const steps=plan?.beats??[]
 function move(i:number,to:number){
  if(!plan||to<0||to>=steps.length)return
  const list=steps.slice()
  list.splice(to,0,list.splice(i,1)[0])
  edit({...plan,beats:list});openBeat(to)
 }
 const title=plan?'Раскадровка':'Сцена по описанию'
 const close=()=>modal(null)
 const missingSeat=plan&&steps.flatMap(atOnce).some(b=>b.action==='sit')&&!places[plan.location].points.some(p=>p.type==='seat')
 return <Dialog title={title} className={'studio-director'+(plan?' planned':'')} close={close}>
  <div ref={top} className="modal-body">
   {!plan?<fieldset disabled={busy} className="story-form">
    <div className="story-method">
     <button aria-pressed={method==='local'} onClick={()=>chooseMethod('local')}><HardDrive size={16}/>Локально</button>
     <button aria-pressed={method==='flash'} disabled={!available} onClick={()=>chooseMethod('flash')}><Cloud size={16}/>Flash</button>
     <button aria-pressed={pro} disabled={!available} onClick={()=>chooseMethod('pro')}><Sparkles size={16}/>DeepSeek Pro</button>
    </div>
    {provider==='deepseek'?<div className="story-purpose">
     <strong>Постановка на скелете</strong>
     {pro&&<div className="story-free">
      <label><input type="checkbox" checked={acting} onChange={e=>playRoles(e.target.checked)}/>Разыграть по ролям</label>
      {acting&&<small>Каждый герой получает свою позу, опоры и движения партнёра. В конце Pro проверяет их вместе.</small>}
     </div>}
     <p>{pro?acting?
      'План, отдельный проход для каждого исполнителя и проверка. До '+(participants.length+3)+' платных запросов с учётом возможного исправления.':
      'План, ключи суставов и проверка поз. Обычно три платных запроса. Для исправления ответа возможен четвёртый.':'Сцена и ключи суставов за один платный запрос. Студия проверит позы локально.'}</p>
     <label>Что сделать<select value={mode} onChange={e=>{focus(e.target.value as DirectionMode);refine(undefined);another(false);compare(undefined)}}>
       <option value="scene">Создать сцену</option>
       <option value="continue" disabled={!candidates.length}>Продолжить текущий кадр</option>
       <option value="pose" disabled={!chosen}>Изменить позу{chosen?' · '+dict.actors[chosen.character]:''}</option>
     </select></label>
     {mode!=='pose'&&<div className="story-free">
      <label><input type="checkbox" checked={free} onChange={e=>freeMotion(e.target.checked)}/>Без готовых движений</label>
      {free&&<small>Только ключи скелета. Для бега и упражнений с опорой на пол или перекладину точнее готовые циклы.</small>}
     </div>}
     <small>При отправке DeepSeek получит текст, имена выбранных героев, доступные движения и предметы, координаты точек фона и суставов{mode!=='scene'?', включая выбранные позы':''}{instructions?', а также текущую раскадровку':''}. Изображения и файлы остаются на устройстве.</small>
    </div>:<p>Локальный разбор работает без API. Заключите реплики в кавычки «…». В каждом такте можно настроить движения и ключи вручную.</p>}
    {available===false&&<small>DeepSeek недоступен. Проверьте запуск сервера и наличие DEEPSEEK_API_KEY в .env.local.</small>}
    {instructions&&<div className="story-message">{variant?'Новый вариант сцены':'Правки к сцене'} «{instructions.title}» <button type="button" onClick={()=>{refine(undefined);another(false);compare(undefined)}}>Начать заново</button></div>}
    <label className="story-plot">{instructions?(variant?'Задача для другого варианта':'Что изменить'):mode==='pose'?'Опишите позу':'Что происходит'}<textarea autoFocus maxLength={8000} value={plot} placeholder={pro?'Эмиль и Илья стоят лицом друг к другу и показывают руками разные знаки. Илья отвечает с задержкой.':demos[0].prompt} onChange={e=>type(e.target.value)} onKeyDown={e=>{if(method==='local'&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();void assemble()}}}/></label>
    {busy&&<JobStatus value={progress}/>}
    {!busy&&original&&<button type="button" className="duet-preview" onClick={()=>loadBoard(original.plan,original.summer,original.subtitles)}>
       <span><Film size={16}/>Исходная раскадровка</span><small>«{original.plan.title}» · Открыть как копию</small>
     </button>}
    {!busy&&previous&&(!original||JSON.stringify(original.plan)!==JSON.stringify(previous))&&<button type="button" className="ghost story-previous" onClick={()=>loadBoard(previous)}>Вернуться к раскадровке «{previous.title}»</button>}
    {mode==='scene'&&!instructions&&<>
     <button type="button" className="duet-preview" onClick={()=>loadBoard({provider:'local',cast:[cast[0]],...greeting(cast[0],location||undefined)},summer.filter(id=>id===cast[0]))}>
       <span><Film size={16}/>Приветствие на ходу</span><small>{dict.actors[cast[0]]} · 6 дорожек · Без API</small>
     </button>
     <button type="button" className="duet-preview" onClick={()=>loadPair('signs')}>
       <span><Film size={16}/>Игра жестами</span><small>Два героя · 10 дорожек · Без API</small>
     </button>
     <button type="button" className="duet-preview" onClick={()=>loadPair('highFive')}>
       <span><Film size={16}/>Дай пять!</span><small>Два героя · 8 дорожек · Без API</small>
     </button>
     <button type="button" className="duet-preview" onClick={()=>loadBoard(duet(format))}>
       <span><Sparkles size={16}/>Игра пальцами</span><small>Эмиль и Илья · 18 ключей · Открыть без API</small>
     </button>
     <div className="story-suggestions">{demos.map(ex=><button key={ex.name} onClick={()=>{manual.current=false;write(ex.prompt);setCast(ex.cast);wear(ex.summer??[]);setLocation(ex.name==='Репетиция'?'show-stage':'');warn('')}}>{ex.name}</button>)}</div>
    </>}
    <div className="story-casting"><strong>В кадре</strong>
     {mode==='scene'&&!instructions&&<button type="button" className="ghost" onClick={()=>{manual.current=true;setCast(cast.length===characters.length?[cast[0]]:characters.map(c=>c.id))}}>{cast.length===characters.length?'Оставить одного':'Выбрать всех'}</button>}
     <small>{participants.length} из {characters.length}</small></div>
    <div className="story-cast">{characters.map(({id,name})=><button key={id} aria-label={name} title={name} aria-pressed={participants.includes(id)} disabled={mode!=='scene'||!!instructions} onClick={()=>toggle(id)}>
     <span><Portrait id={id} summer={summer.includes(id)}/></span>{name}
    </button>)}</div>
    {mode==='scene'&&participants.some(id=>id==='emil'||id==='timur')&&<div className="story-options">
     {participants.map(id=>(id==='emil'||id==='timur')&&<label key={id}><input type="checkbox" checked={summer.includes(id)} onChange={()=>wear(summer.includes(id)?summer.filter(k=>k!==id):[...summer,id])}/>{dict.actors[id]} в летнем образе</label>)}
    </div>}
    {mode==='scene'&&<label className="story-loc">Локация<LocationSelect value={location} auto choose={setLocation}/></label>}
    {error&&<div className="story-error" role="alert">{error}</div>}
   </fieldset>:<div className="story-review">
    <section className="story-monitor">
     <label>Название сцены<input maxLength={90} value={plan.title} onChange={e=>edit({...plan,title:e.target.value})}/></label>
     {mode==='scene'&&<LocationSelect value={plan.location} choose={location=>{if(location)edit({...plan,location})}}/>}
     {scene?<LoopPreview onFrame={markPlaying} jump={jump} overlay={bones?skeleton:undefined} extra={<SkeletonToggle checked={bones} change={showBones}/>} frames={scene.frames} fps={fps} media={media} format={format} label="Предпросмотр сценария"/>:!invalid?<div className="story-wait"><LoaderCircle className="spin"/>Собираю кадры…</div>:null}
     <JobSummary result={outcome} plan={plan} notes={guidance}/>
     {error&&<div className="story-error" role="alert">{error}</div>}
     {mode==='scene'&&<details className="story-roll"><summary>Заменить героя во всей сцене</summary>
      <small>Движения, реплики и ключи останутся у роли. Если герой уже в сцене, герои поменяются ролями.</small>
      <div>{plan.cast.map((id,i)=><label key={i}>Роль {i+1}<select aria-label={'Роль '+(i+1)} value={id} onChange={e=>recast(id,e.target.value as CharacterId)}>
       {characters.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
      </select></label>)}</div>
     </details>}
     {available&&<div className="take-tools">
      <button type="button" className="ghost story-refine" onClick={()=>revise(false)}><Sparkles size={15}/>Уточнить через Pro</button>
      {mode==='scene'&&<button type="button" className="ghost story-refine" onClick={()=>revise(true)}>Другой вариант</button>}
     </div>}
     {alternate&&alternate.plan!==plan&&<button type="button" className="ghost story-compare" onClick={toggleTake}>
      {alternate.fix?(alternate.first?'Показать без правок':'Вернуть правки'):(alternate.first?'Показать первый вариант':'Показать новый вариант')}</button>}
     {!!scene&&!invalid&&steps.some(b=>atOnce(b).some(r=>r.keys?.length))&&
      <PoseCheck plan={plan} format={format} fps={fps} summer={summer} start={from.current}
       apply={result=>{compare({plan,result:outcome,first:true,fix:true,summer,subtitles});setOutcome(undefined);go(result.plan)}}
       select={issue=>{openBeat(issue.beat);showBones(true);targetKey.current={beat:issue.beat,at:issue.at};seek({index:issue.frame})}}/>}
     {mode==='scene'&&missingSeat&&<div className="story-message">На этом фоне нет места для посадки. <button onClick={()=>edit({...plan,location:'park-bench'})}>Выбрать скамейку</button></div>}
     {invalid&&<div className="story-error" role="alert">{invalid}</div>}
     {steps.flatMap(atOnce).some(s=>s.text)&&<div className="story-options"><label><input type="checkbox" checked={subtitles} onChange={e=>caption(e.target.checked)}/>Показывать субтитры</label><small>Движения губ без озвучки</small></div>}
    </section>
    <section ref={cutList} className="story-cuts">
     <div className="story-casting"><strong>Порядок действий</strong><small>{steps.reduce((t,b)=>t+b.seconds,0).toFixed(2)} с / {timing.maxSeconds} с</small></div>
     {steps.map((beat,i)=><div key={i} className={'story-step'+(i===active?' open':'')}>
      <div className="story-summary">
       <button aria-expanded={i===active} onClick={()=>{if(i!==active)selectKey(i,0);openBeat(i===active?-1:i)}}><b>{String(i+1).padStart(2,'0')}</b><span>{dict.actors[beat.actor]} · {beat.action==='hold'?props[beat.prop??3]:dict.actions[beat.action]}{!!beat.parallel?.length&&' + '+beat.parallel.length}</span><small>{beat.seconds} с</small></button>
       <Icon icon={ArrowUp} label="Выше" onClick={()=>move(i,i-1)} disabled={!i}/>
       <Icon icon={ArrowDown} label="Ниже" onClick={()=>move(i,i+1)} disabled={i===steps.length-1}/>
       <Icon icon={Trash2} label="Убрать действие" disabled={steps.length===1} onClick={()=>{edit({...plan,beats:steps.filter((_,j)=>i!==j)});openBeat(Math.min(i,steps.length-2))}}/>
      </div>
      {active===i&&<PreviewPose.Provider value={posed}><StageBeat jump={(at,id)=>selectKey(i,at,id)} key={i+'-'+beat.actor} locked={mode==='pose'} location={plan.location} beat={beat} cast={plan.cast} update={patch=>edit({...plan,beats:steps.map((b,j)=>j===i?{...b,...patch}:b)})}/></PreviewPose.Provider>}
     </div>)}
     {mode!=='pose'&&steps.length<timing.maxSteps&&<button className="wide-btn" onClick={()=>{edit({...plan,beats:[...steps,{actor:steps.at(-1)!.actor,action:'idle',seconds:1}]});openBeat(steps.length)}}><Plus size={16}/>Добавить действие</button>}
    </section>
   </div>}
  </div>
  <footer>
   {plan?<><button className="ghost" onClick={()=>go()}><ArrowLeft size={16}/>К описанию</button>
    <button className="primary" disabled={!scene||pending||!!invalid} onClick={insert}><Film size={16}/>{mode==='pose'?'Применить позу':(mode==='continue'?'Добавить кадры':'Добавить сцену')+(scene?' · '+scene.frames.length:'')}</button></>:busy?
    <button className="ghost" onClick={()=>flight.current?.abort()}>Остановить</button>:<button className="ghost" onClick={close}>Отмена</button>}
   {!plan&&<button className="primary" disabled={!plot.trim()||busy||!participants.length} onClick={assemble}>
    {busy?<LoaderCircle className="spin" size={16}/>:provider==='deepseek'?<Sparkles size={16}/>:<Clapperboard size={16}/>}
    {busy?'Собираю…':pro?'Поставить с Pro':provider==='deepseek'?'Отправить в DeepSeek':'Собрать сцену'}
   </button>}
  </footer>
 </Dialog>
}
