import {z} from 'zod'

const finite=(min,max)=>z.number().finite().min(min).max(max)
const angle=finite(-360,360)
const position=finite(-.2,1.2)
const landmarks=z.enum(["ear","otherEar","temple","forehead","crown","cheek","nose","mouth","chin","neck","chest","heart","waist","belt","hip","otherHip","shoulder","otherShoulder","thigh","otherThigh","knee","otherKnee","ankle","otherAnkle","otherHand","otherElbow","floor"])
const limbFields={
 upper:angle,lower:angle,roll:angle,bend:z.union([z.literal(-1),z.literal(1)]),
 to:z.union([landmarks,z.tuple([position,position])]),pin:z.boolean()
}
const arm=z.strictObject(limbFields).partial()
const leg=z.strictObject({
 ...limbFields,
 shoe:z.enum(['native','run','court','il','iv','an','tm','tm-resort','vl','aa','ak']),
 plant:z.enum(['ankle','sole','heel','toe','free']),
 rock:finite(-100,100),tip:finite(-14,21),flex:finite(-18,54)
}).partial()
const spine=z.strictObject({
 hip:finite(-180,180),waist:finite(-90,90),chest:finite(-65,65),neck:finite(-55,55),
 x:finite(-.45,.45),y:finite(-.45,.45)
}).partial()

export const bodySchema=z.strictObject({spine,ra:arm,la:arm,rl:leg,ll:leg}).partial()
export const bodyPrompt=`body — изменение скелета на ключе. Передавай только нужные части. ra/la — правая/левая рука самого героя, rl/ll — ноги. Во фронте правая рука слева. Координаты относятся к фигуре до зеркалирования слоя.
spine:{hip,waist,chest,neck,x,y}. Наклоны таза, поясницы, груди, шеи в градусах относительно предыдущего звена, плюс по часовой. x,y — сдвиг всей фигуры в долях кадра (±0.45).
Любая конечность:{upper,lower,roll,to,pin,bend}. upper и lower — направления плеча/бедра и предплечья/голени в кадре (0 вправо, 90 вниз, −90 вверх, 180 влево). roll — поворот кисти или стопы от нейтрали по часовой. Вместо углов задай to — цель центра хвата или опоры стопы. [x,y] в долях рамки 854×1012 от левого верхнего угла, центр [0.5,0.5], либо одно из имён ear, otherEar, temple, forehead, crown, cheek, nose, mouth, chin, neck, chest, heart, waist, belt, hip, otherHip, shoulder, otherShoulder, thigh, otherThigh, knee, otherKnee, ankle, otherAnkle, otherHand, otherElbow, floor. other — противоположная сторона. bend:1 или -1 выбирает сторону сгиба при наведении. pin:true закрепляет, false снимает опору. to закрепляет по умолчанию. Не переназначай руки на общем грифе.
Для ног есть plant:sole|heel|toe|ankle|free, rock от −100 (пятка) до 100 (носок), flex от −18 до 54 и tip от −14 до 21 сгибают подошву и мысок, shoe:native|run|court|il|iv|an|tm|tm-resort|vl|aa|ak. Пример {"spine":{"waist":9},"ra":{"to":"ear"},"ll":{"plant":"sole"}}.`

const arms=['ra','la']
const legs=['rl','ll']
const limbs=[...arms,...legs]
const names={ra:'Правая рука',la:'Левая рука',rl:'Правая нога',ll:'Левая нога'}
const plants={ankle:0,sole:1,heel:2,toe:3}
const rad=Math.PI/180
const norm=a=>((a+180)%360+360)%360-180
const toward=(s,e)=>Math.atan2(e[1]-s[1],e[0]-s[0])/rad
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const middle=(a,b)=>lerp(a,b,.5)
function point(p,x,y,theta){
 const a=theta*rad
 return [p[0]+x*Math.cos(a)-y*Math.sin(a),p[1]+x*Math.sin(a)+y*Math.cos(a)]
}
function note(notes,s){
 if(!notes.includes(s))notes.push(s)
}

// Offsets in the local head frame measured from the neutral drawings.
// Half-width at ears, ear height, crown, profile depth, ear offset, eyes, mouth.
const face={
 emil:[76,63,177,79,24,77,14],
 ilya:[68,64,217,80,15,91,36],
 ivan:[136,98,296,127,64,129,33],
 andrey:[92,75,257,93,27,97,15],
 timur:[76,58,227,81,19,78,17],
 koresh:[76,58,227,81,19,78,17],
 vlad:[71,62,205,69,27,86,30],
 askar:[70,84,241,80,12,102,46],
 'alpha-andrey':[79,67,229,88,18,90,19]
}
const yaw=[0,22.5,45,67.5,90,135,180,225,270,292.5,315,337.5]
export function facePoint(id,p,head,side,tag){
 const [width,ear,top,depth,back,eye,mouth]=face[id]
 const {u,q}=p
 const turn=yaw[q.turn]*rad
 const lift=u.hip+u.waist+u.chest+u.neck+u.head
 const project=(x,y,z)=>point(head,x*Math.cos(turn)-z*Math.sin(turn),-y,lift)
 switch(tag){
  case 'ear': return project(side*width,ear,-back)
  case 'otherEar': return project(-side*width,ear,-back)
  case 'temple': return project(side*width*.84,eye+10,depth*.44)
  case 'cheek': return project(side*width*.62,(ear+mouth)*.5,depth*.79)
  case 'forehead': return project(0,eye+(top-eye)*.32,depth*.76)
  case 'crown': return project(0,top-5,0)
  case 'nose': return project(0,ear,depth*1.08)
  case 'mouth': return project(0,mouth,depth)
  case 'chin': return project(0,-5,depth*.69)
 }
}
function targetAt(id,p,d,k,to){
 if(Array.isArray(to))return [854*to[0],1012*to[1]]
 const {body,limbs:b}=d.solution
 const right=k[0]==='r'
 const a=right?'ra':'la',o=right?'la':'ra'
 const l=right?'rl':'ll',r=right?'ll':'rl'
 const front=-Math.sin(p.view*Math.PI/4)
 const depth={emil:69,ilya:58,ivan:84,andrey:71,timur:69,koresh:69,vlad:96,askar:69,'alpha-andrey':76}[id]
 const lean=p.u.hip+p.u.waist+p.u.chest
 const chest=point(lerp(middle(b.la.s,b.ra.s),body.waist,.39),front*depth,0,lean)
 switch(to){
  case 'neck':return body.neck
  case 'chest':return chest
  case 'heart':return lerp(chest,b.la.s,.32)
  case 'waist':return point(lerp(body.waist,b[l].s,.4),front*depth*.74,0,p.u.hip+p.u.waist)
  case 'belt':return point(middle(body.waist,body.hip),front*depth*.9,0,p.u.hip)
  case 'hip':return b[l].s
  case 'otherHip':return b[r].s
  case 'shoulder':
  case 'otherShoulder':{
   // Tap the top of the sleeve with the fingers. Aiming the grip at the
   // centre of its own shoulder makes the wrist fold into the upper arm.
   const s=b[a].s,t=b[o].s
   const gap=Math.hypot(s[0]-t[0],s[1]-t[1])
   if(!arms.includes(k)||d.hands[a]?.q.prop)return to==='shoulder'?s:t
   const length=Math.hypot(b[a].e[0]-s[0],b[a].e[1]-s[1])
   if(to==='otherShoulder'&&gap>length*.7)return t
   const direction=gap>length*.72?Math.sign(t[0]-s[0]):Math.sign(front)|| (right?1:-1)
   return point(s,direction*length*.46,-length*.28,lean)
  }
  case 'thigh':return middle(b[l].s,b[l].e)
  case 'otherThigh':return middle(b[r].s,b[r].e)
  case 'knee':return b[l].e
  case 'otherKnee':return b[r].e
  case 'ankle':return b[l].w
  case 'otherAnkle':return b[r].w
  case 'otherHand':return d.hands[o]?.socket??b[o].w
  case 'otherElbow':return b[o].e
  case 'floor':return [b[l].w[0],Math.max(d.feet.ll.low,d.feet.rl.low)]
  default:return facePoint(id,p,body.head,right?-1:1,to)
 }
}

function copy(value){
 if(Array.isArray(value))return value.map(copy)
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,copy(v)]))
 return value
}
function release(api,id,p,k){
 if(!p.u[k].pin)return p
 if(legs.includes(k))return api.setFoot(id,p,k,{release:true,keepFloor:false})
 return p.u[k].anchor===2?api.gripPin(id,p,k,false):api.setPin(id,p,k,false)
}
const fk=q=>q.upper!==undefined||q.lower!==undefined
function side(c,bend){
 if(bend)c.pole=(c.reverse?-1:1)*bend
}
function applyShoe(api,id,p,k,q,plant,floor){
 const show=plant!==undefined||q.shoe!==undefined||q.rock!==undefined||q.flex!==undefined||q.tip!==undefined
 if(!show)return p
 const edit={}
 if(q.shoe!==undefined)edit.model=q.shoe
 if(plant!==undefined){
  edit.plant=plant
  if(plant&&floor!==undefined)edit.floor=p.u[k].pin&&p.u[k].anchor?p.u[k].aim[1]:floor
  if(q.rock!==undefined)edit.rock=q.rock
  p=api.setFoot(id,p,k,edit)
 }
 const shape=plant===undefined?edit:{}
 for(const key of ['rock','flex','tip'])if(q[key]!==undefined)shape[key]=q[key]
 // A plant operation resets toe articulation in the editor. Apply explicit
 // flexion afterwards without rolling the new anchor to a different contact.
 if(plant!==undefined)delete shape.rock
 if(Object.keys(shape).length)p=api.setFoot(id,p,k,shape)
 return p
}
function prepareSupports(api,id,p,body,notes){
 const delayed=new Set()
 const both=legs.every(k=>body[k]&&(body[k].plant||body[k].pin)&&!body[k].to)
 const feet=both?api.resolve(id,p).feet:null
 const floor=feet?Math.max(feet.ll.low,feet.rl.low):undefined
 for(const k of limbs){
  const q=body[k]
  if(!q)continue
  const free=q.pin===false||q.plant==='free'
  if(free)p=release(api,id,p,k)
  const attach=!free&&(q.pin||q.plant!==undefined)&&!q.to
  if(attach&&!p.u[k].pin&&fk(q))delayed.add(k)
  if(legs.includes(k)){
   const bind=!free&&q.plant!==undefined
   const plant=!delayed.has(k)&&(bind||q.to&&!p.u[k].pin||attach&&!p.u[k].pin)?plants[q.plant]??1:undefined
   p=applyShoe(api,id,p,k,q,plant,floor)
  }else if(attach&&!p.u[k].pin&&!delayed.has(k))p=api.gripPin(id,p,k)
  if(p.u[k].pin||q.to){
   if(fk(q))note(notes,names[k]+' — у опоры приоритет перед углами.')
   side(p.u[k],q.bend)
  }
 }
 return {p,delayed,floor}
}

const trunk=['hip','waist','chest','dx','dy']
function balanceFeet(api,id,p,body,d){
 if(!d||p.u.pair)return d
 // The regular shoe solver leaves the pelvis still when an arm is pinned.
 // A thinner sole may then require a few pixels of extra reach. Determine
 // the smallest downward shift and verify it against every fixed contact.
 let shift=0
 for(const k of legs){
  const c=p.u[k],b=d.solution.limbs[k]
  if(!c.pin||!c.anchor||body[k]?.to||b.drift<=.003)continue
  const dx=b.w[0]-b.s[0]+c.aim[0]-b.support[0]
  const dy=b.w[1]-b.s[1]+c.aim[1]-b.support[1]
  const radius=Math.hypot(b.w[0]-b.s[0],b.w[1]-b.s[1])
  if(dy<=0||Math.abs(dx)>=radius)continue
  shift=Math.max(shift,dy-Math.sqrt(radius*radius-dx*dx))
 }
 if(shift<.001||shift>48)return d
 const dy=p.u.dy+shift+.001
 const next=api.resolve(id,{...p,u:{...p.u,dy}})
 for(const k of limbs){
  if(p.u[k].pin&&!body[k]?.to&&next.solution.limbs[k].drift>d.solution.limbs[k].drift+.002)return d
 }
 p.u.dy=dy
 return next
}
function moveSpine(api,id,p,body,notes){
 const spine=body.spine??{},u=p.u
 const fixed=limbs.filter(k=>u[k].pin&&!body[k]?.to)
 const base=fixed.length?balanceFeet(api,id,p,body,api.resolve(id,p)):null
 const old=Object.fromEntries(trunk.map(key=>[key,u[key]]))
 const turns={}
 for(const key of ['hip','waist','chest','neck'])if(spine[key]!==undefined)u[key]=spine[key]
 if(spine.x!==undefined)u.dx=spine.x*854
 if(spine.y!==undefined)u.dy=spine.y*1012
 for(const k of fixed){
  const angle=body[k]?.roll
  if(angle===undefined)continue
  turns[k]=u[k].roll
  u[k].roll=norm(angle)
 }
 if(!base)return
 const changed=trunk.filter(key=>old[key]!==u[key])
 if(!changed.length&&!Object.keys(turns).length)return
 const goal=Object.fromEntries(changed.map(key=>[key,u[key]]))
 const fits=()=>{
  const solved=api.resolve(id,p).solution
  return fixed.every(k=>solved.limbs[k].drift<=base.solution.limbs[k].drift+.002)
 }
 if(fits())return
 // Only trim the requested changes, never move an existing handle.
 function fraction(t){
  for(const key of changed)u[key]=old[key]+(goal[key]-old[key])*t
  for(const [k,theta]of Object.entries(turns))u[k].roll=norm(theta+norm(body[k].roll-theta)*t)
 }
 let lo=0,hi=1
 for(let n=0;n<10;n++){
  const t=(lo+hi)*.5
  fraction(t)
  if(fits())lo=t
  else hi=t
 }
 fraction(lo)
 note(notes,'Движение ограничено для сохранения закреплённых опор.')
}

// Foot contact may lower the solved pelvis slightly. When a grip is added,
// the rig stops auto-adjusting that height, so record the offset on the key.
function settle(api,id,p,d){
 const u=p.u
 if(u.pair||u.la.pin||u.ra.pin||!legs.some(k=>u[k].pin&&u[k].anchor))return
 const free={...u,rl:{...u.rl,pin:false},ll:{...u.ll,pin:false}}
 const baseline=api.resolve(id,{...p,u:free}).solution.body.hip[1]
 const dy=d.solution.body.hip[1]-baseline
 if(Math.abs(dy)>.0001)u.dy+=dy
}

function forward(p,d,k,q,notes){
 const c=p.u[k]
 if(c.pin||q.to)return
 const b=d.solution.limbs[k]
 const upper=toward(b.s,b.e),lower=toward(b.e,b.w)
 const turn=norm((q.upper??upper)-upper)
 let fold=q.lower===undefined?0:norm(q.lower-lower-turn)
 if(q.lower!==undefined){
  const joint=norm(lower+fold-upper),limit=legs.includes(k)?151:153
  if(Math.abs(joint)>limit){
   fold+=Math.sign(joint)*limit-joint
   note(notes,names[k]+' — сгиб ограничен анатомическим пределом.')
  }
 }
 c.swing=norm(c.swing+turn)
 c.fold=norm(c.fold+fold)
 // A held prop keeps its orientation unless the wrist is explicitly turned.
 if(q.roll!==undefined||d.hands[k]?.q.prop){
  const theta=q.roll??b.thetaEnd
  c.roll=norm(c.roll+theta-b.thetaEnd-turn-fold)
 }
}
// A palm is a third link, not an arrow pointing away from the shoulder.
// Search both elbows and the hand axis together. The grip stays at goal while
// the drawn wrist is offset by the hand socket. Use the same two-bone limits
// as the layout engine, then solve the selected candidate on the real rig.
function reachHand(b,hand,goal,outward,q){
 const axis=toward(b.w,hand.socket)
 const palm=Math.hypot(hand.socket[0]-b.w[0],hand.socket[1]-b.w[1])
 const a=Math.hypot(b.e[0]-b.s[0],b.e[1]-b.s[1])
 const l=Math.hypot(b.w[0]-b.e[0],b.w[1]-b.e[1])
 const min=Math.sqrt(a*a+l*l+2*a*l*Math.cos(153*rad))
 const fixed=q.roll!==undefined||hand.q.prop||hand.q.flat
 const start=fixed?axis+norm((q.roll??b.thetaEnd)-b.thetaEnd):axis
 const n=100/Math.max(1,a)
 let best
 function tryAngle(angle,bend){
  const wx=goal[0]-b.s[0]-palm*Math.cos(angle*rad)
  const wy=goal[1]-b.s[1]-palm*Math.sin(angle*rad)
  const dist=Math.hypot(wx,wy)
  const d=Math.min(a+l,Math.max(min,dist))
  const ray=Math.atan2(wy,wx)
  const turn=Math.acos(Math.max(-1,Math.min(1,(a*a+d*d-l*l)/(2*a*d))))
  const ex=a*Math.cos(ray-bend*turn),ey=a*Math.sin(ray-bend*turn)
  const lower=Math.atan2(d*Math.sin(ray)-ey,d*Math.cos(ray)-ex)/rad
  const flex=Math.abs(norm(angle-lower))
  const prev=Math.hypot(b.s[0]+ex-b.e[0],b.s[1]+ey-b.e[1])*n
  const error=Math.abs(d-dist)*n
  // Prefer hanging elbows near the side, a relaxed wrist, and continuity.
  // Never trade a reachable grip for a marginally prettier arm.
  const cost=(error>0.005?1e6+error*error*40:0)+
    Math.pow(Math.max(0,ex*outward*n-14)*.72,2)+Math.pow(Math.max(0,-ey*n-6)*.66,2)+
    Math.pow(Math.max(0,flex-38)*1.8,2)+Math.pow(flex*.53,2)+
    Math.pow(prev*.16,2)+Math.pow(norm(angle-axis)*.031,2)
  if(!best||cost<best.cost)best={cost,angle,bend}
 }
 for(const bend of q.bend?[q.bend]:[1,-1]){
  if(fixed)tryAngle(start,bend)
  else{
   tryAngle(toward(b.s,goal),bend)
   for(let deg=-180;deg<180;deg+=12)tryAngle(deg,bend)
  }
 }
 if(!fixed)for(const step of [6,3,1.5,.75,.375]){
  const {angle,bend}=best
  tryAngle(angle-step,bend)
  tryAngle(angle+step,bend)
 }
 return {theta:norm(b.thetaEnd+best.angle-axis),bend:best.bend}
}
function pointHand(api,id,p,d,k,q,goal){
 const b=d.solution.limbs[k],hand=d.hands[k]
 const outward=b.s[0]<d.solution.body.hip[0]?1:-1
 const {theta,bend}=hand?reachHand(b,hand,goal,outward,q):{theta:q.roll??b.thetaEnd,bend:q.bend}
 const next=api.gripPin(id,p,k,goal)
 const c=next.u[k]
 c.roll=norm(theta)
 if(typeof q.to==='string'&&q.to!=='floor'&&c.layer==='auto'&&!next.opt.layers?.[k]){
  const rear=p.view>=3&&p.view<=5
  const far=p.view===2&&k==='ra'||p.view===6&&k==='la'
  const hidden=rear&&!['ear','otherEar','crown','hip','otherHip'].includes(q.to)||
   far&&!['otherEar','otherShoulder','otherHip'].includes(q.to)
  c.layer=hidden?'under':'over'
  next.opt.layers={...next.opt.layers,[k]:hidden?'back':'front'}
  next.opt.front={...next.opt.front,[k]:!hidden}
  next.opt.behind={...next.opt.behind,[k]:hidden}
 }
 side(c,bend)
 return next
}
function project(api,id,p,body,notes){
 const d=api.resolve(id,p)
 for(const k of limbs){
  const c=p.u[k],b=d.solution.limbs[k]
  if(!c.pin||b.drift<=.003)continue
  // The rig has already clamped the target to its two-bone annulus.
  // Persist the reachable contact, not the floating target outside it.
  if(body[k]&&Object.keys(body[k]).length){
   c.aim=b.support.slice()
   note(notes,names[k]+' — цель перенесена к доступной точке.')
  }else note(notes,names[k]+' — исходная опора вне досягаемости.')
 }
}
// A raised palm can cross the face. Clear its layer hint as soon as the
// arm drops, including on an unpinned key following a contact pose.
function faceDepth(id,p,d,cue){
 const next={...p.opt.overFace}
 const [radius,,height]=face[id]
 const head=d.solution.body.head
 const theta=p.u.hip+p.u.waist+p.u.chest+p.u.neck+p.u.head
 for(const k of arms){
  if(!next[k]&&!cue[k])continue
  const c=p.u[k]
  const palm=d.hands[k]?.socket??d.solution.limbs[k].w
  const [x,y]=point([0,0],palm[0]-head[0],palm[1]-head[1],-theta)
  const visible=!p.u.pair&&c.layer!=='under'&&c.layer!=='far'&&p.opt.layers?.[k]!=='back'
  const raised=Math.abs(x)<=radius+65&&y<48&&y>-height-78
  if(visible&&raised&&(next[k]||cue[k]?.to||cue[k]&&fk(cue[k])))next[k]=true
  else delete next[k]
 }
 if(next.ra||next.la)p.opt.overFace=next
 else delete p.opt.overFace
}
function checked(d){
 const finite=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
 if(!Object.values(d.solution.body).every(finite))return false
 for(const k of limbs){
  const b=d.solution.limbs[k]
  if(![b.s,b.e,b.w,b.support].every(finite)||!Number.isFinite(b.drift))return false
 }
 return legs.every(k=>Number.isFinite(d.feet[k]?.low))
}

export function poseBody(api,id,pose,body={},notes=[]){
 const cue=bodySchema.parse(body)
 let p=copy(pose)
 if(!Object.keys(cue).length){
  if(p.opt.overFace)faceDepth(id,p,api.resolve(id,p),cue)
  return p
 }
 if(p.u.pair){
  if(cue.ra||cue.la||Object.keys(cue.spine??{}).some(k=>k!=='neck')){
   note(notes,'Общий хват сохранён. Плечи, руки и корпус остались на месте.')
  }
  delete cue.ra
  delete cue.la
  if(cue.spine)cue.spine={neck:cue.spine.neck}
 }
 const supports=prepareSupports(api,id,p,cue,notes)
 p=supports.p
 moveSpine(api,id,p,cue,notes)
 const drawn=api.resolve(id,p)
 settle(api,id,p,drawn)
 for(const k of limbs)if(cue[k])forward(p,drawn,k,cue[k],notes)
 for(const k of supports.delayed){
  const q=cue[k]
  if(legs.includes(k))p=applyShoe(api,id,p,k,q,plants[q.plant]??1,supports.floor)
  else p=api.gripPin(id,p,k)
  if(q.roll!==undefined)p.u[k].roll=norm(q.roll)
  side(p.u[k],q.bend)
 }
 // Reference both hands to one snapshot. A cross-body cue must not depend
 // on which anatomical side was visited first.
 const targets=limbs.filter(k=>cue[k]?.to)
 if(targets.length){
  const ref=api.resolve(id,p)
  for(const k of targets){
   const q=cue[k],goal=targetAt(id,p,ref,k,q.to)
   if(arms.includes(k))p=pointHand(api,id,p,ref,k,q,goal)
   else{
    const c=p.u[k]
    c.aim=goal.slice()
    if(q.roll!==undefined)c.roll=norm(q.roll)
    side(c,q.bend)
   }
  }
 }
 project(api,id,p,cue,notes)
 for(const k of targets)if(cue[k].pin===false||cue[k].plant==='free')p=release(api,id,p,k)
 const final=api.resolve(id,p)
 if(!checked(final)){
  note(notes,'Поза не прошла проверку суставов, оставлен исходный силуэт.')
  return copy(pose)
 }
 if(targets.length||supports.delayed.size)settle(api,id,p,final)
 faceDepth(id,p,final,cue)
 return p
}
