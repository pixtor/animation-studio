// Helpers for projected poses. End orientation is absolute in the local, upright stage.
// The drawable pieces, attachment axes and contact geometry always come from the actor.
function uniAngleBone(rec,k,a,b,orient=0,upper=1,lower=1){
 const meta=caMeta(rec.actor,rec.view),m=meta.limbs[k],u=rec.u,c=u[k],p=m.points;
 const spine=m.leg?u.hip:u.hip+u.waist+u.chest
 if(c.pin)skUnpin(meta,u,k)
 const bend=normalizeDeg(a-uniRootDirection(p)-spine)
 c.swing=bend;c.fold=normalizeDeg(b-ang(sub2(p[2],p[1]))-spine-bend)
 c.roll=normalizeDeg(orient-spine-c.swing-c.fold-(m.uniHand?ang(m.uniHand.y)-90:0))
 c.lenA=upper;c.lenB=lower
 return rec
}
function uniSeatPose(source){
 const rec=skCopyData(source),v=rec.view,u=rec.u
 const direction=v>4?1:v===0||v===4?0:-1
 const profile=v===2||v===6,rear=v>=3&&v<=5
 const kNear=direction>0?'ra':'la'
 const id=rec.actor
 const outward=profile?1:.76
 const short=id==='an'||id==='aa'
 u.waist=-direction*(profile?7:4);u.chest=-direction*2;u.neck=direction*3
 rec.label='Сидит · '+skDirs8[v]
 delete rec.gait
 for(const [i,k]of skFeet.entries()){
  const near=skHands[i]===kNear
  const side=(i?1:-1)*(rear?-1:1)
  const sec=direction||side
  const dy=direction?near?16:12:0
  const a=direction?(sec<0?180:0)+sec*dy:90-side*24
  const b=90+sec*(near?2:11)
  const long=direction?outward*(near?.95:.85):.38
  uniAngleBone(rec,k,a,b,0,long,near?1:.97)
 }
 if(direction)rec.opt.forwardLeg=kNear==='la'?'ll':'rl'
 delete rec.opt.seat
 for(const [i,k]of skHands.entries()){
  const near=k===kNear,side=(i?1:-1)*(rear?-1:1)
  const sec=direction||side
  const a=direction?90+sec*(near?1:6):90-side*5
  const b=direction?90-sec*(near?54:51):90+side*23
  const wrist=direction?-sec*(near?48:32):side*18
  uniAngleBone(rec,k,a,b,wrist,short?.98:1,short?1:.95)
  if(!rec.u.fingers?.[k]){
   const t=hfBasePose('Свободная кисть',!direction?(side===1?2:8):near?2:16,uniHandSide(k))
   rec.u.fingers={...rec.u.fingers,[k]:t}
  }
  if(!rear&&(near||!profile))uniHandFront(rec,k)
 }
 return rec
}
function uniMotionPose(original,action,t=1){
 const rec=skCopyData(original),x=clamp2(t),s=Math.sin(Math.PI*x),s2=s*s
 const right=rec.view>4, k=right?'la':'ra',d=right?-1:1
 const u=rec.u
 if(action==='sit')return uniSeatPose(rec)
 if(action==='jump'){
   const take=clamp2((x-.22)/.56),fly=Math.sin(take*Math.PI),fold=1-Math.abs(2*x-1)
   const dip=Math.pow(Math.sin(clamp2((x-(x>.5?.77:0))/.23)*Math.PI),2)
   u.dy+=dip*33-fly*117
   for(const [i,key]of skFeet.entries()){
    const n=i?-1:1
    uniAngleBone(rec,key,90+n*(2+18*dip+13*fly),90-n*(20*dip+18*fly),n*fly*10,1,1)
    const a=skHands[i]
    uniAngleBone(rec,a,90+n*(9+118*fly-2*dip),90+n*(1+140*fly-7*dip),n*(130*fly-10*dip))
   }
   rec.label='Прыжок';return rec
 }
 if(action==='wave'||action==='like'||action==='point'){
   const waving=action==='wave',point=action==='point'
   const rise=hdEase(clamp2(Math.min(x,1-x)*(waving?3.5:4.2)))
   const wag=waving?Math.sin((x-.5)*Math.PI*6)*rise:0
   const spread=waving?72:point?88:21,fore=waving?166:point?96:99
   uniAngleBone(rec,k,90+d*(6+rise*spread),90+d*(4+rise*fore+13*wag),d*(rise*fore+23*wag),1,1)
   if(rise>.22){
     const gesture=point?'1':waving?'5':'Лайк'
     const q=hfBasePose(gesture,point?3:5,uniHandSide(k))
     u.fingers={...u.fingers,[k]:q};uniHandFront(rec,k)
   }
   rec.q.roll=u.head=2*d*s
   rec.label=waving?'Приветствие':point?'Показывает':'Лайк'
   return rec
 }
 if(action==='lift')return uniSetPair(rec,'bar',s2*94,false,0)
 if(action==='pullup')return uniSetPair(rec,'rail',96*s2,false,0)
 if(['curl','phone','drink'].includes(action))return uniMotionGrip(rec,action,x)
 return rec
}
