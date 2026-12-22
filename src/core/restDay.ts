/** Ordinary, editable timeline data. There is no movie-specific playback code. */
import {catalog} from '../art/vector'
import type {Changes} from '../art/vector'
import {actor,base,clamp,frame,layerText,makeBackground,project,round,shape,uid} from './model'
import type {Actor,Background,Body,Decor,Layer,Scene} from './model'
import {ease} from './animation'
import {replaceRole} from './puppets'

const fps=12
const format='9:16'
const inscriptions:[number,number,string,number?][]=[
 [1.32,2.88,'Меня Эмиль зовут.'],[3.02,4,'Сегодня у меня…'],[6.1,7.24,'Я с утра вышел,',175],
 [7.28,8.95,'ну так, чисто\nноги размять.',206],[16.08,16.98,'Чё там?'],[17.17,18.05,'А, десятка.',163],
 [18.78,20.44,'В одну сторону.',163],[23.03,24,'Я в зал вообще'],[24,25.09,'за водой зашёл.'],
 [27.85,29.03,'Ну а пока она\nнабирается…'],[31.57,32.45,'Восемь…',163],[33.05,33.96,'Девять…'],
 [35.03,35.88,'Последний.',157],[38.15,39.36,'Ещё один последний.',169],
 [42.02,43.89,'Всё. На сегодня хватит.'],[49.1,49.94,'Раз…',145],[50.91,51.9,'Два…',145],
 [55.06,56.06,'Да подожди ты, бля,'],[56.14,57.03,'у меня подход!'],[58.94,59.95,'Три…']
]
export const decorNames=['Бутылка со шкалой','Капля','Кулер с бутылкой','Ставит бутылку','Капля крупно','Турник','Коврик','Пакет с морковью','Пакет с пореем','Хват пакета','Кисть с бутылкой','Ослабляет хват','Отпускает бутылку','Убирает пальцы','Раскрытая ладонь','Рука с часами','Готовность','Старт','Осталось 10 м','Десять километров','Касание кнопки','Отсечка','Эмиль · титр','День отдыха · титр','Слонята · титр','Переход','Дорожка в профиль']
const baseNames=['Пустой кулер','Часы без показаний']
export function propName(set:Decor['set'],index:number){
 return (set==='bases'?baseNames:decorNames)[index]||'Предмет'
}
export function makeDecor(set:Decor['set'],index:number,fmt:Parameters<typeof base>[1]):Decor{
 return {...base(propName(set,index),fmt),kind:'decor',index,set}
}
const sequence=<T,>(v:number,arr:T[])=>arr[Math.floor(clamp(v,0,.99999)*arr.length)]
const at=(t:number,a:number,b:number)=>clamp((t-a)/(b-a),0,1)
const soft=(t:number,a:number,b:number)=>ease(at(t,a,b),'smooth')
const turns=['Покой','А','Л · Т · Д','И · Э','М · Б · П','О','У','И · Э','С · З · Ц','А','Покой']
const blink=[2.92,4.65,7.55,11.44,13.93,15.46,18.41,19.86,23.71,27.28,29.12,31.7,34.8,37.14,42.84,45.55,47.73,50.7,54.4,57.6,59.37]
function expression(t:number,speak:boolean,mood?:string,look?:string,angle=0):Changes{
 const result:Changes={}
 if(mood||angle)result.head={...(mood?{values:{Эмоция:mood}}:{}),angle:round(angle)}
 if(look)result.eyes={values:{Взгляд:look}}
 for(const b of blink){
  const delta=Math.abs(b-t)
  if(delta<.113)result.eyes={values:{Взгляд:delta<.049?'Закрыты':'Прикрыты'}}
 }
 if(speak)result.mouth={values:{Форма:turns[Math.floor(t*8)%turns.length]}}
 return result
}
function subtitle(text:string,y=1583){
 return {...layerText(format,'text'),name:'Реплика',id:'line',text,y,width:950,size:64,color:'#fffdf7',back:'#191729',style:'title' as const,font:'Inter' as const}
}
function headline(text:string,p:number,y:number){
 const w=text==='ЭМИЛЬ'?805:865
 const title={...layerText(format,'title'),id:'title',name:'Заголовок',text,x:540,y:y+(1-p)*-210,size:text==='ЭМИЛЬ'?209:158,
  angle:-4,width:1060,scale:.82+.18*p,color:'#fff7db',back:'#111528'}
 return [title,{...shape(format,'box'),id:'stripe',name:'Подчёркивание',color:'#ff861a',outline:'#111528',weight:8,round:0,w:w*p+2,h:17,x:535,y:title.y+(text==='ЭМИЛЬ'?118:95),angle:-4}]
}
function restBadge(t:number){
 const a=soft(t,3.98,4.25),x=1159-621*a,y=1463
 return [{...shape(format,'box'),id:'badge',name:'Плашка',x,y,w:884,h:172,angle:-5,weight:14,round:3,color:'#ff8212',outline:'#15182b'},
 {...layerText(format,'text'),name:'Название',text:'ДЕНЬ ОТДЫХА',id:'name',x,y,size:91,width:900,angle:-5,color:'#14152b',back:'#14152b',font:'Manrope' as const}]
}

function shot(time:number,span:number){
 const t=time/fps
 const words=inscriptions.find(([a,b])=>t>=a&&t<b)
 let backdrop:Background=makeBackground('park-track')
 const layers:Layer[]=[]
 function back(id:string,zoom=1,x=.5,y=.5){
   backdrop={...makeBackground(id),zoom:round(zoom),x:round(x),y:round(y)}
 }
 function emil(id:number,x:number,y:number,k:number,mood?:string,look?:string,angle=0,set:Body='rest',shadow=true){
   const a:Actor={...actor(format,set,id),id:'emil',x:round(x),y:round(y),scale:round(k),shadow,changes:expression(t,!!words,mood,look,angle)}
   layers.push(a);return a
 }
 function prop(i:number,x:number,y:number,k=1,angle=0,id='decor'+i,set:Decor['set']='decors'){
  const p={...makeDecor(set,i,format),id,x:round(x),y:round(y),angle:round(angle),scale:round(k)}
  layers.push(p)
  return p
 }
 function watch(second:boolean){
  back(second?'park-bench':'park-track',second?4.7:3.1,.46,second?.76:.93)
  const x=second?509:420,y=second?1021:988,r=second?-14:-9,k=second?1.26:1.13
  const transform=(px:number,py:number)=>{
    const a=r*Math.PI/180
    return [x+k*(px*Math.cos(a)-py*Math.sin(a)),y+k*(px*Math.sin(a)+py*Math.cos(a))] as const
  }
  prop(1,...transform(116,25),k,r,'wrist','bases')
  const triggered=t>(second?16.32:.58)
  prop(second?(triggered?19:18):(triggered?17:16),x,y,k,r,'digits')
  if(second&&triggered)prop(21,x-35,y-388,1.14,r,'spark')
  if(!second){
   const tap=soft(t,0,.48)-soft(t,.68,1)
   prop(20,x+862-tap*396,y+126-tap*24,1.17,r+3,'press')
  }
 }
 function runningTrack(phase:number){
  back('park-track',1,.5,.5)
  prop(26,phase,960,1,0,'trees')
 }
 function machine(cx:number,cy:number,k:number,withBottle=true,drop=0){
  prop(withBottle?2:0,cx,cy,k,0,'cooler',withBottle?'decors':'bases')
  if(drop>0)prop(1,cx,cy+k*(-78+drop*52),k*(.4+drop*.3),0,'drop')
 }
 function swipe(t0:number){
  const v=at(t,t0,t0+.42)
  if(v>0&&v<1)prop(25,1900-v*2700,927,2,18,'transition')
 }

 if(t<1)watch(false)
 else if(t<5){
  const p=soft(t,1.05,2),z=soft(t,3.1,4.02)
  back('park-track',1.08+z*.035,.5,.35)
  const phase=sequence(p,[55,56,57,58,59])
  const a=emil(phase,543,1710+z*85,2.61+z*.22,t<2.8?'Получилось':t<3.96?'Оценивает':'Ну конечно',t>3.1?'Вверх':'Прямо',2*Math.sin(t*5))
  if(t>3.15)a.index=sequence(soft(t,3.1,3.73),[59,58,57,56,55])
  if(t>1.3)layers.push(...headline('ЭМИЛЬ',soft(t,1.31,1.79),205))
  if(t>3.96)layers.push(...restBadge(t))
 }else if(t<6.13){
  runningTrack(527)
  const p=soft(t,5.08,5.98)
  const start=sequence(at(t,5.15,6.14),[25,26,27,28,29,35,36,37,38,39])
  const k=3.64-2.33*p
  emil(start,547,1662-470*k,k)
 }else if(t<9){
  runningTrack(-1360+(t-6.1)*1240)
  emil(16+(time-73)%8,525,1070,1.36,'На старте','Прямо',0,'walk')
 }else if(t<11.11){
  const far=t<10.08,v=far?at(t,9,10):at(t,10.05,11)
  const k=far?1.08-.66*v:.48+.9*v
  back('park-track',1+.04*v,.5,.52)
  emil((far?32:0)+(time%8),535,1050+k*110,k,undefined,undefined,0,'walk')
  swipe(9.78)
 }else if(t<13){
  const close=soft(t,11.87,12.37)
  runningTrack(-580+Math.min(t-11,1.2)*920)
  const k=1.43+close*2.15
  if(t<11.83)emil(8+time%8,540,1040,k,'Усилие',undefined,0,'walk')
  else emil(sequence(soft(t,11.83,12.88),[40,41,42,43,44]),540,1040+close*1010,k,'Выдох','Влево',-3)
 }else if(t<15.95){
  const ben=soft(t,13,14.2)
  back('park-bench',1.198,.276,.72)
  const id=t<13.73?sequence(at(t,13,13.73),[45,46,47,48,49]):t<14.72?sequence(at(t,13.73,14.72),[50,51,52,53,54]):sequence(soft(t,14.72,15.77),[65,66,67,68,69])
  const p=soft(t,15.74,16.0)
  emil(t>15.77?sequence(p,[70,71,72,73,74]):id,733-90*ben,853,1.46,undefined,t<14.8?'Вниз':'Прямо',0,'rest',t<14.9)
 }else if(t<17)watch(true)
 else if(t<21){
  const p=soft(t,17.42,18.75),out=soft(t,19.5,20.86)
  back('park-bench',2.55-out*.4,.285,.4)
  const id=sequence(out,[74,73,72,71,70])
  const m=t<17.5?'Оценивает':t<18.6?'Выдох':'Получилось'
  emil(id,895-out*130,1530+48*p-out*108,3.54-out*.48,m,t<17.87?'Вниз вправо':t<18.46?'Закрыты':'Влево',2-6*soft(t,17,17.54), 'rest',false)
 }else if(t<23){
  back('gym-weights',1.3,.28,.61)
  const a=soft(t,21.13,21.58),v=soft(t,21.51,22.64),k=1.96+v*.45
  const cy=588-v*48
  machine(553,cy,k,t>21.91)
  if(t<21.92){
   const f=sequence(soft(t,21.48,22),[10,11,12,13,14])
   prop(f,553+k*(250+150*(1-a)),cy+k*(199-50*(1-a)),k,0,'hand')
  }
 }else if(t<25.26){
  const p=soft(t,23.05,24.32)
  back('gym-weights',1.24,.78,.62)
  machine(88,1004,1.073,true,(t*3)%1)
  emil(sequence(p,[60,61,62,63,64]),707,1054,1.68,'Получилось',p<.47?'Прямо':'Влево',3*Math.sin(p*4))
 }else if(t<27){
  back('gym-weights',1.24)
  const k=3.35+.32*at(t,25.27,27)
  machine(540,494,k,true,at(t,25.42,26.89))
 }else if(t<29){
  back('gym-weights',2.1,.65,.13)
  const a=soft(t,27.28,27.97)
  emil(60,544,2160,3.49,t<27.8?'Оценивает':'Подозрение',a>.45?'Влево':'Прямо',-3*a)
 }else if(t<30.15){
  back('gym-weights',1.09,.5,.5)
  emil(sequence(soft(t,29,30.08),[0,1,2,3,4]),536,1020,1.58,undefined,'Вниз')
 }else if(t<30.91){
  back('gym-weights',3.65,.43,.885)
  emil(sequence(at(t,30.15,30.86),[30,31,32,33,34]),1412,-925,4.92,undefined,undefined,0,'rest',false)
 }else if(t<32.88){
  back('gym-weights',1.1,.5,.55)
  if(t<31.6)emil(sequence(soft(t,30.98,31.63),[5,6,7,8,9]),540,1020,1.58)
  else{
   const p=soft(t,31.6,32.13)-soft(t,32.29,32.88)
   emil(Math.round(p*12),540,1018,1.58,p>.36?'Усилие':'На старте',undefined,0,'curls')
  }
 }else if(t<34.24){
  back('gym-weights',1.69,.485,.974)
  const p=soft(t,32.88,33.42)-soft(t,33.59,34.2)
  emil(Math.round(p*8),537,1096,1.17,'Усилие',undefined,0,'press',false)
 }else if(t<40){
  const p=(t-34.25)
  const z=t>38.94?1.95:t>38?1:t>36?1.89:1.04
  const a=p<1.78?soft(p,.4,1.31)-soft(p,1.65,2.52):p<3?1-soft(p,1.65,2.52):soft(p,4.02,5.25)
  const n=20+Math.round(clamp(a,0,1)*4)
  const scale=z*1.14,top=z<1.5?334:405
  back('gym-weights',1.12*z,.5,.08)
  prop(5,540,top+610*scale,scale,0,'gym-rack')
  emil(n,540,top+565*scale,scale,t>36.9&&t<38?'Получилось':a>.4?'Усилие':'На старте',t>36.4&&t<37?'Вверх':undefined,0,'rest',false)
 }else if(t<41.96){
  back('gym-weights',1.1)
  machine(540,940,5,true,at(t,40.02,41.78))
 }else if(t<44){
  back('gym-weights',2,.52,.08)
  emil(60,536,2018+13*Math.sin(t*5),3.24,t<42.86?'Выдох':'Оценивает','Прямо',3*Math.sin(t*4.3))
 }else if(t<47.7){
  const p=soft(t,44.92,46.27)
  back('lift-closed',1+p*.14,.12,.98)
  const n=sequence(at(t,44.15,46.4),[78,79,79,78,77,76,75,80,81,82,83,84])
  const drop=soft(t,46.68,47.55)
  emil(t>46.58?sequence(drop,[84,83,82,81,80]):n,546,1088-p*64,1.46+p*.3,'Оценивает',t>45.7?'Влево':'Прямо',-4+4*p)
 }else if(t<53){
  const p=t<50.3?soft(t,47.74,48.91)-soft(t,49.19,50.2):soft(t,50.34,51.35)-soft(t,51.5,52.7)
  back('lift-closed',1.02,.52,.81)
  emil(85+Math.round(4*p),538,1072,1.56,p>.65?'Усилие':'На старте',p>.7?'Зажмурены':'Прямо',p*2)
 }else if(t<57.18){
  const p=soft(t,53.01,54.15),snap=soft(t,55.92,56.29)
  back('lift-open',1.55+p*.11+snap*.29,.45,.17)
  const a=emil(85,471-snap*32,1905+snap*1040,3.15+snap*2.42,'Подозрение','Вправо',-4*p)
  a.changes.head={...a.changes.head,values:{Поворот:sequence(p,['Анфас','Чуть вправо','¾ вправо']),Эмоция:t>55.1?'Подозрение':'Оценивает'}}
 }else{
  back(t<57.84?'lift-open':'lift-closed',1.012,.45,.78)
  const p=soft(t,57.6,58.74)
  emil(85+Math.round(p*4),530,1097,1.49,p>.88?'Рассмеялся':'На старте',p>.86?'Зажмурены':'Прямо',-2*p)
  if(t>57.95)layers.push(...headline('СЛОНЯТА',soft(t,57.96,58.39),218))
 }
 if(words)layers.push(subtitle(words[2],words[3]))
 return {...frame(backdrop,layers),ticks:span}
}

// Hold quiet frames for two ticks. Keep the 12 drawings per second during fast gestures.
export const chapters:[number,string][]=[
 [0,'День отдыха'],[5,'Пробежка'],[13,'Десять километров'],[21,'За водой'],
 [29,'Восемь и девять'],[34.25,'Последний'],[40,'На сегодня хватит'],[44,'У лифта'],[53,'Ещё подход']
]
export function classicRestDay(){
 const d=project('День отдыха',format,fps)
 d.scenes=chapters.map(([a,name],i)=>{
  const scene:Scene={id:uid(),name,frames:[]}
  const end=Math.round((chapters[i+1]?.[0]??60)*fps)
  for(let t=Math.round(a*fps);t<end;){
   const sec=t/fps
   const fast=sec<2||sec>=4&&sec<=16||sec>=21&&sec<=22.4||sec>=29&&sec<36.4||sec>38&&sec<40||sec>=44&&sec<53
   const span=Math.min(end-t,fast?1:2)
   scene.frames.push(shot(t,span))
   t+=span
  }
  return scene
 })
 return d
}
export function restDay(){
 const d=classicRestDay()
 replaceRole(d,{id:'emil',character:'emil'},'emil')
 return d
}
export function actorPoses(){
 return catalog('rest').filter((_,i)=>i%5===0).map(a=>a.values.Действие)
}
