import {z} from 'zod'
import {storySource} from '../rig/choreo/script.mjs'
import {tracks} from '../rig/choreo/motions.mjs'
import type {Project} from './model'
import {bodies,formats,byLocation,maxSounds} from './model'
import {dock,spot} from '../rig/places'
import {characters, handAllowed, moods, mouths, poseGestures, props, shoes, turns} from '../rig'
import type {CharacterId, RigPose} from '../rig'
import {catalog} from '../art/vector'
import {hasPhase, phaseSet} from './restRig'

const id=z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/).refine(k=>!Object.hasOwn(Object.prototype,k))
const n=z.number().finite().min(-100000).max(100000)
const unit=z.number().min(0).max(1)
const positive=z.number().positive().max(50000)
const color=z.string().regex(/^#[0-9a-f]{6}$/i)
const name=z.string().max(300)
const point={x:n,y:n}
const common={id,name,...point,angle:n,scale:z.number().min(.01).max(16),opacity:unit,flip:z.boolean(),locked:z.boolean(),hidden:z.boolean()}
const tweak=z.object({
  values:z.partialRecord(z.enum(['Рука','Поворот','Сгиб','Жест','Эмоция','Взгляд','Изгиб','Форма','Ракурс','Фаза','Вид']),name).optional(),
  angle:n.optional(),bend:n.optional(),dx:n.optional(),dy:n.optional(),scale:z.number().min(.05).max(6).optional(),hidden:z.boolean().optional()
})
const changes=z.partialRecord(z.enum(['head','eyes','brows','mouth','leftArm','leftHand','leftLeg','leftFoot','rightArm','rightHand','rightLeg','rightFoot','watch','bottle','display','mat','item','saloon']),tweak)
const character=z.custom<CharacterId>(v=>characters.some(item=>item.id===v))
const index=(length:number)=>z.int().min(0).max(length-1)
const flag=z.boolean()
const xy=z.tuple([n,n])
const contacts=z.array(xy).length(4)
const percent=z.number().min(0).max(100)
const bend=z.number().min(-54).max(54)
const handViews=props.map((_,i)=>new Set(handAllowed(i)))
const models=new Set(characters.flatMap(c=>shoes(c.id).map(s=>s.id)))
const hand=z.object({
 p:name.refine(v=>poseGestures.includes(v)).optional(),v:z.int().min(1).max(18),
 side:z.enum(['Правая','Левая']),prop:index(props.length),
 b:z.array(percent).length(5).optional(),s:percent.optional(),a:z.array(z.number().min(-24).max(24)).length(5).optional(),
 j:z.array(z.tuple([bend,bend,bend])).length(5).optional(),guides:flag.optional(),pin:flag.optional(),flat:flag.optional(),
}).refine(value=>handViews[value.prop]?.has(value.v))
const foot=z.object({
 model:name.refine(v=>models.has(v)).optional(),rock:n.optional(),flex:n.optional(),tip:n.optional(),pts:contacts.optional(),
 phase:index(8).optional(),view:index(8).optional(),dir:name.optional(),guide:flag.optional(),
})
const joint=z.object({
 swing:n,fold:n,roll:n,pin:z.boolean(),aim:z.tuple([n,n]).nullable(),reverse:z.boolean(),
 lenA:z.number().positive().max(4).optional(),lenB:z.number().positive().max(4).optional(),
 anchor:index(4).optional(),layer:name.optional(),pole:n.optional(),projLock:flag.optional(),
 foFollow:flag.optional(),foBase:contacts.optional(),
}).refine(value=>!value.pin||!!value.aim)
const paired=z.object({
 kind:z.enum(['bar','rail']),level:z.number().min(0).max(100),show:flag,
 gap:z.number().min(-24).max(24).optional(),center:z.tuple([n,n]),
 start:z.object({dx:n,dy:n,hip:n,waist:n,chest:n,ra:joint,la:joint,fingers:z.object({la:hand.optional(),ra:hand.optional()})}),
})
const motion=z.object({kind:z.enum(['walk','run']),phase:index(8)})
const requiredPose=z.object({
 view:index(8),label:name.optional(),len:positive.optional(),
 outfit:z.enum(['classic','resort']).optional(),gait:motion.optional(),
 u:z.object({
  version:z.literal(1),view:index(8),markers:flag,contacts:flag,emblem:flag,
  pair:paired.optional(),gripOffsets:z.object({ra:xy.optional(),la:xy.optional()}).optional(),
  fingers:z.object({la:hand.optional(),ra:hand.optional()}).optional(),
  feet:z.object({ll:foot.optional(),rl:foot.optional()}).optional(),
  dx:n,dy:n,hip:n,waist:n,chest:n,neck:n,head:n,
  ra:joint,la:joint,rl:joint,ll:joint,
 }),
 q:z.object({
  guide:flag,sweat:flag,voice:flag,teeth:flag,tongue:flag,lookFix:flag.optional(),
  turn:index(turns.length),emo:index(moods.length),look:index(18),brow:index(8),mouth:index(mouths.length),
  gazeX:n,gazeY:n,blinkL:n,blinkR:n,roll:n,browL:n,browR:n,tiltL:n,tiltR:n,arch:n,
  jaw:n,smile:n,smirk:n,wide:n,pitch:n,converge:n,pupil:n,cheeks:n,
 }),
 opt:z.object({
  hands:z.object({ra:name,la:name}),
  layers:z.object({ra:name.optional(),la:name.optional()}).optional(),
  forwardLeg:z.enum(['rl','ll','']).nullable().optional(),
  pushupDepth:unit.optional(),clock:flag.optional(),
  soles:z.record(z.string(),n).optional(),
 }),
 details:z.record(z.string(),z.unknown()).optional(),
}).refine(value=>value.u.view===value.view&&(!value.u.pair||value.view===0))
// The solver owns optional hand, shoe and prop settings. Retain them on round trips
// while rejecting unbounded or unsafe extension data from downloaded projects.
function finiteSettings(value:unknown,level=0):boolean{
 if(level>12)return false
 if(value==null||typeof value==='boolean')return true
 if(typeof value==='string')return value.length<=1000
 if(typeof value==='number')return Number.isFinite(value)&&Math.abs(value)<=100000
 if(Array.isArray(value))return value.length<=256&&value.every(x=>finiteSettings(x,level+1))
 if(typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype)return false
 const keys=Object.keys(value)
 return keys.length<=128&&keys.every(k=>k.length<=128&&k!=='prototype'&&!Object.hasOwn(Object.prototype,k)&&finiteSettings(Reflect.get(value,k),level+1))
}
const rig=z.custom<RigPose>(value=>finiteSettings(value)&&requiredPose.safeParse(value).success)
const motionKeys=new Set(['view','u','q','opt','details','label','len','outfit','gait'])
export const motionFile=z.strictObject({
 type:z.literal('slonyata-motion'),version:z.literal(1),title:z.string().trim().min(1).max(300),
 character,fps:z.literal(24),
 frames:z.array(z.strictObject({
  pose:rig.refine(pose=>Object.keys(pose).every(key=>motionKeys.has(key))),
  ticks:z.int().min(1).max(96),
 })).min(1).max(64),
})
const movement=z.strictObject({id,actor:character,base:rig,at:unit,tracks,spoken:z.boolean().optional()})
const layer=z.discriminatedUnion('kind',[
 z.object({...common,kind:z.literal('actor'),character,dock:dock.optional(),armsOver:z.strictObject({ra:id.optional(),la:id.optional()}).optional(),rig:rig.optional(),movement:movement.optional(),motion:motion.optional(),set:z.enum(bodies),index:z.int().nonnegative(),changes,shadow:z.boolean()}),
 z.object({...common,kind:z.literal('text'),style:z.enum(['text','subtitle','speech','thought','tag','title']),text:z.string().max(4000),size:z.number().min(5).max(1000),width:positive,color,back:color,font:z.enum(['Inter','Manrope','Georgia','monospace']),bold:z.boolean(),italic:z.boolean(),align:z.enum(['left','center','right']),tail:z.number().min(-1).max(1)}),
 z.object({...common,kind:z.literal('decor'),set:z.enum(['decors','bases']),index:z.int().nonnegative(),performer:character.optional()}),
 z.object({...common,kind:z.literal('image'),source:id,w:positive,h:positive}),
 z.object({...common,kind:z.literal('stroke'),w:positive,h:positive,points:z.array(z.object(point)).min(1).max(100000),color,size:positive}),
 z.object({...common,kind:z.literal('shape'),shape:z.enum(['oval','box','star','burst','heart','arrow','triangle','line','cloud','lightning']),w:positive,h:positive,color,outline:color,weight:z.number().min(0).max(1000),round:z.number().min(0).max(2000)}),
])
// Older drafts could be saved between clearing a point name and typing a new one.
// Only the blank label is repaired. Keep the same point type and limits on all fields.
const spotNames={stand:'Пол',seat:'Сиденье',grip:'Опора руки',bar:'Перекладина'}
const savedSpot=spot.extend({label:z.string().max(90)})
 .transform(p=>p.label.trim()?p:{...p,label:spotNames[p.type]})
 .pipe(spot)
// Before the split, both characters were saved as timur. New Timer poses
// always carry "resort", including poses produced by the Figma plugin.
// Change the parsed layers in place, leaving user labels, IDs and speech alone.
function recoverCast(doc:Project){
 let changed=false
 for(const scene of doc.scenes){
  let hoodie=false,shirt=false
  for(const frame of scene.frames){
   let oldLead=false
   for(const a of frame.layers){
    if(a.kind!=='actor'||a.character!=='timur'||!a.rig)continue
    const classic=a.rig.outfit!=='resort'
    if(a.name==='Тимур'){a.name=classic?'Кореш':'Тимер';changed=true}
    if(!classic){shirt=true;continue}
    hoodie=true
    changed=true
    a.character='koresh'
    if(a.movement?.actor==='timur')a.movement.actor='koresh'
    if(a.id==='emil'&&a.set==='rest')oldLead=true
   }
   if(oldLead)for(const d of frame.layers)
    if(d.kind==='decor'&&d.performer==='timur')d.performer='koresh'
  }
  const story=scene.story
  if(!story||!hoodie||shirt||story.plan.cast.includes('koresh'))continue
  story.plan.cast=story.plan.cast.map(id=>id==='timur'?'koresh':id)
  story.summer=story.summer.filter(id=>id!=='timur')
  for(const beat of story.plan.beats)for(const role of [beat,...(beat.parallel??[])]){
   if(role.actor!=='timur')continue
   role.actor='koresh'
   delete role.outfit
   for(const key of role.keys??[])delete key.outfit
  }
 }
 return changed
}
// IndexedDB returns isolated structured clones. Apply the same compatibility
// rule here since these local documents do not pass through the file importer.
export function recoverSavedPoints(doc:Project){
 let changed=recoverCast(doc)
 for(const s of doc.scenes)for(const f of s.frames)for(const p of f.bg.anchors??[]){
  if(typeof p?.label!=='string'||p.label.trim())continue
  const repaired=savedSpot.safeParse(p)
  if(repaired.success){p.label=repaired.data.label;changed=true}
 }
 return changed
}
const bg=z.object({source:id,color,extend:flag.optional(),anchors:z.array(savedSpot).max(64).optional(),x:unit,y:unit,zoom:z.number().min(.1).max(20),flip:z.boolean(),fit:z.enum(['cover','contain'])})
const frame=z.object({id,ticks:z.int().min(1).max(3600),bg,layers:z.array(layer).max(1000)})
const scene=z.object({id,name,frames:z.array(frame).min(1).max(5000),story:storySource.optional()})
const sec=z.number().min(0).max(24*3600)
const clip=z.object({id,name,media:id,sceneId:id.optional(),loop:flag.optional(),start:sec,trim:sec,length:sec,gain:z.number().min(0).max(4),muted:z.boolean(),fadeIn:sec,fadeOut:sec})
const media=z.object({id,name,kind:z.enum(['image','audio']),duration:positive.optional(),data:z.string().max(100_000_000).refine(v=>/^data:(image\/(png|jpeg|webp|gif|avif)|audio\/[a-z\d.+-]+|video\/(mp4|webm)|application\/octet-stream)(;codecs=[a-z\d.,-]+)?;base64,/i.test(v))})
const schema=z.object({
 version:z.literal(1),id,title:name,fps:z.int().min(1).max(60),format:z.enum(Object.keys(formats) as [keyof typeof formats,...(keyof typeof formats)[]]),
 scenes:z.array(scene).min(1).max(1000),media:z.record(id,media),sounds:z.array(clip).max(maxSounds)
})
export function validate(data:unknown):Project{
 const parsed=schema.safeParse(data)
 if(!parsed.success)throw Error('Не удалось прочитать проект. Проверьте формат файла и версию редактора.')
 const d=parsed.data as Project
 recoverCast(d)
 const unique=(list:{id:string}[])=>{if(new Set(list.map(x=>x.id)).size!==list.length)throw Error('Повторяющиеся слои или кадры в проекте')}
 unique(d.scenes);unique(d.sounds)
 let count=0
 const image=(s:string)=>{if(!byLocation.has(s)&&d.media[s]?.kind!=='image')throw Error('Для сцены не найдено изображение')}
 for(const [id,m]of Object.entries(d.media))if(m.id!==id||byLocation.has(id))throw Error('Некорректный файл ресурса')
 for(const s of d.scenes){
  unique(s.frames)
  count+=s.frames.length
  if(count>5000)throw Error('В файле больше 5 000 кадров')
  for(const f of s.frames){
   unique(f.layers)
   if(f.bg.anchors)unique(f.bg.anchors)
   if(!['solid','transparent'].includes(f.bg.source))image(f.bg.source)
   for(const l of f.layers){
    if(l.kind==='image')image(l.source)
    if(l.kind==='actor'&&!l.rig&&(l.character!=='emil'||l.motion))throw Error('Для персонажа не задана поза')
    if(l.kind==='actor'&&l.rig&&phaseSet(l.set)&&!hasPhase(l))throw Error('В библиотеке нет такой фазы')
    if((l.kind==='actor'&&!l.rig||l.kind==='decor')&&!catalog(l.set)[l.index])throw Error('В библиотеке нет такой позы')
   }
  }
 }
 const sceneIds=new Set(d.scenes.map(s=>s.id))
 for(const s of d.sounds){
  if(d.media[s.media]?.kind!=='audio')throw Error('В проекте отсутствует аудиофайл')
  if(s.sceneId&&!sceneIds.has(s.sceneId))throw Error('Для звуковой дорожки не найдена сцена')
 }
 return d
}
