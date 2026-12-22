// One validated, data-only language for screenplay drafts and keyframe edits.
// The renderer never executes code supplied by a model.
import {z} from 'zod'
import dictionary from '../plan.json' with {type:'json'}
import {bodySchema} from './body.mjs'
import {handsSchema} from './hands.mjs'
import {tracks,trackIssue,trackLimit} from './motions.mjs'

const between=(lo,hi)=>z.number().min(lo).max(hi)
const index=max=>z.int().min(0).max(max-1)
const pct=between(-100,100)
const unit=between(0,1)
const outfit=z.enum(['classic','resort'])
const actor=z.enum(Object.keys(dictionary.actors))
const words=n=>z.string().trim().min(1).max(n)
const opt=fields=>z.strictObject(fields).partial()
const partialFace=opt({
 turn:index(12),emo:index(12),look:index(18),brow:index(8),mouth:index(18),
 gazeX:pct,gazeY:pct,roll:between(-38,38),pitch:pct,blinkL:between(0,100),blinkR:between(0,100),
 browL:pct,browR:pct,tiltL:pct,tiltR:pct,arch:pct,jaw:between(0,100),
 smile:pct,smirk:pct,wide:pct,pupil:between(-65,80),converge:between(-80,80),cheeks:pct,
 sweat:z.boolean(),teeth:z.boolean(),tongue:z.boolean()
})
const ease=z.enum(['smooth','linear','in','out','hold','cut'])
const place=opt({x:between(-50,150),foot:between(-50,150),height:between(3,250),angle:between(-360,360),opacity:unit,depth:between(-20,20)})
const port=z.string().regex(/^[A-Za-z0-9_-]{1,96}$/)
export const poseKey=z.strictObject({
 at:unit,ease:ease.optional(),view:index(8).optional(),reset:z.boolean().optional(),
 outfit:outfit.optional(),place:place.optional(),contact:port.optional(),
 body:bodySchema.optional(),hands:handsSchema.optional(),face:partialFace.optional()
})
const cameraKey=z.strictObject({at:unit,zoom:between(1,4),x:between(0,100).optional(),y:between(0,100).optional(),ease:ease.optional()})
const ordered=(item,max)=>z.array(item).min(1).max(max).refine(a=>a.every((t,i)=>!i||t.at>a[i-1].at),'Времена ключей должны возрастать')
export const poses=ordered(poseKey,20)
export const camera=ordered(cameraKey,12)
const performer=z.strictObject({
 actor,action:z.enum(Object.keys(dictionary.actions)),
 view:index(8).optional(),to:between(0,100).optional(),mood:z.enum(Object.keys(dictionary.moods)).optional(),
 prop:z.int().min(1).max(dictionary.objects.length-1).optional(),text:words(480).optional(),
 outfit:outfit.optional(),note:words(360).optional(),keys:poses.optional(),tracks:tracks.optional()
})
export const move=performer.refine(s=>s.action==='speak'?!!s.text:s.action!=='hold'||!!s.prop)
export const beat=performer.extend({
 seconds:between(.25,12),parallel:z.array(move).max(Object.keys(dictionary.actors).length-1).optional(),camera:camera.optional()
}).refine(s=>s.action==='speak'?!!s.text:s.action!=='hold'||!!s.prop)
 .refine(s=>{const group=[s,...(s.parallel||[])];return group.length===new Set(group.map(n=>n.actor)).size},'У героя два действия в одном такте')
export const shotPlan=z.strictObject({title:words(90),location:z.enum(Object.keys(dictionary.locations)),beats:z.array(beat).min(1).max(32)})
export const timing={maxSteps:32,maxSeconds:75,maxKeys:320}
export function checkScene(p,cast){
 const actions=p.beats.flatMap(b=>[b,...(b.parallel||[])])
 for(const a of actions){
   if(!a.tracks?.length)continue
   if(a.tracks.length>trackLimit)return 'У одного героя больше '+trackLimit+' движений в такте.'
   const issue=trackIssue(a.tracks)
   if(issue)return issue
 }
 if(actions.some(b=>!cast.includes(b.actor)))return 'Модель добавила героя, которого нет в составе.'
 if(p.beats.reduce((n,b)=>n+b.seconds,0)>timing.maxSeconds+.0001)return 'Разделите историю на сцены до 75 секунд.'
 if(actions.reduce((n,b)=>n+(b.keys?.length||0),0)>timing.maxKeys)return 'В сцене больше 320 ключей. Разделите историю на части.'
 return ''
}


// Compact, reusable source for new scenes. Deliberately excludes the request,
// model logs, previous workspaces, binary media and provider credentials.
export const storySource=z.strictObject({
 version:z.literal(1),
 plan:shotPlan.extend({
  cast:z.array(actor).min(1).max(Object.keys(dictionary.actors).length).refine(a=>a.length===new Set(a).size),
  provider:z.enum(['deepseek','local'])
 }).refine(plan=>!checkScene(plan,plan.cast)),
 summer:z.array(z.enum(['emil','timur'])).max(2),
 subtitles:z.boolean()
})
