import type {Actor,Layer,Project,Scene} from './model'
import {cycle, directions, moods, mouths, neutral, setFace, story, turns} from '../rig'
import {assignPose} from './puppets'
import {castActor,clamp,copyFrame,formats,layerText,uid} from './model'
import {stepIndex,transformBody} from './animation'
import {faceOf} from './motionPresets'

type MouthBeat={shape:string;weight:number}
const closed='Покой'
const vowels='аоуыиэяёюе'
const groups:Record<string,string>={
 'мбп':'М · Б · П','ая':'А','иэые':'И · Э','оё':'О','ую':'У','фв':'Ф · В',
 'лтднр':'Л · Т · Д','шжчщ':'Ш · Ж · Ч · Щ','сзц':'С · З · Ц','кгхй':'И · Э'
}
const mouthTable=new Map(Object.entries(groups).flatMap(([letters,m])=>Array.from(letters,k=>[k,m] as const)))
const latin:Record<string,string>={a:'а',b:'б',c:'с',d:'д',e:'е',f:'ф',g:'г',h:'х',i:'и',j:'ж',k:'к',l:'л',m:'м',n:'н',o:'о',p:'п',q:'к',r:'р',s:'с',t:'т',u:'у',v:'в',w:'в',x:'с',y:'ы',z:'з'}
const numbers=['ноль','один','два','три','четыре','пять','шесть','семь','восемь','девять']
/** A deterministic timing guide, independent of sound. Vowels hold longer than
 * consonants. Mouth closures, spaces and punctuation are independent poses. */
export function beats(text:string):MouthBeat[]{
 const chars=Array.from(text.toLowerCase().trim().replace(/\d/g,d=>numbers[+d]).replace(/[.!?…]+/g,'…').replace(/\s+/g,' '))
 const seq:MouthBeat[]=[{shape:closed,weight:1}]
 const add=(shape:string,weight:number)=>{
  const prior=seq.at(-1)!
  if(prior.shape===shape)prior.weight+=weight
  else seq.push({shape,weight})
 }
 for(const raw of chars){
  const c=latin[raw]||raw
  if(c==='ь'||c==='ъ')continue
  if(c==='…'){add(closed,3.8);continue}
  if('—–,;:'.includes(c)){add(closed,2.4);continue}
  if(c===' '||c==='-'){add(closed,.7);continue}
  const mouth=mouthTable.get(c)
  if(mouth)add(mouth,vowels.includes(c)?1.65:'мпбвф'.includes(c)?1.18:.82)
 }
 add(closed,1.35)
 return seq
}
export function visemes(text:string,fps:number,rate:number,count?:number){
 const parts=beats(text),units=parts.reduce((s,p)=>s+p.weight,0)
 const duration=units/(15*rate)
 const frames=count??clamp(Math.round(duration*fps),4,1800)
 let i=0,end=parts[0].weight
 return Array.from({length:frames},(_,j)=>{
  if(j===frames-1||j===0&&frames>5)return closed
  const p=(j+.5)/frames*units
  while(i<parts.length-1&&p>=end){i++;end+=parts[i].weight}
  return parts[i].shape
 })
}
/** The rig's dialogue timings use 24 ticks/s. Sampling these into project
 * time keeps the first and last closures and any exact selected duration.
 * Long lines use the editor's unbounded syllable and punctuation guide. */
export function lineShapes(a:Actor,text:string,fps:number,rate:number,count?:number):string[]{
 if(a.rig){
  try{
   const timeline=story(a.character,a.rig,'line',text)
   const stamps=timeline.flatMap(p=>Array.from({length:p.len??1},()=>mouths[p.q.mouth]))
   if(stamps.length>1){
    const length=count??clamp(Math.round(stamps.length*fps/(24*rate)),4,1800)
    return Array.from({length},(_,i)=>stamps[Math.round(i*(stamps.length-1)/Math.max(1,length-1))])
   }
  }catch{
   // Lines with more than 32 mouth positions exceed the component preset.
  }
 }
 return visemes(text,fps,rate,count)
}
export type SpeechMode='range'|'after'|'replace'|'scene'
export interface SpeechPlan {
 text:string;yaw:string;mood:string;rate:number;blink:boolean;captions:boolean;method:SpeechMode
 action:'stay'|'run'|'walk'|'portrait';view:string
}
export function faceValues(a:Actor){
 if(a.rig){
  const yaw=turns[a.rig.q.turn]
  return {yaw:yaw.includes('Сзади')?'Анфас':yaw,mood:moods[a.rig.q.emo]}
 }
 const {yaw,mood}=faceOf(a)
 return {yaw:!yaw.includes('Сзади')?yaw:'Анфас',mood}
}
export function applyFace(a:Actor,plan:SpeechPlan,mouth:string,t:number,length:number){
 const blink=plan.blink&&length>1.3&&Math.abs(t-(.86+Math.round((t-.86)/3.2)*3.2))<.095
 if(a.rig){
  let rig=a.rig
  const turn=turns.indexOf(plan.yaw),mood=moods.indexOf(plan.mood)
  if(turn>=0&&turn!==rig.q.turn)rig=setFace(rig,'turn',turn)
  if(mood>=0&&mood!==rig.q.emo)rig=setFace(rig,'emo',mood)
  rig=setFace(rig,'mouth',Math.max(0,mouths.indexOf(mouth)))
  if(blink)rig=setFace(setFace(rig,'blinkL',100),'blinkR',100)
  return {...a,rig}
 }
 const changes={...a.changes,
  head:{...a.changes.head,values:{Поворот:plan.yaw,Эмоция:plan.mood}},
  mouth:{values:{Форма:mouth}}}
 if(blink)changes.eyes={values:{Взгляд:'Закрыты'}}
 return {...a,changes}
}
export function speechFrames(doc:Project,scene:Scene,from:number,to:number,layerId:string|null,plan:SpeechPlan){
 if(!plan.text.trim()||beats(plan.text).length<2)throw Error('Введите реплику буквами или цифрами')
 const initial=scene.frames[from]
 const existing=initial.layers.find(l=>l.kind==='actor'&&l.id===layerId)??(layerId?undefined:initial.layers.find(l=>l.kind==='actor'))
 const who=existing?.kind==='actor'?existing:castActor(doc.format)
 if(who.locked)throw Error('Сначала разблокируйте слой персонажа')
 const over=plan.method==='range'
 const source=scene.frames.slice(from,to+1)
 const ticks=over?source.reduce((s,f)=>s+f.ticks,0):undefined
 if(over&&!existing)throw Error('Выберите персонажа в начале фрагмента')
 if(ticks&&ticks>5000)throw Error('Для реплики выделите фрагмент короче 5 000 тактов')
 if(ticks&&ticks<2)throw Error('Для реплики нужно несколько кадров или тактов')
 // Expose held drawings while the face is changing, preserving total time.
 const ref=over?source.flatMap(f=>Array.from({length:f.ticks},(_,i)=>({...f,id:i?uid():f.id,ticks:1}))):[initial]
 const timeline=lineShapes(who,plan.text,doc.fps,plan.rate,ticks)
 const view=Math.max(0,directions.indexOf(plan.view))
 const motion=who.rig&&!over&&(plan.action==='run'||plan.action==='walk')?
  cycle(who.character,plan.action,view):undefined
 const [w,h]=formats[doc.format]
 const words=plan.text.trim().split(/\s+/)
 const phrases:string[]=[]
 const maxChars=w<h?31:50
 for(const word of words){
  if(phrases.length&&(phrases.at(-1)!.length+word.length+1)<=maxChars)phrases[phrases.length-1]+=' '+word
  else for(let j=0;j<word.length;j+=maxChars)phrases.push(word.slice(j,j+maxChars))
 }
 const sub={...layerText(doc.format,'subtitle'),id:uid(),name:'Текст реплики',text:'',y:h*.846,
   width:w*.81,size:Math.min(64,Math.max(28,Math.round(w/(Math.max(15,Math.min(33,plan.text.length*.32))))))}
 const count=over?ref.length:timeline.length
 let cursor=0
 const frames=Array.from({length:count},(_,i)=>{
  const f=over?ref[i]:initial
  const linked=f.layers.find(x=>x.kind==='actor'&&x.id===who.id)
  if(over&&(!linked||linked.locked)){
   cursor+=f.ticks;return f
  }
  let a={...(linked?.kind==='actor'?linked:who)}
  if(!over){
   if(plan.action==='run'||plan.action==='walk'){
    delete a.dock
    const phase=Math.floor(i*(plan.action==='run'?12:7)/doc.fps)%8
    if(motion)assignPose(a,motion[phase],{kind:plan.action,phase})
    else transformBody(a,'walk',stepIndex(plan.action==='run'?'Бег':'Ходьба',plan.view,phase))
   }else if(plan.action==='portrait'){
    delete a.dock
    if(a.rig)assignPose(a,neutral(a.character,0))
    else transformBody(a,'poses',0)
    a.x=w*.5;a.scale=Math.min(h/572,w/500);a.shadow=false
    a.y=h*.12+480*a.scale
   }
  }
  const span=over?f.ticks:1
  const mouth=timeline[Math.min(timeline.length-1,cursor+Math.floor(span/2))]
  a=applyFace(a,plan,mouth,cursor/doc.fps,timeline.length/doc.fps)
  cursor+=span
  const layers:Layer[]=linked?f.layers.map(l=>l.id===a.id?a:l):[...f.layers,a]
  if(plan.captions){
   const len=phrases.reduce((v,s)=>v+s.length,0)
   let written=0
   const text=phrases.find(s=>(written+=s.length)>=cursor/timeline.length*len)??phrases.at(-1)!
   layers.push({...sub,text})
  }
  return {...(over?f:copyFrame(f)),ticks:span,layers}
 })
 return {frames,layer:who.id}
}
