import base from './baseMotions.json' with {type:'json'}
import face from './faceMotions.json' with {type:'json'}
import hand from './handMotions.json' with {type:'json'}
import arm from './armMotions.json' with {type:'json'}
import leg from './legMotions.json' with {type:'json'}
import torso from './torsoMotions.json' with {type:'json'}
import props from './propMotions.json' with {type:'json'}
import dialogue from './dialogueMotions.json' with {type:'json'}
import {z} from 'zod'

// Shared by the editor, the director and the headless renderer. No rig data or
// implementation code from a provider is ever evaluated.
export const channelNames = {
 legs:'Ноги', torso:'Корпус', arm:'Рука', hand:'Кисть', head:'Голова',
 eyes:'Глаза', brows:'Брови', mouth:'Рот'
}

export const groupNames={...channelNames,props:'Предметы',dialogue:'Общение'}
const catalogs=[base,face,hand,arm,leg,torso,props,dialogue]
export const motions=catalogs.flatMap(source=>Object.entries(source).map(([id,m])=>({
 ...m,id,group:m.group??m.channel,digits:m.channel==='hand',sided:m.channel==='arm'||m.channel==='hand'||!!m.sided,
 directed:!!m.directed,cyclic:!!m.cyclic,keywords:m.keywords??''
})))
export const motionInfo=Object.fromEntries(motions.map(m=>[m.id,m]))
export const motionIds=motions.map(m=>m.id)
export const activeTracks=role=>(role.tracks??[]).filter(t=>!t.muted)
export const lane=t=>{
 const m=motionInfo[t.motion]
 if(m.channel==='arm'||m.channel==='hand')return m.channel+'.'+(t.side??'right')
 if(m.channel==='eyes')return m.lane
 return m.channel
}
// Coordinated gestures and objects control both the elbow and the grip.
// The other side and all facial channels are still independent.
export const lanes=t=>{
 const group=motionInfo[t.motion].group
 return group==='props'||group==='dialogue'?[lane(t),'hand.'+(t.side??'right')]:[lane(t)]
}
export const sharesLane=(a,b)=>lanes(a).some(l=>lanes(b).includes(l))
export const laneName=t=>{
 const m=motionInfo[t.motion]
 const left=t.side==='left'
 if(m.channel==='arm')return left?'Левая рука':'Правая рука'
 if(m.channel==='hand')return left?'Левая кисть':'Правая кисть'
 if(m.channel==='eyes')return m.lane==='blink'?'Веки':'Взгляд'
 return channelNames[m.channel]
}
export const track=z.strictObject({
 motion:z.enum(motionIds),side:z.enum(['left','right']).optional(),
 start:z.number().min(0).max(1).optional(),end:z.number().min(0).max(1).optional(),
 repeat:z.int().min(1).max(8).optional(),strength:z.number().min(.1).max(1.25).optional(),
 hold:z.boolean().optional(),muted:z.boolean().optional()
}).refine(t=>(t.end??1)>(t.start??0),'Конец движения должен быть позже начала.')
export const trackLimit=24
export function trackIssue(list){
 const current=activeTracks({tracks:list})
 for(let i=0;i<current.length;i++){
  const t=current[i]
  for(const other of current.slice(i+1)){
   if(sharesLane(other,t)&&(t.start??0)<(other.end??1)&&(t.end??1)>(other.start??0)){
    return laneName(t)+' — движения «'+motionInfo[t.motion].name+'» и «'+motionInfo[other.motion].name+'» пересекаются. Разведите их по времени или выключите одно из них.'
   }
  }
 }
 return ''
}
export const tracks=z.array(track).max(trackLimit).superRefine((list,ctx)=>{
 const message=trackIssue(list)
 if(message)ctx.addIssue({code:'custom',message})
})
