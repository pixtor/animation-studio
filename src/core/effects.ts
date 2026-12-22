import {catalog} from '../art/vector'
import {clamp,round,formats,layerText,shape,byLocation} from './model'
import type {Caption,Frame,Layer,Project,Point} from './model'
import type {Preset} from './presetList'
import {makeDecor} from './restDay'
import {ease} from './animation'
import type {Easing} from './animation'
import {reframe} from './framing'
import {peekImage} from '../art/resources'

export interface EffectPlan {
 strength:number
 easing:Easing
 color:string
 text:string
 keepText:boolean
}
function position(l:Layer,focus:Point,shift:Point,k:number){
 return {...l,x:round(focus.x+(l.x-focus.x)*k+shift.x),y:round(focus.y+(l.y-focus.y)*k+shift.y),
  scale:clamp(round(l.scale*k),.01,16)}
}
export function camera(doc:Project,f:Frame,id:string,t:number,plan:EffectPlan,target?:Layer):Frame{
 const [w,h]=formats[doc.format],p=ease(t,plan.easing),a=plan.strength/100
 const origin={x:w*.5,y:h*.5},shift={x:0,y:0}
 let factor=1
 if(id==='push'||id==='pull'||id==='portrait'){
  const q=id==='pull'?1-p:p
  factor=1+q*a
  if(target&&id==='portrait'){
   const part=target.kind==='actor'?catalog(target.set)[target.index]:undefined
   const aim=part&&target.kind==='actor'&&target.set!=='press'?part.h*.36*target.scale:0
   // Keep the eye line just above centre and avoid revealing edges of a covered background.
   const x=(w/2-target.x)*factor*q
   const y=((h/2-target.y+aim)*factor-h*.12)*q
   shift.x=clamp(x,-w*(factor-1)*.5,w*(factor-1)*.5)
   shift.y=clamp(y,-h*(factor-1)*.5,h*(factor-1)*.5)
  }
 }else if(id==='pulse'){
  const v=t<.36?ease(t/.36,'out'):1-ease((t-.36)/.64,'smooth')
  factor=1+a*v
 }else if(id==='rumble'){
  const n=Math.sin(Math.PI*t)*a
  factor=1+.13*n
  shift.x=w*.051*n*Math.sin(33*t+.71)
  shift.y=h*.053*n*Math.cos(21*t+.28)
 }else{
  factor=1+a
  if(id==='crane')shift.y=h*(p-.5)*a
  else shift.x=w*(p-.5)*a*(id==='slideRight'?-1:1)
 }
 const image=byLocation.get(f.bg.source)??peekImage(f.bg.source)
 const bg=reframe(f.bg,[w,h],{origin,shift,factor},image)
 return {...f,bg,layers:f.layers.map(l=>{
  if(l.locked||(l.kind==='text'&&plan.keepText))return l
  return position(l,origin,shift,factor)
 })}
}
export function transitionLayer(doc:Project,id:string,t:number,plan:EffectPlan,layerId:string):Layer{
 const [w,h]=formats[doc.format]
 const p=ease(t,plan.easing)
 if(id==='stripe'){
  const swipe=makeDecor('decors',25,doc.format),c=catalog('decors')[25]
  return {...swipe,id:layerId,scale:Math.max((w+4)/c.w,(h+4)/c.h),x:round((p-.5)*w*2.15+w/2)}
 }
 const reveal=id==='fadeIn'?1-p:id==='fadeOut'?p:id==='curtain'?1:1-2*Math.abs(p-.5)
 return {...shape(doc.format,'box'),name:'Переход',id:layerId,color:plan.color,weight:0,round:0,w:w+4,h:h+4,
  opacity:round(clamp(reveal,0,1)),x:id==='curtain'?round((p-.5)*w*2.02+w/2):w/2}
}
export function layerEffect(doc:Project,layer:Layer,id:string,t:number,plan:EffectPlan):Layer{
 const [w,h]=formats[doc.format],p=ease(t,plan.easing),a=plan.strength/100
 const item={...layer}
 switch(id){
  case 'appear':case 'leave':item.opacity=round(item.opacity*(id==='leave'?1-p:p));break
  case 'fly':item.x-=round(w*(1-p)*a);break
  case 'drop':item.y-=round(h*(1-p)*a);break
  case 'jump':item.y-=round(Math.sin(Math.PI*t)*h*.24*a);break
  case 'spin':item.angle+=round(360*p*a);break
  case 'breathe':item.scale=clamp(round(item.scale*(1+Math.sin(Math.PI*t)**2*.14*a)),.01,16);break
  case 'wobble':item.angle+=round(12*Math.sin(4*Math.PI*t)*Math.sin(Math.PI*t)*a);break
 }
 return item
}
export function caption(doc:Project,def:Preset,t:number,plan:EffectPlan,layerId:string):Caption{
 const [,h]=formats[doc.format]
 const id=def.id
 const style=id==='bubble'?'speech':id==='thought'?'thought':id==='chapterTitle'||id==='countdown'?'title':'subtitle'
 const text=layerText(doc.format,style)
 text.id=layerId;text.name=def.title;text.text=plan.text.trim()
 if(!text.text&&id!=='countdown')throw Error('Напишите текст')
 const p=ease(Math.min(1,t*2.5),plan.easing)
 if(id==='type'){
  const chars=Array.from(text.text)
  text.text=chars.slice(0,Math.ceil(chars.length*Math.min(1,t*1.24))).join('')
  text.y=h*.82
 }else if(id==='countdown'){
  text.text=['3','2','1','Старт!'][Math.min(3,Math.floor(t*4))]
  text.y=h*.36
  text.scale=round(1-.24*((t*4)%1))
 }else if(id==='lower'){
  text.y+=round((1-p)*h*.24)
 }else if(id==='chapterTitle'){
  text.scale=.8+p*.2;text.opacity=p;text.y=h*(.25-p*.07)
 }else{
  text.y=h*.27
  text.scale=clamp(round(.36+.64*p+.11*Math.sin(p*Math.PI)),.05,1.12)
  text.opacity=p
 }
 if(style==='speech'||style==='thought')text.back=plan.color
 else text.color=plan.color
 return text
}
