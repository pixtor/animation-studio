import {catalog,getSlots,options} from '../art/vector'
import type {Part} from '../art/vector'
import {clamp,round,actor} from './model'
import type {Actor,Body} from './model'
import {ease,mirrorActor,motionSequence,setPart,stepIndex,transformBody} from './animation'
import type {Preset} from './presetList'

export interface BodyPlan {
 view:string
 mirrored:boolean
 mat:boolean
 strength:number
 mood:string
 yaw:string
}
export const speakingViews=()=>options('head','Поворот').filter(x=>!x.includes('Сзади'))
import {frontTurns as yawOrder} from './animation'
function pose(source:Actor,set:Body,index:number){
 const a={...source,changes:{...source.changes}}
 transformBody(a,set,index)
 return a
}
function facing(a:Actor,yaw:string){
 setPart(a,'head',{values:{Поворот:yaw}})
}
function expression(a:Actor,mood:string){
 delete a.changes.eyes;delete a.changes.brows;delete a.changes.mouth
 setPart(a,'head',{values:{Эмоция:mood}})
}
const gaze=(a:Actor,value:string)=>setPart(a,'eyes',{values:{Взгляд:value}})
const mouth=(a:Actor,value:string)=>setPart(a,'mouth',{values:{Форма:value}})
const turn=(a:Actor,angle:number)=>setPart(a,'head',{angle:round(angle)})
const at=(t:number,values:string[])=>values[clamp(Math.round(t*(values.length-1)),0,values.length-1)]
const ramp=(t:number,start:number,end:number)=>ease(clamp((t-start)/(end-start),0,1),'smooth')
function reaction(a:Actor,id:string,t:number,opts:BodyPlan){
 const strength=opts.strength/100
 const active=Math.sin(t*Math.PI)
 const wave=active*Math.sin(t*4*Math.PI)
 const head=opts.yaw
 const start=Math.max(0,yawOrder.indexOf(head))
 const look=(v:number)=>facing(a,yawOrder[clamp(Math.round(v),0,8)])
 const tilt=a.changes.head?.angle??0
 const mix=(v:number)=>turn(a,tilt+v*strength)
 if(opts.mood)expression(a,opts.mood)
 if(head)facing(a,head)
 if(id==='blink'){
   if(t>.12&&t<.88)gaze(a,t>.35&&t<.65?'Закрыты':'Прикрыты')
 }else if(id==='nod')mix(-3*ramp(t,0,.2)+14*ramp(t,.2,.55)-11*ramp(t,.55,1))
 else if(id==='shake')look(start+wave*2.7*strength)
 else if(id==='look')look((opts.mirrored?1-t:t)*8)
 else if(id==='hear'){
  const dest=opts.mirrored?0:8
  if(t>.04&&t<.8)gaze(a,opts.mirrored?'Влево':'Вправо')
  look(start+(dest-start)*ramp(t,.21,.76))
  if(t>.2&&t<.4)setPart(a,'brows',{values:{Изгиб:'Вверх'}})
  mix(-6*active)
 }else if(id==='scan'){
  gaze(a,at(t,['Прямо','Влево','Влево','Вверх','Вправо','Вправо','Прямо']))
  look(start+2*active*Math.sin((t-.53)*Math.PI*2)*strength)
 }else if(t>.04&&t<.97){
  switch(id){
   case 'smile':expression(a,t<.32||t>.83?'Сдержал смех':'Получилось');mix(4*active);break
   case 'laugh':
    expression(a,t<.17||t>.86?'Сдержал смех':'Рассмеялся')
    if(t>.2&&t<.86)mouth(a,wave<-.2?'Улыбка':'Смех')
    mix(active*(-7+6*Math.cos(6*Math.PI*t)));break
   case 'really':expression(a,t<.27||t>.85?'Ещё один?':'Подозрение');mix(8*active);break
   case 'shock':
    expression(a,t<.24?'Ещё один?':'Вот это да')
    if(t>.18&&t<.35)gaze(a,'Распахнуты')
    if(t>.74)mouth(a,'У')
    mix(-9*ramp(t,.12,.33)+9*ramp(t,.42,1));break
   case 'sigh':expression(a,t<.32?'Усилие':'Выдох');mix(-6*active+15*ramp(t,.3,.76)-15*ramp(t,.8,1));break
   case 'hmm':expression(a,'Ещё один?');gaze(a,t<.2?'Влево':t<.75?'Вверх':'Вправо');mix(-6*active);break
   case 'lost':expression(a,t<.3?'Ну конечно':'Проиграл');gaze(a,t>.7?'Закрыты':'Понуро');mix(10*active);break
   case 'strain':expression(a,t>.77?'Выдох':'Усилие');mix(active*5+wave*1.6);break
   case 'wink':expression(a,t>.45&&t<.69?'Рассмеялся':'Сдержал смех');mix(5*active+wave*3);break
  }
 }
}
function gesture(source:Actor,def:Preset,i:number,t:number,opts:BodyPlan){
 const id=def.id
 const a=pose(source,id==='water'||id==='read'?'actions':'poses',def.index!)
 a.changes={}
 if(opts.mirrored)mirrorActor(a)
 const side=opts.mirrored?'right':'left'
 const hand=(side+'Hand') as Part,arm=(side+'Arm') as Part
 const amount=opts.strength/100,swing=Math.sin(t*Math.PI)
 const bump=(p:Part,angle:number)=>setPart(a,p,{angle:round(angle*amount)})
 const wrist=(v:string)=>setPart(a,hand,{values:{Жест:v}})
 if(id==='wave'||id==='count'||id==='like'){
  if(id==='wave'){
   bump(hand,21*Math.sin(Math.PI*4*t)*swing)
   bump(arm,3*Math.sin(Math.PI*4*t))
  }else if(id==='count'){
   wrist(String(1+Math.floor(i/3)))
   bump(hand,[0,3,-2][i%3])
  }else{
   wrist(i===0||i===def.count-1?'Кулак':'Лайк')
   bump(arm,5*swing)
  }
  bump('head',-4*swing)
  if(t>.32&&t<.43)gaze(a,'Прикрыты')
 }else if(id==='read'||id==='time'){
  bump('head',(id==='time'?10:6)*swing)
  if(t>.15&&t<.86)gaze(a,id==='read'?(opts.mirrored?'Вниз вправо':'Вниз влево'):(opts.mirrored?'Вниз влево':'Вниз вправо'))
  else gaze(a,'Прямо')
  if(t>.28&&t<.7)setPart(a,'brows',{values:{Изгиб:'Одна вверх'}})
  if(t>.8)mouth(a,'Усмешка')
 }else if(id==='water'){
  bump('head',-5*swing)
  if(t>.31&&t<.76)gaze(a,'Закрыты')
 }else if(id==='phone'){
  bump('head',-3*swing)
  mouth(a,at(t,['Покой','А','Л · Т · Д','О','Покой','Улыбка']))
 }else if(id==='hip'){
  bump('head',6*swing);gaze(a,t<.2||t>.82?'Прямо':opts.mirrored?'Вправо':'Влево')
 }else{
  if(id==='come')bump(hand,8*Math.sin(t*Math.PI*4)*swing)
  if(id==='ok'||id==='token')bump(hand,6*swing)
  if(id==='explain'||id==='show'||id==='point')bump(arm,-7*swing)
  bump('head',swing*4)
  if(id==='explain')mouth(a,at(t,['Покой','И · Э','М · Б · П','А','Л · Т · Д','Покой']))
 }
 return a
}
function steps(source:Actor,def:Preset,i:number,t:number,opts:BodyPlan){
 const id=def.id
 const phase=i%8
 const walk=(name:'Бег'|'Ходьба',view:string)=>pose(source,'walk',stepIndex(name,view,phase))
 if(id==='turnRun'||id==='turnWalk'){
  const dir=opts.mirrored?'влево':'вправо',from=opts.mirrored?'вправо':'влево'
  const view=at(t,['Профиль '+from,'¾ '+from,'Анфас','¾ '+dir,'Профиль '+dir])
  const a=walk(id==='turnRun'?'Бег':'Ходьба',view)
  const advance=clamp(t+.095,0,1)
  facing(a,at(opts.mirrored?1-advance:advance,yawOrder))
  return a
 }
 if(id==='sprint')return i<5?pose(source,'rest',35+i):pose(source,'walk',stepIndex('Бег','Профиль влево',(i-5)%8))
 if(id==='brake')return i<8?walk('Бег','¾ влево'):i<=12?pose(source,'rest',i+32):walk('Ходьба','¾ влево')
 if(id==='stepIn'||id==='stepOut'){
  const a=walk('Ходьба',id==='stepIn'?'Анфас':'Сзади')
  const k=.58+.42*(id==='stepIn'?t:1-t)
  a.scale=round(clamp(a.scale*k,.02,12));a.shadow=true
  a.y=round(a.y-(1-k)*50)
  return a
 }
 return walk(id==='run'?'Бег':'Ходьба',opts.view)
}
export function actorFrame(def:Preset,a:Actor,i:number,opts:BodyPlan):Actor{
 const t=i/Math.max(1,def.count-1)
 let result:Actor
 if(def.group==='reaction'){
  result={...a,changes:{...a.changes}}
  reaction(result,def.id,t,opts)
  return result
 }
 if(def.group==='move')result=steps(a,def,i,t,opts)
 else if(def.index!=null&&def.group==='gesture')result=gesture(a,def,i,t,opts)
 else if(def.group==='story')result=pose(a,'rest',def.index!+i)
 else if(def.id==='sidePress')result=pose(a,'sport',[3,4,5,4][i])
 else if(def.id==='lift')result=pose(a,'rest',i<5?i:i<10?25+i:i-5)
 else if(def.motion)result=motionSequence(a,def.motion,opts.view)[i]
 else result={...a,changes:{...a.changes}}
 if(opts.mood)expression(result,opts.mood)
 if(opts.yaw)facing(result,opts.yaw)
 if(def.id==='press')setPart(result,'mat',{hidden:!opts.mat})
 return result
}
export function faceOf(a:Actor){
 const {head}=getSlots(catalog(a.set)[a.index],a.changes)
 return {yaw:head?.values.Поворот||'Анфас',mood:head?.values.Эмоция||'Оценивает'}
}
export function presetAvatar(p:Preset,i:number){
 const sample=actor('16:9','poses',2)
 const opts:BodyPlan={view:'¾ влево',mirrored:false,mat:false,strength:100,mood:'',yaw:p.group==='reaction'?'¾ влево':''}
 if(p.group==='speech'){
  const yaw=p.id==='runLine'?'Профиль влево':p.id==='closeLine'?'Анфас':'¾ влево'
  const mood=p.id==='countLine'?'Усилие':'Получилось'
  return {art:catalog('head')[lookupHead(yaw,mood)],changes:{mouth:{values:{Форма:at((i%8)/7,['А','О','У','И · Э','Покой'])}}}}
 }
 const a=actorFrame(p,sample,i,opts)
 if(p.group==='reaction'){
  const h=faceOf(a)
  return {art:catalog('head')[lookupHead(h.yaw,h.mood)],changes:a.changes,angle:a.changes.head?.angle}
 }
 return {art:catalog(a.set)[a.index],changes:a.changes}
}
function lookupHead(yaw:string,mood:string){
 return Math.max(0,catalog('head').findIndex(c=>c.values.Поворот===yaw&&c.values.Эмоция===mood))
}
