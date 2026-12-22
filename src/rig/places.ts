import {z} from 'zod'
import {places} from './catalog'
import type {Spot} from './catalog'
export * from './catalog'
const ref=z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/)
export const dock=z.object({source:ref,id:ref,origin:z.tuple([z.number().min(-2400).max(3600),z.number().min(-2400).max(3600)]).optional(),full:z.number().min(100).max(3000).optional(),side:z.enum(['ra','la']).optional()})
export type Dock=z.infer<typeof dock>
declare module '../core/model'{
 interface Background{anchors?:Spot[]}
 interface Actor{dock?:Dock}
}
import type {Actor,Frame,Format,Layer,Background} from '../core/model'
import {formats,byLocation,clamp} from '../core/model'
import {action,neutral,gripPin,setHand,resolve} from './index'
import type {CharacterId,RigPoint,RigPose,RigRender,RigJoint} from './index'
export function markers(bg:Background):Spot[]{return bg.anchors??places[bg.source]?.points??[]}
export function cameraBox(bg:Background,format:Format) {
 const [w,h]=formats[format],src=byLocation.get(bg.source)
 const ratio=src?src.width/src.height:w/h
 const H=(bg.fit==='cover'?Math.max:Math.min)(w/ratio,h)*bg.zoom,W=H*ratio
 const x=(w-W)*bg.x,y=(h-H)*bg.y
 return {x,y,w:W,h:H,
  canvas:(px:number,py:number):RigPoint=>[bg.flip?w-(x+px*W):x+px*W,y+py*H],
  image:(cx:number,cy:number):RigPoint=>[clamp(((bg.flip?w-cx:cx)-x)/W,0,1),clamp((cy-y)/H,0,1)]
 }
}
// A tall background can otherwise put the anchor below a wide camera's field of view.
export function focusPoint(bg:Background,format:Format,p:Spot):Background{
 const [w,h]=formats[format],box=cameraBox(bg,format)
 const factor=Math.min(.91*h/(box.h*p.height),.95*w/(box.h*p.height*.6))
 const zoom=clamp(bg.zoom*Math.min(factor,1),.1,20)
 const s=cameraBox({...bg,zoom},format)
 const center=p.type==='seat'?p.y-p.height*.16:p.type==='bar'?p.y+p.height*.48:(p.feet?.[1]??p.y)-p.height*.45
 const u=p.type==='grip'&&p.feet?(p.x+p.feet[0])*.5:p.x
 const axis=(v:number,dim:number,size:number)=>Math.abs(dim-size)>.001?clamp((dim/2-v*size)/(dim-size),0,1):.5
 return {...bg,zoom,extend:zoom<1||bg.extend,x:axis(u,w,s.w),y:axis(center,h,s.h)}
}
const metrics=new Map<string,{full:number;feet:RigPoint;seat:RigPoint}>()
function measure(id:CharacterId,v:number){
 const key=id+v
 if(!metrics.has(key)){
  const d=resolve(id,neutral(id,v)),floor=floorY(d)
  const headY=d.solution.body.head[1]
  const top=Math.max(0,headY-({ivan:279,andrey:273,timur:226,koresh:226,ilya:227,'alpha-andrey':268,vlad:222,askar:241,emil:179}[id]))
  const hip=d.solution.body.hip
  metrics.set(key,{full:floor-top,feet:[hip[0],floor],seat:[hip[0],hip[1]+(id==='emil'?41:44)]})
 }
 return metrics.get(key)!
}
function floorY(scene:RigRender){
 return Math.max(scene.feet.ll?.low??0,scene.feet.rl?.low??0)||978
}
const distance=(a:RigPoint,b:RigPoint)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function reach(b:RigJoint){return distance(b.s,b.e)+distance(b.e,b.w)}
function restHands(p:RigPose,scene:RigRender,knees:Record<'ll'|'rl',RigPoint>){
 if(p.view===0||p.view===4)return
 const side={la:'ll',ra:'rl'} as const
 for(const k of ['la','ra'] as const){
  const palm=scene.hands[k]?.socket
  if(!palm||p.u[k].pin)continue
  const elbow=scene.solution.limbs[k].e,s=scene.solution.limbs[side[k]].s,e=knees[side[k]]
  const dx=e[0]-s[0]
  if(Math.abs(dx)<8)continue
  // Rotate forearm and hand together, landing the palm on the visible thigh.
  // The elbow stays fixed. The line of the thigh is bounded by the knee.
  const x=palm[0]-elbow[0],y=palm[1]-elbow[1]
  if(Math.abs(x)<1)continue
  const distanceToThigh=(a:number)=>{
   const u=clamp((elbow[0]+x*Math.cos(a)-y*Math.sin(a)-s[0])/dx,0,1)
   return elbow[1]+x*Math.sin(a)+y*Math.cos(a)-s[1]-u*(e[1]-s[1])+23
  }
  if(distanceToThigh(0)>-3)continue
  let lo=0,hi=.55
  const sign=Math.sign(x)
  for(let n=0;n<10;n++){
   const a=(lo+hi)/2
   if(distanceToThigh(sign*a)<0)lo=a
   else hi=a
  }
  p.u[k].fold+=sign*hi*180/Math.PI
 }
}
function seatFit(id:CharacterId,p:RigPose,point:Spot,seat:RigPoint,full:number){
 if(point.floor===undefined||point.floor<=point.y)return full
 const scene=resolve(id,p),bottom=floorY(scene),ratio=(point.floor-point.y)/point.height
 // Start with the seated drawing. Limit the scale change, then move both knees
 // by the same amount, preserving the shin, ankle rotation and near/far depth.
 const fit=clamp((bottom-seat[1])/ratio,full*.83,full*1.14)
 const dy=clamp(seat[1]+ratio*fit-bottom,-full*.09,full*.09)
 const knees={ll:scene.solution.limbs.ll.e,rl:scene.solution.limbs.rl.e}
 if(Math.abs(dy)>.001)for(const k of ['ll','rl'] as const){
  const bone=p.u[k],{s,e}=scene.solution.limbs[k]
  const x=e[0]-s[0],h=e[1]-s[1],length=Math.hypot(x,h)
  if(length<1||bone.pin)continue
  const projected=bone.lenA??1
  // The thigh in the frontal sitting pose is foreshortened. Recover some
  // visible length when the knee drops, without exceeding the standing bone.
  const y=clamp(h+dy,-length,length/Math.max(.25,projected))
  const span=Math.min(length/Math.max(.25,projected),Math.hypot(x,y))
  const r=Math.max(length,span)
  if(r>length)bone.lenA=Math.min(1,projected*r/length)
  const dx=(x<0?-1:1)*Math.sqrt(Math.max(0,r*r-y*y))
  const angle=Math.atan2(x*y-h*dx,x*dx+h*y)*180/Math.PI
  bone.swing+=angle
  bone.fold-=angle
  knees[k]=[s[0]+dx,s[1]+y]
 }
 restHands(p,scene,knees)
 return fit
}
function prepareAnchor(id:CharacterId,point:Spot,bg:Background,sourcePose?:RigPose){
 const view=point.view
 let p=neutral(id,view)
 if(sourcePose){
  p.outfit=sourcePose.outfit
  if(sourcePose.u.feet){
   for(const k of ['ll','rl'] as const){
    const f=sourcePose.u.feet[k]
    if(f?.model)p.u.feet={...p.u.feet,[k]:{model:f.model,rock:0,tip:0,flex:0,guide:false}}
   }
  }
  p.q={...sourcePose.q,turn:p.q.turn,roll:p.q.roll}
 }
 const me=measure(id,view),full=me.full
 if(point.type==='seat'){
  p=action(id,p,'sit')
  return {pose:p,origin:me.seat,full:seatFit(id,p,point,me.seat,full)}
 }
 const d=resolve(id,p),feet:RigPoint=[me.feet[0],floorY(d)]
 if(point.type==='stand')return {pose:p,origin:feet,full}
 const src=byLocation.get(bg.source)
 const aspect=src?src.width/src.height:1
 const unit=full/point.height
 const ref=point.feet??[point.x,point.floor??(point.y+.35*point.height)]
 const toLocal=([x,y]:RigPoint):RigPoint=>[feet[0]+(x-ref[0])*aspect*unit,feet[1]+(y-ref[1])*unit]
 const rightFirst=d.solution.limbs.ra.s[0]<d.solution.limbs.la.s[0]
 const grips:('ra'|'la')[]=rightFirst?['ra','la']:['la','ra']
 const bar=point.type==='bar'
 const target=toLocal([point.x,point.y])
 const index=target[0]<feet[0]?0:1
 const which=bar?grips:[grips[index]]
 const ends=bar?[toLocal(point.left??[point.x-.046,point.y]),toLocal(point.right??[point.x+.046,point.y])]:[target]
 if(bar){
  // Let the actor hang. Find one common vertical shift at which both wrists
  // can reach the bar, keeping the separation and slope of the two handles.
  const dy=Math.max(0,...which.map((k,i)=>{
   const arm=d.solution.limbs[k],dx=ends[i][0]-arm.s[0]
   const rise=Math.sqrt(Math.max(0,(reach(arm)*.975)**2-dx*dx))
   return arm.s[1]-rise-40-ends[i][1]
  }))
  for(const end of ends)end[1]+=dy
  target[1]+=dy
 }
 for(const [i,k]of which.entries()){
  const b=d.solution.limbs[k],goal=ends[i]
  p=setHand(id,p,k,{p:bar?'Гриф':'Хват',v:bar?(rightFirst?1:5):2})
  const arm=p.u[k]
  const away=!bar&&view>=3&&view<=5
  arm.layer=away?'under':'over'
  p.opt.layers={...(p.opt.layers as object),[k]:away?'back':'front'}
  const dx=goal[0]-b.s[0],dy=goal[1]-b.s[1],dist=Math.hypot(dx,dy)
  const direction=Math.atan2(-dx,dy)*180/Math.PI
  arm.roll=bar?(i?174:-174):dist>reach(b)*.85?direction:dx>0?-82:82
  p=gripPin(id,p,k,goal)
  // On rear views the neutral bend points up. Put the elbow below the grip.
  if(!bar)p.u[k].pole=index===0?1:-1
 }
 return {pose:p,origin:target,full}
}
export function anchorPose(id:CharacterId,point:Spot,bg:Background,sourcePose?:RigPose){
 return prepareAnchor(id,point,bg,sourcePose).pose
}
export function snap(actor:Actor,p:Spot,bg:Background,format:Format):Actor{
 const {pose,origin,full}=prepareAnchor(actor.character,p,bg,actor.rig)
 return attached({...actor,rig:pose,motion:undefined,dock:{id:p.id,source:bg.source,origin,full}},p,bg,format)
}
function attached(actor:Actor,p:Spot,bg:Background,format:Format){
 const camera=cameraBox(bg,format)
 const stored=actor.dock!
 const ref=measure(actor.character,actor.rig?.view??p.view)
 const full=stored.full??ref.full,origin=stored.origin??(p.type==='seat'?ref.seat:ref.feet)
 const scale=clamp(p.height*camera.h/full,.01,16)
 const [x,y]=camera.canvas(p.x,p.y)
 return {...actor,angle:0,flip:bg.flip,x:x-(bg.flip?-1:1)*scale*(origin[0]-427),y:y-scale*(origin[1]-506),scale}
}
export function placeActors(frame:Frame,format:Format):Layer[]{
 if(!frame.layers.some(l=>l.kind==='actor'&&l.dock))return frame.layers
 const bg=frame.bg,points=markers(bg)
 return frame.layers.map(l=>{
   if(l.kind!=='actor'||!l.dock||l.locked)return l
   const goal=l.dock.source===bg.source&&points.find(z=>z.id===l.dock?.id)
   return goal?attached(l,goal,bg,format):{...l,dock:undefined}
 })
}
