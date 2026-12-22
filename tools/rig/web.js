// The site and Figma use the same local coordinates. Only the public ids differ.
uniEmLoad()
const webCast=Object.fromEntries(caAvailable().map(a=>[a.slug,a.id]))
function webId(id) {
 const x=webCast[id]
 if(typeof x!=='string')throw Error('Неизвестный персонаж')
 return x
}
const webView=n=>Number.isInteger(n)&&n>=0&&n<8?n:1
function world(id,t) {
 const v=webView(t?.view),actor=webId(id)
 if(!t?.u)return caBlank(actor,v)
 const s=skCopyData(t)
 s.view=v;s.u.view=v;s.actor=actor;s.q=hdFrom(s.q);s.u.head=s.q.roll
 s.opt=s.opt||{};s.opt.hands=s.opt.hands||{la:'free',ra:'free'}
 return s
}
function webState(rec){
 const {actor,...s}=rec
 if(rec.u&&actor==='em')s.outfit=rec.outfit==='resort'?'resort':'classic'
 if(rec.u&&actor==='tm')s.outfit='resort'
 if(rec.u&&actor==='kr')s.outfit='classic'
 return s
}
function webNeutral(id,v=1){return webState(caBlank(webId(id),webView(v)))}
function webPresets(id){
 const actor=webId(id)
 if(actor==='em')return uniEmPresets().map(p=>({...p,pose:webState(p.pose)}))
 return caRole(actor).presets().map(p=>({id:String(p.id),name:p.name,pose:webState(caFrom(actor,p))}))
}
const webCycles=new Map()
function webCycle(id,kind,view){
 const v=webView(view),k=id+'/'+kind+'/'+v
 if(kind!=='run'&&kind!=='walk')throw Error('Нет такого цикла')
 if(!webCycles.has(k))webCycles.set(k,caLoop(webId(id),kind,v).map(webState))
 return skCopyData(webCycles.get(k))
}
function webResolve(id,pose){
 const s=world(id,pose),d=caDress(s)
 const layers=d.parts.slice()
 if(d.first>=0){
  const head=caHeadArt(s.actor,s.q),matrix=d.mat.face
  const face=head.layers.map(z=>({...z,paths:uniDPaths(z.paths,matrix)}))
  layers.splice(d.first,d.last-d.first+1,...face)
 }
 return {layers,solution:d.sol,pins:d.pins,hands:d.hands,feet:d.feet,pair:d.pair}
}
// Playback checks use the very same projection as caDress, without allocating
// the vector layers and facial paths for each in-between.
function webJoints(id,pose){
 const s=uniPrepare(world(id,pose))
 return skKinematics(caMeta(s.actor,s.view),s.u)
}
// Same local bottle geometry and head attachment as uniMotionDrink. Mirror
// the wrist offset, including the slot, when the right hand is active.
function webDrinkAnchors(id,pose,k){
 const s=uniPrepare(world(id,pose)),meta=caMeta(s.actor,s.view)
 const sol=skKinematics(meta,s.u),q=uniHandPose(s,k)
 const slot=q.prop===4&&uniHandAssetBank()?.props?.['4_'+q.v]?.slot
 if(!slot)throw Error('Для глотка нужна кисть с бутылкой.')
 const top=rot2(sub2([66,26],slot.pt),-hfNormal(q)-(slot.rot||0))
 const offset=mul2(sub2(add2(hfSocket(q),top),HF_PIN),meta.limbs[k].uniHand.size)
 if(k==='ra')offset[0]*=-1
 // Back-facing drawings have no mouth pin. Never project a missing point.
 const hidden=s.q.turn>=5&&s.q.turn<=7
 return {mouth:hidden?null:uniMotionMouth(s,sol),offset,upright:hfPairAngle(q)}
}
function webMove(id,pose,handle,p){
 const s=world(id,pose),u=s.u,meta=caMeta(s.actor,s.view),sol=skKinematics(meta,u)
 if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))return webState(s)
 const k=handle.slice(0,2)
 if(skLimbs.includes(k)){
  if(handle.endsWith('Bend')){
   const a=sol.limbs[k]
   if(u[k].pin)skUnpin(meta,u,k)
   u[k].swing=normalizeDeg(a.swing+ang(sub2(p,a.s))-ang(sub2(a.e,a.s)))
  }else{
   if(!u[k].pin)skPinTo(meta,u,k,0)
   u[k].aim=p.map(x=>clamp2(x,-560,1480))
  }
 }else if(handle==='hip'){
  u.dx=clamp2(u.dx+p[0]-sol.body.hip[0],-390,390)
  u.dy=clamp2(u.dy+p[1]-sol.body.hip[1],-380,380)
 }else if(sol.body[handle]){
  const pivot=sol.body[{waist:'hip',chest:'waist',neck:'chest',head:'neck'}[handle]]
  if(pivot){
   const key=handle==='head'?'head':handle==='neck'?'chest':'waist',limit={head:35,chest:24,waist:39}[key]
   u[key]=clamp2(u[key]+normalizeDeg(ang(sub2(p,pivot))-ang(sub2(sol.body[handle],pivot))),-limit,limit)
   if(key==='head')s.q.roll=u.head
  }
 }
 return webState(s)
}
function webSetPin(id,pose,k,enabled){
 const s=world(id,pose),meta=caMeta(s.actor,s.view)
 if(enabled&&!s.u[k].pin)skPinTo(meta,s.u,k,0)
 else if(!enabled&&s.u[k].pin)skUnpin(meta,s.u,k)
 return webState(s)
}
function webFace(pose,key,value){
 const s=skCopyData(pose)
 s.q=hdParam(s.q,key,value)
 s.u.head=s.q.roll;return s
}
function webAngle(id,pose,v){
 const rec=world(id,pose)
 if(v===rec.view)return webState(rec)
 return webState(uniCastView(rec,webView(v),true))
}
function webRetarget(from,to,pose){return webState(uniTransfer(world(from,pose),webId(to)))}
function webGestureList(id){
 const a=caRole(webId(id)),options=a.gestures?.()||{}
 return [...Object.entries(options).map(([id,name])=>({id,name})),...HA_GESTURES.filter(t=>!Object.values(options).includes(t)).map(t=>({id:t,name:t}))]
}
function webGesture(id,pose,k,v){return webState(uniSetHand(world(id,pose),k,v))}
// The studio samples the complete line directly on its timeline. Figma's
// one-clip key limit is kept for native face components only.
function webStory(id,p,kind,text){
 const rec=world(id,p)
 if(kind!=='line')return caStory(rec,kind,text).map(webState)
 const digits=['ноль','один','два','три','четыре','пять','шесть','семь','восемь','девять']
 const line=String(text||'').trim().replace(/[0-9]/g,k=>' '+digits[Number(k)]+' ')
 if(!line)throw Error('Введите текст реплики.')
 if(!/[а-яёa-z]/i.test(line))return [webState({...rec,len:4})]
 return hdStory(rec.q,kind,line,Infinity).map(x=>webState({...caWithQ(rec,x.q),len:x.len}))
}
const runtime={
 characters:caAvailable().filter(a=>SHOW_CAST||a.id==='em').map(a=>({id:a.slug,name:a.title})),
 action:(id,p,kind,t=1)=>webState(uniMotionPose(world(id,p),kind,t)),
 projectBone:(id,p,k,a,b,orient,lenA,lenB)=>webState(uniAngleBone(world(id,p),k,a,b,orient,lenA,lenB)),
 drinkAnchors:webDrinkAnchors,
 handViews:HF_VIEWS,props:uniPropNames(),shoePhases:FO_PH,poseGestures:HA_GESTURES,
 hand:(id,p,k)=>uniHandPose(world(id,p),k),
 setHand:(id,p,k,patch)=>webState(uniSetHand(world(id,p),k,patch)),
 grip:(id,p,k,prop)=>webState(uniGripPose(world(id,p),k,prop)),
 gripPin:(id,p,k,pin)=>webState(uniPinGrip(world(id,p),k,pin)),
 pair:(id,p,type,level,show,gap)=>webState(uniSetPair(world(id,p),type,level,show,gap)),
 handAllowed:k=>uniPropViews(k),
 shoes:(id,outfit)=>uniFeetModels(webId(id),outfit),
 foot:(id,p,k)=>{
   const s=world(id,p),b=s.u[k],raw=s.u.feet?.[k],opt=uniFOpt(s)
   const {q,slot,phase,dir}=uniFRoute(s.actor,s.view,k,raw,opt)
   return {...q,phase,view:slot,dir,plant:b.pin?b.anchor:undefined,floor:b.pin?b.aim?.[1]:undefined,follow:!!b.foFollow}
 },
 setFoot:(id,p,k,patch)=>webState(uniFeetChange(world(id,p),k,patch)),
 directions:skDirs8,turns:HD_D,moods:HD_MOODS,mouths:HD_MOUTH,
 neutral:webNeutral,presets:webPresets,cycle:webCycle,gestures:webGestureList,
 moveJoint:webMove,setGesture:webGesture,setFace:webFace,resolve:webResolve,kinematics:webJoints,
 changeView:webAngle,setPin:webSetPin,retarget:webRetarget,
 mixPose:(id,a,b,t)=>webState(caMix(world(id,a),world(id,b),t,'linear')),
 story:webStory
}
export default runtime
