import {z} from 'zod'

// Shared by the editor, the director and the headless renderer. No rig data or
// implementation code from a provider is ever evaluated.
export const channelNames = {
 legs:'Ноги', torso:'Корпус', arm:'Рука', hand:'Кисть', head:'Голова',
 eyes:'Глаза', brows:'Брови', mouth:'Рот'
}
const rows = [
 ['march','legs','Шаг на месте','Перенос опоры с пятки на носок'],
 ['jog','legs','Бег на месте','Две опоры и фаза полёта'],
 ['squat','legs','Присесть','Сгиб коленей с опорой на обе стопы'],
 ['breathe','torso','Вдох и выдох','Грудная клетка слегка поднимается'],
 ['lean','torso','Наклониться','Податься в выбранную сторону'],
 ['sway','torso','Перенести вес','Мягкое покачивание с возвратом'],
 ['raise','arm','Поднять руку','Поднять к уровню лица'],
 ['reach','arm','Протянуть руку','Вытянуть вперёд на уровне плеча'],
 ['wave','arm','Помахать','Поднять предплечье и качнуть запястьем'],
 ['present','arm','Предложить','Вывести локоть вперёд, подставить ладонь'],
 ['chest','arm','Рука к груди','Поднести кисть к сердцу'],
 ['salute','arm','К виску','Поднять кисть к виску'],
 ['guard','arm','Встать в защиту','Поднять руку к подбородку'],
 ['fist','hand','Сжать кулак','Собрать пальцы в кулак'],
 ['palm','hand','Раскрыть ладонь','Развести все пять пальцев'],
 ['thumbsUp','hand','Лайк','Вытянуть большой палец вверх'],
 ['point','hand','Указать','Вытянуть указательный палец'],
 ['peace','hand','Два пальца','Развести указательный и средний'],
 ['horns','hand','Коза','Вытянуть указательный и мизинец'],
 ['ok','hand','Окей','Сомкнуть большой и указательный'],
 ['fingerPlay','hand','Распальцовка','Сменить несколько знаков пальцами'],
 ['nod','head','Кивнуть','Лёгкий замах и кивок вниз'],
 ['shake','head','Покачать головой','Отрицательно повернуть голову'],
 ['tilt','head','Склонить голову','Склонить к плечу'],
 ['turn','head','Обернуться','Повернуть голову в сторону'],
 ['blink','eyes','Моргнуть','Закрыть и открыть веки'],
 ['glance','eyes','Перевести взгляд','Посмотреть в сторону'],
 ['browLift','brows','Приподнять брови','Удивлённо вскинуть брови'],
 ['smile','mouth','Улыбнуться','Мягко поднять уголки губ'],
 ['gasp','mouth','Ахнуть','Приоткрыть рот от неожиданности']
]
export const motions=rows.map(([id,channel,name,hint])=>({
 id,channel,name,hint,digits:channel==='hand',
 sided:channel==='arm'||channel==='hand',
 directed:['lean','turn','tilt','glance','sway','shake'].includes(id),
 cyclic:['march','jog','breathe','sway','blink','shake','nod'].includes(id)
}))
export const motionInfo=Object.fromEntries(motions.map(m=>[m.id,m]))
export const motionIds=motions.map(m=>m.id)
export const activeTracks=role=>(role.tracks??[]).filter(t=>!t.muted)
export const lane=t=>{
 const m=motionInfo[t.motion]
 if(m.sided)return m.channel+'.'+(t.side??'right')
 if(m.channel==='eyes')return t.motion
 return m.channel
}
export const laneName=t=>{
 const m=motionInfo[t.motion]
 const left=t.side==='left'
 if(m.channel==='arm')return left?'Левая рука':'Правая рука'
 if(m.channel==='hand')return left?'Левая кисть':'Правая кисть'
 if(m.channel==='eyes')return t.motion==='blink'?'Веки':'Взгляд'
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
   if(lane(other)===lane(t)&&(t.start??0)<(other.end??1)&&(t.end??1)>(other.start??0)){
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
