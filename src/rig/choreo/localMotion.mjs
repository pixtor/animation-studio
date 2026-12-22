import {motionIntent} from './motionIntent.mjs'
import {lane,motions,motionInfo,sharesLane,trackLimit} from './motions.mjs'

// A real editable example: inverse roles use the actor's near arm and wait
// for the partner. The signs remain independent of shoulders and dialogue.
function playSigns(index,intent,takeTurns){
 const side=index?'left':'right',delay=index?.09:0
 const start=takeTurns?(index?.48:0):delay,end=takeTurns?(index?1:.52):index?1:.93
 const at=n=>Math.round((start+n*(end-start))*100)/100
 const digits={motion:'fingerPlay',side,start:at(.13),end:at(.89)}
 if(intent.gentle)digits.strength=.6
 if(intent.onlyDigits)return [digits]
 return [
  {motion:index?'present':'raise',side,start,end,strength:index?1:.93},
  digits,
  {motion:'glance',side,start:0,end:1,strength:.4},
  {motion:index?'nod':'tilt',side,start:index?.06:.59,end:index?.45:.92,strength:.5},
  {motion:'blink',start:index?.61:.24,end:index?.78:.4}
 ]
}

export function pairedSigns(cast,location='park-walk',intent={},takeTurns=false){
 const roles=cast.slice(0,2).map((actor,i)=>({
  actor,action:'pose',view:i?1:7,tracks:playSigns(i,intent,takeTurns)
 }))
 const [actor,other]=roles
 const step={...actor,seconds:takeTurns&&other?6.2:3.5}
 if(other)step.parallel=[other]
 return {title:other?'Игра жестами':'Смена жестов',location,beats:[step]}
}
const greetings={highFive:'Дай пять!',fistBump:'Приветствие кулаками',handshake:'Рукопожатие'}
export function pairedGreeting(cast,motion='highFive',location='park-walk'){
 const roles=cast.slice(0,2).map((actor,i)=>({
   actor,action:'pose',view:i?2:6,tracks:[
    {motion,side:i&&motion!=='handshake'?'left':'right',start:.09,end:.91},
    {motion:i?'smile':'grin',start:i?.26:.03,end:.99,strength:.73},
    {motion:i?'nod':'browFlash',start:i?.51:.04,end:i?.94:.41,strength:.57},
    {motion:'blink',start:i?.06:.68,end:i?.2:.81}
   ]
 }))
 const [left,right]=roles
 const beat={...left,seconds:motion==='handshake'?2.6:2.1,parallel:[right]}
 return {title:greetings[motion],location,beats:[beat]}
}
function mutualGreeting(line){
 if(/(?:не|без)\s+(?:да|жа|пож|рукопож|стук|удар|кос|хлоп)/iu.test(line))return
 if(/(?<!\p{L})(?:да(?:ют|ли|й|ть|дут|ёт|ет)|отбива\p{L}*|отби\p{L}*)\s+(?:друг\s+другу\s+)?(?:пять|пятюню|ладошки)(?!\p{L}|\s+(?:минут|секунд|рубл|раз|дней))|хай[ -]?файв/iu.test(line))return 'highFive'
 if(/рукопожат|(?:пожим|пожм|пожа|жмут|жмёт|жмет)\p{L}*[^.,]{0,28}\sрук/iu.test(line))return 'handshake'
 if(/(?:стук|стукн|каса|соприкаса|бьют|удар|чока)\p{L}*[^.,]{0,22}\sкула(?:к|ч)/iu.test(line))return 'fistBump'
}
export function greeting(actor='emil',location='park-walk'){
 return {
  title:'Приветствие на ходу',location,
  beats:[{actor,action:'walk',view:7,to:66,seconds:3,tracks:[
   {motion:'glance',side:'right',start:0,end:.42,strength:.5},
   {motion:'tilt',side:'left',start:.03,end:.62,strength:.6},
   {motion:'wave',side:'right',start:.13,end:.86},
   {motion:'palm',side:'right',start:.2,end:.79},
   {motion:'smile',start:.15,end:.96,strength:.85},
   {motion:'blink',start:.67,end:.93}
  ]}]
 }
}
const normalize=s=>s.toLowerCase().replaceAll('ё','е')
const names=new Map(motions.flatMap(m=>[[normalize(m.name),m.id],[normalize(m.id),m.id]]))
// Prefer complete names ("улыбнуться во весь рот" precedes "улыбнуться").
// Treat catalogue labels as data, and match identifiers as whole words too.
const labels=new RegExp([...names.keys()].sort((a,b)=>b.length-a.length)
 .map(s=>s.replace(/[\\^$.*+?()[\]{}|]/gu,'\\$&')).join('|'),'gu')
const aliases=[
 [/поднос\p{L}*\s+микрофон(?:\s+к\s+(?:губам|рту))?/gu,'micSpeak'],
 [/(?:поднос\p{L}*|прижима\p{L}*)\s+(?:телефон|смартфон)\s+к\s+уху/gu,'phoneCall'],
 [/(?:проверя\p{L}*|смотр\p{L}*\s+(?:в|на))\s+(?:телефон|смартфон)/gu,'phoneCheck'],
 [/(?:набира|печата)\p{L}*\s+сообщение/gu,'phoneType'],
 [/показыва\p{L}*\s+экран(?:\s+телефона)?/gu,'showScreen'],
 [/(?:барабанит|стучит)\s+пальцами(?:\s+по столу)?/gu,'fingerDrum'],
 [/стучит\s+пальцем(?:\s+по столу)?/gu,'tableTap'],
 [/кладет\s+руку\s+на\s+стол/gu,'deskRest'],
 [/подается\s+к\s+собеседнику/gu,'leanIn'],
 [/приподнима\p{L}*\s+одну\s+бровь|поднима\p{L}*\s+одну\s+бровь/gu,'oneBrow'],
 [/усмеха\p{L}*/gu,'smirk'],
 [/показыва\p{L}*\s+кавычки/gu,'airQuotes'],
 [/просит\s+слово/gu,'requestFloor'],
 [/подмигива\p{L}*/gu,'wink'],
 [/закатыва\p{L}*\s+глаза/gu,'eyeRoll'],
 [/пожима\p{L}*\s+плеч\p{L}*/gu,'shoulderLift'],
]
function catalogueHits(line){
 let remaining=normalize(line)
 const hits=[]
 function take(pattern,id){
  remaining=remaining.replace(pattern,(text,i)=>{
   if(/[\p{L}\d_]$/u.test(remaining.slice(0,i))||/^[\p{L}\d_]/u.test(remaining.slice(i+text.length)))return text
   if(!/(?:^|\s)(?:не|без)\s+$/u.test(remaining.slice(0,i)))hits.push({motion:id??names.get(text),index:i})
   return ' '.repeat(text.length)
  })
 }
 take(labels)
 for(const [pattern,id] of aliases)take(pattern,id)
 return {hits:hits.sort((a,b)=>a.index-b.index),remaining}
}
const hints=[
 [/распальцов|игра\p{L}*\s+пальц|переб[иое]\p{L}*\s+пальц/iu,'fingerPlay'],
 [/помаш|помах|маха|маш(?:ет|ут|и)|приветству/iu,'wave'],
 [/сж[иа]\p{L}*[^.,]{0,20}кулак|стис\p{L}*[^.,]{0,20}кулак/iu,'fist'],
 [/ладо[нш]|раскры\p{L}*\s+кисть/iu,'palm'],
 [/лайк|палец вверх/iu,'thumbsUp'],
 [/показыв\p{L}*\s+(?:два пальца|побед|виктори)|(?:знак|жест) мира/iu,'peace'],
 [/показыв\p{L}*\s+коз[уы]|жест коз[аы]/iu,'horns'],
 [/оке[йя]|знак ок(?!\p{L})/iu,'ok'],
 [/указ(?:ывает|ал|ыва)|тычет\s+пальц/iu,'point'],
 [/(?:у|к|ко)\s+(?:левому|правому)?\s*виск/iu,'salute'],
 [/к\s+(?:сердцу|груди)|на груд[иь]/iu,'chest'],
 [/защитн\p{L}*\s+сто|в защит[уе]/iu,'guard'],
 [/протя\p{L}*[^.,]{0,18}рук|вытя\p{L}*[^.,]{0,18}рук/iu,'reach'],
 [/подн\p{L}*[^.,]{0,18}рук/iu,'raise'],
 [/предлаг\p{L}*\s+(?:руку|ладон)|ладон\p{L}*\s+вверх/iu,'present'],
 [/присяд|приседа|присед/iu,'squat'],
 [/бежит на месте|бег на месте/iu,'jog'],
 [/шага\p{L}* на месте|шаг на месте|маршир/iu,'march'],
 [/вздох|дыш|вдох/iu,'breathe'],
 [/кача\p{L}*\s+(?:из стороны|корпус)|перенос\p{L}*\s+вес/iu,'sway'],
 [/наклон(?!\p{L}*\s+голов)/iu,'lean'],
 [/кив[на]/iu,'nod'],
 [/(?:кач|мот)\p{L}*\s+голово/iu,'shake'],
 [/клон\p{L}*\s+голов/iu,'tilt'],
 [/поворачив\p{L}*\s+голов|оборачив/iu,'turn'],
 [/морг/iu,'blink'],
 [/перевод\p{L}*\s+взгляд|смотр\p{L}*\s+в(?:лево|право)/iu,'glance'],
 [/бров/iu,'browLift'],
 [/улыб/iu,'smile'],
 [/ахнул|ахает|приоткр\p{L}*\s+рот/iu,'gasp']
]
const sideOf=(s,defaultSide)=>/лев(?:ая|о|ую|ой|ыми?|ых|ые)/iu.test(s)?'left':/прав(?:ая|о|ую|ой|ыми?|ых|ые)/iu.test(s)?'right':defaultSide
// Keep the sequential local interpreter for multi-sentence stories. Here we
// only combine unambiguous simultaneous actions in one short instruction.
export function localMotions(prompt,cast,location,beats,parseActions){
 const intent=motionIntent({prompt,cast})
 const line=intent.request.trim().replace(/[.!?]+$/u,'')
 if(/[.!?\n]|затем|после этого|потом|далее|после чего/iu.test(line))return
 const words=beats.find(b=>b.action==='speak')
 if(cast.length===2&&!words&&beats.every(b=>['idle','wave','look','turn','blink','laugh','nod'].includes(b.action))){
  const greeting=mutualGreeting(line)
  if(greeting)return pairedGreeting(cast,greeting,location)
 }
 const {hits,remaining}=cast.length===1?catalogueHits(line):{hits:[],remaining:line}
 // Words like "микрофон" inside a known motion must not also create a
 // second generic action. Preserve unrelated actions in longer scenarios.
 const actions=hits.length&&parseActions?parseActions(remaining,cast):beats
 if(actions.some(b=>!['speak','idle','walk','run','wave','like','point','laugh','blink','nod','look','turn'].includes(b.action)))return
 if(intent.signs&&intent.together&&cast.length>=2&&!words&&!beats.some(b=>['walk','run'].includes(b.action)))
   return pairedSigns(cast,location,intent,/по очереди/iu.test(line))
 if(cast.length!==1||!line||beats.filter(b=>b.action==='speak').length>1)return
 const side=sideOf(line,'right')
 const tracks=[]
 function add(t){
   if(tracks.length<trackLimit&&!tracks.some(o=>sharesLane(o,t)))tracks.push(t)
 }
 function gesture(motion,index){
  const phrase=line.slice(0,index).split(/,|\sи\s/u).at(-1)+line.slice(index).split(/,|\sи\s/u)[0]
  const localSide=sideOf(phrase,'right')
  add({motion,side:localSide})
  if(/обе(?:ими)?\s+рук|двумя\s+рук/iu.test(phrase)&&lane({motion}).includes('.'))add({motion,side:localSide==='left'?'right':'left'})
 }
 for(const hit of hits)gesture(hit.motion,hit.index)
 for(const [test,motion] of hints){
  const found=test.exec(remaining)
  if(found)gesture(motion,found.index)
 }
 if(!tracks.length)return
 const moving=actions.find(b=>b.action==='walk'||b.action==='run')
 const walk=moving&&!tracks.some(t=>lane(t)==='legs')
 if(!hits.length&&!walk&&tracks.length===1&&['wave','nod','blink','smile'].includes(tracks[0].motion)&&!words&&!/рук|влево|вправо/iu.test(line))return
 for(const t of tracks.slice()){
   const hand=t.side
   if(lane(t)==='arm.'+hand&&t.motion==='wave'&&!intent.onlyDigits)add({motion:'palm',side:hand,start:.15,end:.84})
   if(lane(t)==='hand.'+hand&&!intent.onlyDigits){
     const atTable=['fingerDrum','tableRest','tableTap'].includes(t.motion)
     add({motion:atTable?'deskRest':t.motion==='point'?'reach':t.motion==='thumbsUp'?'present':'raise',side:hand})
     t.start=.14;t.end=.89
   }
 }
 const seconds=Math.max(words?.seconds||0,tracks.some(t=>t.motion==='fingerPlay')?3.4:walk?2.8:1.9)
 const focus=tracks.find(t=>['props','dialogue'].includes(motionInfo[t.motion].group)||t.motion==='deskRest')
 const beat={actor:cast[0],action:walk?moving.action:'pose',view:walk||focus?((focus?.side??side)==='right'?7:1):0,seconds,tracks}
 if(words)beat.text=words.text
 return {beats:[beat]}
}
