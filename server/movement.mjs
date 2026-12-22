import {activeTracks,motionInfo,lane} from '../src/rig/choreo/motions.mjs'
import {motionIntent} from '../src/rig/choreo/motionIntent.mjs'

// Check controllable channels, instead of treating metadata, an empty track or
// a view switch as joint animation. Only validated scene data gets here.
const group=b=>[b,...(b.parallel||[])]
const sides=['right','left']
const set=v=>v!=null&&(typeof v!=='object'||Object.values(v).some(set))
const fingerKey=h=>set(h?.fingers)
const digits=k=>sides.some(s=>fingerKey(k.hands?.[s]))
const articulated=k=>set(k.body)||set(k.face)||set(k.hands)
const arm=k=>set(k.body?.ra)||set(k.body?.la)||set(k.hands?.pair)
const leg=k=>set(k.body?.rl)||set(k.body?.ll)

const onChannel=(track,channel)=>motionInfo[track.motion].channel===channel
const digitTrack=track=>motionInfo[track.motion].digits
const hasDigits=role=>role.keys?.some(digits)||activeTracks(role).some(digitTrack)

// Compare the states after applying each set of patches. A small sequence of
// one-point edits is fine if it eventually travels far enough to change signs.
function changingDigits(keys,gentle){
 const versions=new Map()
 const state={right:{},left:{}}
 for(const [time,k] of keys){
  if(!digits(k))continue
  for(const s of sides){
   const cue=k.hands[s]
   if(cue?.gesture)state[s].gesture=cue.gesture
   if(cue?.spread!=null)state[s].spread=cue.spread
   for(const [name,value] of Object.entries(k.hands[s]?.fingers||{})){
    const patch=typeof value==='number'?{bend:value}:value
    for(const [part,n]of Object.entries(patch))state[s][name+'.'+part]=n
   }
  }
  versions.set(time,{right:{...state.right},left:{...state.left}})
 }
 const first=versions.values().next().value
 for(const current of versions.values())for(const s of sides){
  for(const [key,value]of Object.entries(current[s])){
   const base=first[s][key]
   // The renderer will measure changes whose initial value depends on the
   // hand drawing, including a finger first mentioned on a later key.
   if(base===undefined||typeof value==='string'&&value!==base)return true
   const min=gentle?.01:key.endsWith('.bend')||key==='spread'?8:4
   if(Math.abs(value-base)>=min)return true
  }
 }
 return false
}
function timed(plan,actor){
 let time=0
 const list=[],clips=[]
 for(const beat of plan.beats){
  const role=group(beat).find(r=>r.actor===actor)
  if(role){
   for(const key of role.keys||[])list.push([Math.round(10000*(time+beat.seconds*key.at)),key])
   for(const clip of activeTracks(role))clips.push({...clip,time:time+beat.seconds*(clip.start??0)})
  }
  time+=beat.seconds
 }
 return {list,clips}
}
function signSequence({list,clips},gentle){
 const hand=clips.filter(digitTrack)
 if(hand.some(c=>c.motion==='fingerPlay'))return true
 if(hand.some(c=>hand.some(d=>d.time!==c.time&&d.motion!==c.motion)))return true
 if(hand.length&&list.some(([,k])=>digits(k)))return true
 return changingDigits(list,gentle)
}
// Ignore shot timing, titles, word order of JSON fields, camera moves, and
// expressions when comparing a new take of the same physical movement.
function fingerprint(plan){
 const roles=new Map()
 function flatten(obj,base,fields){
  for(const [name,value]of Object.entries(obj)){
   const key=base+'.'+name
   if(value!=null&&typeof value==='object')flatten(value,key,fields)
   else if(value!=null)fields.push([key,typeof value==='number'?Math.round(value*(name==='x'||name==='y'||base.endsWith('.to')?40:.5)):value])
  }
 }
 for(const step of plan.beats)for(const r of group(step)){
  if(!roles.has(r.actor))roles.set(r.actor,[])
  const sequence=roles.get(r.actor)
  if(!['idle','pose','speak','look','blink','laugh','nod'].includes(r.action))sequence.push(r.action)
   // A reordered array of simultaneous, independent lanes is the same take.
   const tracks=activeTracks(r).slice().sort((a,b)=>lane(a).localeCompare(lane(b))||(a.start??0)-(b.start??0))
   for(const track of tracks){
    const m=motionInfo[track.motion]
    sequence.push(JSON.stringify([track.motion,(m.sided||m.directed)?track.side??'right':'',track.repeat??1,
     Math.round((track.strength??1)*20),!!track.hold]))
   }
  for(const k of r.keys||[]){
   const fields=[]
   flatten({body:k.body,hands:k.hands},'',fields)
   if(fields.length){
    const value=JSON.stringify(fields.sort())
    if(sequence.at(-1)!==value)sequence.push(value)
   }
  }
 }
 return [...roles].sort(([a],[b])=>a.localeCompare(b))
}
function newTake(a,b){
 const previous=fingerprint(a),next=fingerprint(b)
 if(previous.some(([,v])=>v.length)||next.some(([,v])=>v.length))
  return JSON.stringify(previous)!==JSON.stringify(next)
 const faces=p=>p.beats.flatMap(group).flatMap(r=>(r.keys||[]).map(k=>[r.actor,k.face,k.view]))
 return JSON.stringify(faces(a))!==JSON.stringify(faces(b))
}
export function soloMotionPrompt(brief,id){
 const intent=motionIntent(brief)
 if(intent.together?!brief.cast.slice(0,2).includes(id):intent.performer!==id)return ''
 return 'Делаю распальцовки'+(intent.onlyDigits?' только пальцами':'')+(intent.gentle?' слегка':'')
}

// Preserve a good first draft on a tie. A lower total penalty can also hide
// a missing action if the revision simply erased a tricky gesture.
export function preferRevision(previous,revised){
 if(!Number.isFinite(revised.score)||revised.score>=previous.score)return false
 if(!previous.motion)return true
 const original=previous.motion, next=revised.motion
 if(!next)return false
 if(next.missing.some(key=>!original.missing.includes(key)))return false
 return original.clear.every(key=>next.visible.includes(key))
}
const handWords=/(?:жест|кулак|ладон|кист[ьяиеёю]|хват|мизин|распальцов|фаланг|(?<!\p{L})пальц|(?<!\p{L})палец)/iu
const digitWords=/(?:распальцов|(?:^|[^\p{L}])(?:пальц|палец|мизин|фаланг)|\bfingers?\b)/iu
const direction='(?:подн|подым|подним|опуст|опуск|согн|сгиб|разогн|разгиб|выпрям|отвед|отвод|раскин|разв[ео]д|мах|взмах|замах|улож|постав|полож|убир|занос|закин|протян|вытян|приж|завед|завод|крут|вращ|отстав|откин|скрест|перекрест|двиг|помаш|машет|машут|прикос|сгиб)'
function directed(text,part){
 const hit=new RegExp('(?<!\\p{L})'+direction+'[^,.;!?]{0,30}?(?<!\\p{L})'+part,'iu')
 return hit.test(text)
}
export function motionError(b,plan,final=true){
 const roles=plan.beats.flatMap(group)
 const tracks=roles.flatMap(activeTracks)
 if(b.free&&(tracks.length||roles.some(r=>r.action!=='pose')))return 'Задан режим без пресетов. Используй action=pose у каждого исполнителя и перенеси движение в keys без готовых дорожек.'
 if(!final)return ''
 const missing=roles.find(r=>r.action==='pose'&&!r.keys?.length&&!activeTracks(r).length)
 if(missing)return 'Для pose обязательны keys или tracks конкретных движений. Проверь '+missing.actor+'.'
 const keys=roles.flatMap(r=>r.keys||[])
 if(!tracks.length&&!keys.some(articulated))
  return 'Готовых действий недостаточно. Поставь индивидуальные keys через body, hands или face, сохраняя исходную задачу.'
 const {request,signs,together,performer,gentle,onlyDigits}=motionIntent(b)
 const physical=roles.filter(r=>r.action==='pose')
 const fingers=digitWords.test(request)
 if(fingers&&!roles.some(hasDigits))
  return 'Автор просит управление пальцами. Добавь конкретные изменения hands.left.fingers или hands.right.fingers в ключах.'
 if(signs){
  const actors=together?b.cast.slice(0,2):[performer??roles.find(hasDigits)?.actor]
  for(const id of actors){
   const frames=timed(plan,id)
   if(!signSequence(frames,gentle))
    return 'У '+id+' нужны как минимум две заметно разные формы пальцев в hands в разные моменты at.'+(b.free?'':' Подойдёт и дорожка fingerPlay.')
   if(!onlyDigits&&!frames.list.some(([,k])=>arm(k))&&!frames.clips.some(t=>onChannel(t,'arm')))
    return 'У '+id+' добавь движение руки через body.ra или body.la.'+(b.free?'':' Подойдёт и дорожка руки.')
  }
 }
 // A custom limb cue must not silently collapse into a wave, nod or glance.
 if(!b.draft||b.variant){
  if(handWords.test(request)&&!keys.some(k=>set(k.hands))&&!tracks.some(digitTrack)&&!roles.some(r=>['pushup','pullup','lift','hold','curl'].includes(r.action)))
   return 'Для запрошенного жеста задай собственные ключи hands.right или hands.left.'
  if((directed(request,'(?:рук[уаиео]|локт|локот|предплеч|плеч[оаи])')||/\b(?:elbows?|forearms?)\b/iu.test(request))&&!keys.some(arm)&&!tracks.some(t=>onChannel(t,'arm'))&&!roles.some(r=>['pushup','pullup','lift','curl'].includes(r.action)))
   return 'Положение рук должно быть задано через body.ra или body.la. Покажи, как движутся плечо и локоть.'
  if((directed(request,'(?:ног[уаиео]|колен|стоп[аыеу]|пятк|носок|бедр)')||/\b(?:knees?|ankles?)\b/iu.test(request))&&!keys.some(leg)&&!tracks.some(t=>onChannel(t,'legs'))&&!roles.some(r=>['sit','stand','pushup'].includes(r.action)))
   return 'Поставь движение ног через body.rl или body.ll с нужным сгибом колена и опорой.'
 }
 if(b.free){
  const blank=physical.find(r=>!r.keys.some(articulated))
  if(blank)return 'Заполни keys для '+blank.actor+' через body, hands или face. Поворот и расположение сами по себе не задают позу.'
 }
 if(b.variant&&b.draft&&!newTake(b.draft,plan))return 'Движения повторяют предыдущий вариант. Измени работу суставов, амплитуду, опоры или пальцы. Одной смены камеры и темпа недостаточно.'
 return ''
}
