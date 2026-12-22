import type {StoryPlan} from '../storyboard'
import type {Actor,Frame,Format} from '../../core/model'
import {formats} from '../../core/model'
import type {CharacterId} from '../types'
import {shotPlan,checkScene} from './script.mjs'
import dict from '../plan.json'
export type DirectionMode='scene'|'continue'|'pose'
export type Report={model:string;quality?:'flash'|'pro';limit?:number;requests:number;input:number;output:number;scoreBefore?:number;score?:number;checked?:number;fixes?:number}
export type ProResult={plan:StoryPlan;unadjusted?:StoryPlan;stats:Report;warnings:string[]}
export type Phase='direct'|'act'|'animate'|'simulate'|'review'|'repair'
export type Progress={stage:Phase;actor?:CharacterId;stats:Report}
// Word boundaries account for Cyrillic names, inflection and ё. A sofa
// (диван) or a pull-up (подтягивание) must never add Иван to the cast.
const names:Record<CharacterId,string>={
 'alpha-andrey':String.raw`альфа[\s-]*андре[йяюем]+`,
 emil:'эмил(?:ь|я|ю|ем|е)',ilya:'иль(?:я|е|ю|и|ёй|ей|ею|ёю)',
 ivan:'иван(?:а|у|ом|е)?',andrey:'андре(?:й|я|ю|ем|е)',
 timur:'тим[еу]р(?:а|у|ом|е)?',koresh:'кореш(?:а|у|ем|ом|е)?',vlad:'влад(?:а|у|ом|е)?',askar:'аскар(?:а|у|ом|е)?'
}
const tokens=(Object.entries(names) as [CharacterId,string][]).map(([id,source])=>
 [id,new RegExp('(?<![\\p{L}\\p{N}_])(?:'+source+')(?![\\p{L}\\p{N}_])','iu')] as const)
export function mentioned(text:string){
 const rest=text.replace(/альфа[\s-]*андре[йяюем]+/giu,s=>' '.repeat(s.length))
 return tokens.map(([id,re])=>({id,at:(id==='andrey'?rest:text).search(re)}))
  .filter(q=>q.at>=0).sort((a,b)=>a.at-b.at).map(q=>q.id)
}
export function knownPlan(value:unknown){
 const p=value as StoryPlan
 if(!p||!Array.isArray(p.cast)||!p.cast.length||p.cast.length>Object.keys(dict.actors).length||
  new Set(p.cast).size!==p.cast.length||!p.cast.every(id=>Object.hasOwn(dict.actors,id)))return
 const parsed=shotPlan.safeParse({title:p.title,location:p.location,beats:p.beats})
 if(parsed.success&&!checkScene(parsed.data,p.cast))
  return {...parsed.data,provider:p.provider==='deepseek'?'deepseek' as const:'local' as const,cast:p.cast}
}

export function bare(plan?:StoryPlan){
 if(plan)return {title:plan.title,location:plan.location,beats:plan.beats}
}
export function frameSummary(frame:Frame,format:Format,cast:CharacterId[],only?:Actor){
 const [w,h]=formats[format]
 const candidates=only?[only]:frame.layers.filter((l):l is Actor=>l.kind==='actor'&&!l.locked&&!l.hidden&&!!l.rig)
 return cast.map(id=>{
  const a=candidates.find(x=>x.character===id)
  if(!a?.rig)throw Error('Для продолжения нужны видимые герои с доступным скелетом.')
  return {id,pose:a.rig,x:a.x/w,y:a.y/h,scale:a.scale,angle:a.angle,flip:a.flip}
 })
}
export async function directScene(body:unknown,signal:AbortSignal,progress:(p:Progress)=>void,saveDraft:(plan:StoryPlan)=>void):Promise<ProResult>{
 const config=body as {acting?:boolean;cast?:unknown[]}
 const budget=config?.acting&&Array.isArray(config.cast)?Math.min(10,config.cast.length+3):4
 const timeout=AbortSignal.timeout((budget*5+1)*60*1000)
 try{
  const response=await fetch('/api/director',{method:'POST',signal:AbortSignal.any([signal,timeout]),headers:{'X-Studio':'1','Content-Type':'application/json'},body:JSON.stringify(body)})
  if(!response.ok){
   const reason=await response.json().catch(()=>({}))
   throw Error(reason.error||'Сервер не смог начать постановку.')
  }
  if(!response.body||!response.headers.get('content-type')?.includes('ndjson'))throw Error('Обновите сервер студии для работы со скелетом.')
  const reader=response.body.pipeThrough(new TextDecoderStream()).getReader()
  let rest=''
  try{
   while(true){
    const {value,done}=await reader.read()
    rest+=value||''
    const lines=rest.split('\n')
    rest=lines.pop()||''
    for(const line of lines){
     if(!line)continue
     const e=JSON.parse(line)
     if(e.type==='progress')progress(e)
     if(e.type==='draft'||e.type==='complete'){
      const plan=knownPlan(e.plan)
      if(!plan)throw Error('Сервер вернул неполные данные. Обновите редактор.')
      saveDraft(plan)
      if(e.type==='complete')return {...e,plan,unadjusted:knownPlan(e.unadjusted)}
     }
     if(e.type==='error')throw Error(e.error)
    }
    if(done)break
   }
  }finally{reader.releaseLock()}
  throw Error('Соединение прервано. Проверьте, осталась ли раскадровка в этой вкладке.')
 }catch(err){
  if(timeout.aborted)throw Error('Сервер слишком долго отвечает. Проверьте сохранённую раскадровку.')
  if(err instanceof TypeError&&!signal.aborted)throw Error('Проверьте соединение со студией. Черновик доступен после этапа анимации.')
  throw err
 }
}

// Swap occupied roles as a pair so simultaneous tracks keep unique performers.
// The original board and dialogue are never mutated.
export function recastPlan(source:StoryPlan,from:CharacterId,to:CharacterId):StoryPlan{
 if(from===to||!source.cast.includes(from))return source
 const swap=(id:CharacterId)=>id===from?to:id===to?from:id
 const plan=structuredClone(source)
 plan.cast=plan.cast.map(swap)
 for(const beat of plan.beats){
  for(const role of [beat,...(beat.parallel??[])]){
    role.actor=swap(role.actor)
    if(role.actor!=='emil'){
      delete role.outfit
      for(const key of role.keys??[])delete key.outfit
    }
  }
 }
 return plan
}
