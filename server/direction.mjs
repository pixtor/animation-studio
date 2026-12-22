import {z} from 'zod'
import dictionary from '../src/rig/plan.json' with {type:'json'}
import {askForJSON} from './provider.mjs'
import {HttpError} from './errors.mjs'
import {motionError,preferRevision} from './movement.mjs'
import {activeTracks,lane} from '../src/rig/choreo/motions.mjs'
import {parseBrief} from './plan.mjs'
import {assigned,castOrder,readPerformance} from './acting.mjs'
import {animatorPrompt,directorPrompt,reviewPrompt,actorPrompt} from './prompt.mjs'
import {shotPlan,checkScene} from '../src/rig/choreo/script.mjs'

const options=z.strictObject({
 acting:z.boolean().default(false),free:z.boolean().default(false),variant:z.boolean().default(false),
 quality:z.enum(['pro','flash']).default('pro'),
 fps:z.int().min(1).max(60).default(12),
 mode:z.enum(['scene','continue','pose']).default('scene'),
 format:z.enum(['16:9','4:3','1:1','4:5','9:16','21:9']).default('16:9'),
 summer:z.array(z.enum(['emil','timur'])).max(2).default([]),
 snapshot:z.array(z.strictObject({
   id:z.string().max(64),pose:z.record(z.string(),z.unknown()),
   x:z.number().min(-10).max(10),y:z.number().min(-10).max(10),scale:z.number().min(.01).max(16),
   flip:z.boolean(),angle:z.number().min(-3600).max(3600)
 })).max(Object.keys(dictionary.actors).length).optional(),
 draft:shotPlan.optional()
})
export function parseDirection(input){
 const {provider,cast,location,prompt,...rest}=input
 const brief=parseBrief({provider,cast,location,prompt})
 if(provider!=='deepseek')throw new HttpError(400,'Выберите DeepSeek для постановки.')
 const data=options.safeParse(rest)
 if(!data.success)throw new HttpError(400,'Проверьте параметры кадра.')
 const p=data.data
 if(p.acting&&p.quality!=='pro')throw new HttpError(400,'Отдельные проходы исполнителей доступны в Pro.')
 if(p.mode==='pose'&&cast.length!==1)throw new HttpError(400,'Выберите одного героя для редактирования.')
 if(p.mode!=='scene'&&(!p.snapshot?.length||p.snapshot.length!==cast.length||p.snapshot.some(s=>!cast.includes(s.id))||new Set(p.snapshot.map(s=>s.id)).size!==p.snapshot.length))
  throw new HttpError(400,'Для правки выберите собранного героя в кадре.')
 if(p.mode==='scene'&&p.snapshot)throw new HttpError(400,'Для новой сцены начальная поза не требуется.')
 if(p.variant&&!p.draft)throw new HttpError(400,'Для нового варианта нужна исходная раскадровка.')
 if(p.draft&&checkScene(p.draft,cast))throw new HttpError(400,'Проверьте состав раскадровки.')
 return {...brief,...p}
}
export const proModel='deepseek-v4-pro'
const byRole=b=>[b,...(b.parallel||[])]
function planError(b,p,final){
 const bad=checkScene(p,b.cast)
 if(bad)return bad
 if(b.mode==='pose'&&p.beats.flatMap(byRole).some(s=>s.tracks?.length))return 'В режиме одной позы задай итог через keys с at=1 без дорожек.'
 if(b.mode==='pose'&&(p.beats.length!==1||p.beats[0].action!=='pose'||p.beats[0].text||p.beats[0].camera||p.beats[0].keys?.some(k=>k.place||k.contact)))return 'Нужен один такт pose без текста, камеры и координат кадра.'
 return motionError(b,p,final)
}

export async function makePerformance(input,options={}){
 const b=parseDirection(input)
 const {apiKey,signal,transport,notify=()=>{},pro=proModel}=options
 const fast=b.quality==='flash'
 const model=fast?(options.model||'deepseek-flash'):pro
 const rig=options.rig||await import('./compiled/rig.mjs')
 let prepared
 try{prepared=rig.prepare(b)}catch{throw new HttpError(400,'Не удалось прочитать позу. Проверьте выбранного персонажа.')}
 const stats={model,quality:b.quality,requests:0,input:0,output:0,limit:fast?1:b.acting?b.cast.length+3:4}
 const warnings=[]
 // Rehearse generated motion locally before delivering it or asking for final
 // review. Keep a reversible copy. Previously edited boards are not auto-fixed.
 function testRun(source){
   const trial=rig.polish?.(b,source)
   const adjust=trial?.fixes&&(!b.draft||b.variant)&&!planError(b,trial.plan,true)
   const plan=adjust?trial.plan:source
   const report=rig.inspect(b,plan)
   if(trial&&(!trial.fixes||adjust)){
    report.score+=trial.score
    report.notes=[...new Set([...trial.notes,...report.notes])].slice(0,18)
   }
   report.checked=Math.max(report.poses??0,trial?.poses??0)
   return {plan,report,fixes:adjust?trial.fixes:0,unadjusted:adjust?source:undefined}
 }
 function delivery(run,scoreBefore){
   const {plan,report,fixes,unadjusted}=run
   return {plan,unadjusted,stats:{...stats,scoreBefore,score:report.score,checked:report.checked,fixes},warnings:[...warnings,...report.notes].slice(0,8)}
 }
 let repaired=false
 async function take(stage,system,content,final=true,part){
  while(true){
   signal?.throwIfAborted()
   if(stats.requests>=stats.limit)throw new HttpError(502,'Лимит запросов на одну постановку исчерпан.')
   stats.requests++
   notify({type:'progress',stage,actor:part?.id,stats:{...stats}})
   const {value,input,output}=await askForJSON({apiKey,model,transport,signal,pro:!fast,detailed:true,system,content:JSON.stringify(content)})
   stats.input+=input;stats.output+=output
   const contribution=part?readPerformance(b,part,value):undefined
   const parsed=shotPlan.safeParse(contribution?.plan?clean(contribution.plan):value)
   const issue=contribution?.issue||(parsed.success?planError(b,parsed.data,final):parsed.error.issues.slice(0,12).map(x=>x.path.join('.')+' '+x.message).join(' / '))
   if(!issue){
     const result=parsed.data
     if(b.location)result.location=b.location
     return {...result,cast:b.cast,provider:'deepseek'}
   }
   if(fast||repaired||stage==='review'){
     const overlap=parsed.success?null:parsed.error.issues.find(i=>i.code==='custom'&&i.path.includes('tracks'))
     throw new HttpError(502,'В результате есть недоступные движения. '+(parsed.success?issue:overlap?.message??'Проверьте детали позы.'))
   }
   repaired=true
   content={task:content,previous:value,correction:issue.slice(0,1650),instruction:'Исправь ошибки. Верни целый JSON с правильными значениями, не поясняй.'}
   stage='repair'
  }
 }
 const scene={request:b.prompt,format:b.format,fps:b.fps,summer:b.summer,mode:b.mode,selected:prepared.selected,previous:b.draft}
 if(fast){
   const base={location:b.location,beats:[]}
   const context={...scene,skeleton:rig.describe(b,base)}
   const plan=await take('animate',animatorPrompt(b),context)
   notify({type:'progress',stage:'simulate',stats:{...stats}})
   let check
   try{check=testRun(plan)}
   catch{throw new HttpError(502,'Не удалось разыграть ответ. Уточните движение в описании или выберите проверку Pro.')}
   return delivery(check)
 }
 const outline=await take('direct',directorPrompt(b),scene,false)
 const skeleton=rig.describe(b,outline)
 const context={...scene,script:clean(outline),skeleton}
 let draft
 try{
  if(!b.acting)draft=await take('animate',animatorPrompt(b),context)
  else{
   const order=castOrder(outline),played=[]
   stats.limit=order.length+3
   draft=outline
   for(const id of order){
    signal?.throwIfAborted()
    const todo=assigned(draft,id)
    const taken=draft.beats.flatMap(byRole).filter(r=>played.includes(r.actor)).reduce((count,r)=>count+(r.keys?.length||0),0)
    const reserved=order.slice(played.length+1).reduce((count,i)=>count+assigned(draft,i).length,0)
    const role=rig.roleView(b,draft,id,played)
    const setup={...scene,assigned:todo,keyBudget:320-taken-reserved,script:clean(draft),role}
    draft=await take('act',actorPrompt(b,id),setup,played.length===order.length-1,{id,plan:draft})
    played.push(id)
   }
  }
 }catch(err){
  if(signal?.aborted||planError(b,outline,true))throw err
  let fallback
  try{fallback=testRun(outline)}catch{throw err}
  warnings.push('Сохранил первый вариант. '+describe(err))
  return delivery(fallback)
 }
 notify({type:'progress',stage:'simulate',stats:{...stats}})
 let run
 try{run=testRun(draft);draft=run.plan}
 catch{run={plan:draft,report:{score:1e6,notes:['Проверка позы не пройдена. Упрости сложные сочетания.']}}}
 let evaluation=run.report
 const originalWorks=evaluation.score<1e6
 if(originalWorks)notify({type:'draft',plan:draft,stats:{...stats}})
 const scoreBefore=evaluation.score
 try{
  const improved=await take('review',reviewPrompt(b),{...context,script:clean(draft),rehearsal:evaluation})
  if(!originalWorks||JSON.stringify(clean(improved))!==JSON.stringify(clean(draft))){
   const revised=testRun(improved)
   const preserve=continuity(draft,revised.plan)
   const framingOnly=revised.report.score===evaluation.score&&samePerformance(draft,revised.plan)
   if(preserve&&(framingOnly||preferRevision(evaluation,revised.report))){
    if(run.fixes&&!revised.fixes){revised.fixes=run.fixes;revised.unadjusted=run.unadjusted}
    run=revised
    evaluation=run.report
   }else warnings.push('После сверки сохранил предыдущую постановку с исходными действиями и опорами.')
  }
 }catch(err){
  if(signal?.aborted||!originalWorks)throw err
  warnings.push('Сохранил проверенный вариант без финальных правок. '+describe(err))
 }
 if(evaluation.score>=1e6)throw new HttpError(502,'Движение оказалось недоступным для этого скелета. Уточните позу.')
 return delivery(run,scoreBefore)
}
function describe(err){return err instanceof HttpError?err.message:'Финальная проверка не завершена.'}
function clean(p){return {title:p.title,location:p.location,beats:p.beats}}
// A final camera pass can accompany an unchanged take. Never trade an
// equally rated performance for a different or abbreviated motion.
function samePerformance(before,after){
 const strip=({camera,note,parallel,...role})=>({...role,parallel:parallel?.map(strip)})
 return before.beats.every((b,i)=>{
   const next=after.beats[i]
   if(!next||b.camera&&!next.camera)return false
   return JSON.stringify(strip(b))===JSON.stringify(strip(next))
 })
}
function continuity(before,after){
 if(before.location!==after.location||before.beats.length!==after.beats.length)return false
 return before.beats.every((b,i)=>{
  const updated=after.beats[i]
  return b.seconds===updated.seconds&&byRole(b).every(s=>{
   const u=byRole(updated).find(a=>a.actor===s.actor)
   if(!u||s.action!==u.action||s.text!==u.text||s.prop!==u.prop)return false
   // The reviewer may retime a clip, but cannot quietly drop an actor's
   // second gesture, change hands or replace a sign with a default wave.
   const remaining=activeTracks(u)
   for(const t of activeTracks(s)){
    const index=remaining.findIndex(n=>lane(n)===lane(t)&&n.motion===t.motion&&(n.side??'right')===(t.side??'right'))
    if(index<0)return false
    remaining.splice(index,1)
   }
   const channels=[k=>k.hands?.left?.fingers,k=>k.hands?.right?.fingers,...['ra','la','rl','ll','spine'].map(limb=>k=>k.body?.[limb])]
   return channels.every(use=>{
     const n=s.keys?.filter(use).length||0
     return !n||(u.keys?.filter(use).length||0)>=Math.min(2,n)
   })
  })
 })
}
