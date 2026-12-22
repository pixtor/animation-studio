import {gripPin,mixPose,neutral,resolve,setFace,setFoot,setHand} from '../index'
import type {CharacterId,RigPoint,RigPose,RigRender} from '../types'

const feet=['rl','ll'] as const
const hands=['ra','la'] as const
const rad=Math.PI/180
const dist=(a:RigPoint,b:RigPoint)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const jointLength=(d:RigRender,k:'ra'|'la'|'rl'|'ll')=>{
 const b=d.solution.limbs[k]
 return dist(b.s,b.e)+dist(b.e,b.w)
}
function relative(a:RigPoint,b:RigPoint):RigPoint{return [a[0]-b[0],a[1]-b[1]]}
function plus(a:RigPoint,b:RigPoint):RigPoint{return [a[0]+b[0],a[1]+b[1]]}
function rotate(a:RigPoint,angle:number):RigPoint{
 const c=Math.cos(angle*rad),s=Math.sin(angle*rad)
 return [a[0]*c-a[1]*s,a[0]*s+a[1]*c]
}

type Setup={
 id:CharacterId
 base:RigPose
 pelvis:RigPoint
 center:RigPoint
 top:RigPoint
 farArm:{offset:RigPoint,wrist:RigPoint,length:number}
 depth:number
 drop:number
 leg:Record<'rl'|'ll',{offset:RigPoint,length:number,ankle:RigPoint}>
}
const prepared=new Map<CharacterId,Setup>()
const toes={rl:[616,384],ll:[722,450]} satisfies Record<'rl'|'ll',RigPoint>
const palms={ra:[110,661],la:[428,698]} satisfies Record<'ra'|'la',RigPoint>

function incline(set:Setup,t:number){
 const p=setFace(set.base,'emo',t<.45?1:3),u=p.u
 // Procedural clips may fall between the nine indexed source phases.
 p.opt.pushupDepth=t
 const shoulder=plus(set.top,[-(set.id==='ivan'||set.id==='andrey'?8:28)*t,set.drop*t])
 const axis=relative(set.center,shoulder)
 const pitch=Math.atan2(axis[1],axis[0])/rad
 u.hip=-90+pitch
 u.waist=0
 u.chest=0
 u.neck=68+12*t
 u.head=p.q.roll=(set.id==='ivan'?-6-9*t:-12-15*t)-u.hip-u.neck
 p.q.blinkL=p.q.blinkR=Math.max(0,Math.min(100,250*t-109))
 p.q.sweat=t>=.5
 // The far elbow recedes behind the torso, projecting on the sleeve.
 const {offset:[sx,sy],wrist,length}=set.farArm
 const origin=plus(plus(shoulder,[-.82*sx,-.24*sx]),rotate([.78*sy,0],pitch))
 u.ra.lenA=u.ra.lenB=Math.min(1,1.005*dist(origin,wrist)/length)
 const hip=plus(shoulder,rotate([set.depth,0],pitch))
 function legBase(k:'rl'|'ll'):RigPoint{
  const [x,y]=set.leg[k].offset
  return plus(plus(hip,[-.91*x,-.56*x]),rotate([.78*y,0],pitch))
 }
 // Short legs reach their full projected length sooner. Keep the planted
 // toes and move the pelvis towards them rather than stretching the legs.
 for(const k of feet){
  const leg=set.leg[k],[x,y]=relative(leg.ankle,legBase(k))
  const span=Math.sqrt(Math.max(0,(leg.length*.996)**2-y*y))
  hip[0]+=Math.max(0,x-span)
 }
 u.dx=hip[0]-set.pelvis[0]
 u.dy=hip[1]-set.pelvis[1]
 for(const k of feet){
  const c=u[k],leg=set.leg[k]
  const ratio=1.001*dist(legBase(k),leg.ankle)/leg.length
  c.lenA=c.lenB=Math.min(1,ratio)
  c.projLock=true
  c.pole=-1
 }
 return p
}

function setup(id:CharacterId):Setup{
 let p=neutral(id,3)
 const rest=resolve(id,p),pelvis=rest.solution.body.hip
 p.q.turn=2
 p.label='Отжимание в три четверти'
 p.opt.layers={ra:'back',la:'front'}
 p.opt.behind={ra:true,la:false}
 p.opt.front={ra:false,la:true}
 p.opt.forwardLeg='ll'
 for(const k of hands){
  const near=k==='la'
  p=setHand(id,p,k,{p:'Ладонь',v:near?8:2,flat:true,prop:0})
  p=gripPin(id,p,k,palms[k])
  const c=p.u[k]
  c.layer=near?'over':'under'
  c.roll=near?83:85
  c.pole=1
  c.projLock=true
 }
 for(const k of feet){
  const dir=k==='ll'?'Упор ¾ · ближняя':'Упор ¾ · дальняя'
  p=setFoot(id,p,k,{plant:3,rock:0,follow:false,keepFloor:false})
  p=setFoot(id,p,k,{dir,view:1,angle:0})
  p.u[k].aim=toes[k]
 }
 const art=resolve(id,p)
 function leg(k:'rl'|'ll'){
  const contacts=art.feet[k]!.contacts
  const ankle=plus(toes[k],relative(contacts[0],contacts[3]))
  return {ankle,length:jointLength(rest,k),offset:relative(rest.solution.limbs[k].s,pelvis)}
 }
 const legs={rl:leg('rl'),ll:leg('ll')}
 const center:RigPoint=[(legs.rl.ankle[0]+legs.ll.ankle[0])/2,(legs.rl.ankle[1]+legs.ll.ankle[1])/2]
 const a=rest.solution.limbs.ra.s,b=rest.solution.limbs.la.s
 const mid:RigPoint=[(a[0]+b[0])/2,(a[1]+b[1])/2]
 const depth=(pelvis[1]-mid[1])*.78
 const farHand=art.hands.ra!
 const farArm={offset:relative(a,mid),wrist:plus(palms.ra,relative(farHand.wrist,farHand.socket)),length:jointLength(rest,'ra')}
 const x=298
 let y=0,bottom=Infinity
 for(const k of hands){
  const [sx,sy]=relative(rest.solution.limbs[k].s,mid)
  const hand=art.hands[k]!
  const [wx,wy]=plus(palms[k],relative(hand.wrist,hand.socket))
  const [ox,oy]=plus([-.82*sx,-.24*sx],rotate([.78*sy,0],-16))
  const reach=jointLength(rest,k)*.98
  const dx=wx-x-ox
  y=Math.max(y,wy-oy-Math.sqrt(Math.max(0,reach*reach-dx*dx)))
  bottom=Math.min(bottom,wy-oy-79)
 }
 Object.assign(p.u,{pushup:true})
 return {id,base:p,farArm,pelvis,center,leg:legs,depth,top:[x,y],drop:Math.min(bottom-y,id==='ivan'?86:112)}
}

/** Three-quarter push-up. The pose contains all four fixed contact points. */
export function pushup(id:CharacterId,t:number):RigPose{
 let set=prepared.get(id)
 if(!set){set=setup(id);prepared.set(id,set)}
 return incline(set,Number.isFinite(t)?Math.max(0,Math.min(1,t)):0)
}

function phase(x:unknown):x is number{
 return typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1
}

/** Rebuild the unedited exercise before transferring author edits to another cast member. */
export function pushupSource(id:CharacterId,pose:RigPose):RigPose|undefined{
 if(pose.view!==3||!('pushup' in pose.u)||pose.u.pushup!==true)return
 const {pushupDepth:t,pushupMix:mix}=pose.opt
 if(!phase(t))return
 if(!Array.isArray(mix)||mix.length>256)return pushup(id,t)
 // Replay uniPushBlend's flat sequence in the original evaluation order.
 const stack:RigPose[]=[]
 for(const key of mix){
  if(phase(key))stack.push(pushup(id,key))
  else if(Array.isArray(key)&&key.length===1&&phase(key[0])&&stack.length>1){
   const b=stack.pop()!,a=stack.pop()!
   stack.push(mixPose(id,a,b,key[0]))
  }else return pushup(id,t)
 }
 return stack.length===1?stack[0]:pushup(id,t)
}
