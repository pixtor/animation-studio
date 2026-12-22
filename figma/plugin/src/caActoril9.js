// Повороты костей — в градусах относительно нуля текущего ракурса.
// Проекция меняет видимую длину, а не длину исходной кости.
function ilPoseAt(meta,u,k,e,w,end){
 const [S,E,W]=meta.limbs[k].points
 const {s,theta}=skKinematics(meta,u).limbs[k],c=u[k]
 const a=ilDelta(ilAngle(s,e)-ilAngle(S,E)-theta)
 const b=ilDelta(ilAngle(e,w)-ilAngle(E,W)-a-theta)
 c.swing=a;c.fold=b;c.roll=ilDelta(end-a-b-theta)
 c.lenA=ilClip(ilNorm(ilSub(e,s))/ilNorm(ilSub(E,S)),.12,1.08)
 c.lenB=ilClip(ilNorm(ilSub(w,e))/ilNorm(ilSub(W,E)),.12,1.08)
 return c
}
function ilFrame(id,name,view,headView,face,hands,angles,joints){
 const meta=ilMeta(view),u=Object.assign(skNeutral(view),angles),opt={headView,face,hands,layers:{}}
 for(const k of Object.keys(joints||{})){
  const [x,y,a,b,w,r]=joints[k]
  ilPoseAt(meta,u,k,ilHome(x,y),ilHome(a,b),w)
  if(r)opt.layers[k]=r
 }
 return {id,name,view,u,opt}
}
function ilPresets(){
 const stance=ilFrame('stand','Слушает',1,.5,{browL:14,gazeX:-38,gazeY:24},{ra:'free',la:'free'},{head:-2},{})
 const digit=ilFrame('one','Один!',0,.5,{mouth:10,gazeX:-50,gazeY:24,browR:39,browL:12,smile:-27},{ra:'one',la:'free'},{head:-5},
  {ra:[-144,441,-209,352,171,'front']})
 const text=ilFrame('message','Печатает',0,0,{mouth:14,gazeX:-23,gazeY:98,browL:18,browR:23,pitch:100,smile:5},{ra:'phone',la:'text'},{waist:-1,chest:-1,head:-5},
  {ra:[-147,441,-61,385,180,'front'],la:[84,452,-1,388,180,'front']})
 const talk=ilFrame('offer','Во! Совсем другой человек',0,7.5,{mouth:4,wide:36,gazeX:54,gazeY:73,browL:64,browR:38,tiltR:-20,pitch:5},{ra:'free',la:'offer'},{waist:-3,neck:-2,head:6},
  {la:[178,370,275,362,-89,'front'],ll:[82,737,40,928,4]})
 const laugh=ilFrame('laugh','Хохочет',1,1,{mouth:11,jaw:90,blinkL:100,blinkR:100,browR:41,browL:35,arch:80,cheeks:51,pitch:-38},{ra:'phone',la:'free'},{waist:4,chest:3,head:8},
  {ra:[-97,434,-175,482,139,'front'],la:[145,432,51,481,89,'front']})
 const walking=ilCycle('walk',7)[0]
 walking.id='walk';walking.name='Оборачивается на ходу';walking.opt.headView=.5
 walking.opt.face={mouth:1,gazeX:-76,gazeY:-12,browR:57,browL:35}
 return [stance,digit,text,talk,laugh,walking]
}
function ilKnee(a,b,x,y){
 const l=ilClip(Math.hypot(x,y),Math.abs(a-b)+.02,a+b-.04)
 const y1=(a*a+l*l-b*b)/(2*l),z=Math.sqrt(Math.max(0,a*a-y1*y1))
 return [(x*y1+y*z)/l,(y*y1-x*z)/l]
}
function ilGaitLeg(meta,V,key,u,opt,run,i){
 const A=ilSide(V,key),q=skKinematics(meta,u).limbs[key],{s}=q
 const [S,E,W]=meta.limbs[key].points,a=ilNorm(ilSub(E,S)),b=ilNorm(ilSub(W,E))
 const fwd=run?[71,-3,-88,-172,-183,-121,-21,68][i]:[106,53,0,-54,-109,-62,19,94][i]
 const roll=run?[0,0,-32,-53,-69,-69,-38,-2][i]:[8,0,0,-5,-16,-31,-12,6][i]
 const d=V.dir,p=V.edge?1:V.oblique?.735:0,face=V.back?-1:1
 const toe=ilRot([-97,41],roll),heel=ilRot([40,42],roll)
 const support=run?i<3:i<=4
 const Y=support?995-Math.max(48,toe[1],heel[1]):(run?[0,0,0,822,770,766,815,885]:[0,0,0,0,0,876,902,925])[i]
 const [kz,ky]=ilKnee(a,b,fwd,Y-s[1])
 const drift=A.screen*(V.edge?0:V.oblique?4:8)
 const zScale=V.edge?0:V.oblique?.58:1
 const depthY=fwd*(run?.063:.059)*face*zScale
 const kneeOut=A.screen*(V.edge?0:V.oblique?.025:.063)*Math.max(0,kz)
 const joint=[s[0]-kz*d*p+drift*.51+kneeOut,s[1]+ky+kz*.045*face*zScale]
 const w=[s[0]-fwd*d*p+drift,Y+depthY+(V.oblique?(A.near?1:-1)*2:0)]
 if(!V.oblique&&!V.edge){
  joint[1]=Math.min(joint[1],w[1]-(run?69:105))
  joint[0]=s[0]+A.screen*(run?12:8)
 }
 ilPoseAt(meta,u,key,joint,w,roll*d*(V.edge?1:V.oblique?.83:.15))
 const showSole=V.back?ilClip((-roll-9)/55):ilClip((roll-4)/8)
 if(showSole>0)opt.soles[key]=showSole*(V.back?100:38)
}
function ilGaitArm(meta,V,key,u,opt,run,i){
 const A=ilSide(V,key),{s}=skKinematics(meta,u).limbs[key]
 const [S,E,W]=meta.limbs[key].points,a=ilNorm(ilSub(E,S)),b=ilNorm(ilSub(W,E))
 const angle=run?[-42,-30,-7,8,19,6,-21,-40][i]:[-23,-12,-4,5,14,9,0,-12][i]
 const end=run?[31,49,78,109,122,104,75,43][i]:[-5,1,18,30,39,26,14,-1][i]
 const d=V.dir,p=V.edge?1:V.oblique?.75:0
 const z=V.edge?0:V.oblique?.43:1
 const sx=angle*ilRad,ex=end*ilRad
 const lift=ilClip((end-12)/108)
 const bend=A.screen*(run?35-20*lift:25)
 const e=[s[0]-a*Math.sin(sx)*p*d+z*bend,s[1]+a*Math.cos(sx)]
 const shift=A.screen*(run?5-58*lift:11-16*lift)
 const w=[e[0]-b*Math.sin(ex)*p*d+z*shift,e[1]+b*Math.cos(ex)+z*lift*9]
 const layer=run?i>1&&i<6:i>1&&i<7
 const reverse=V.back?!layer:layer
 opt.layers[key]=V.edge||V.oblique?A.near?'front':'back':reverse?'front':'back'
 opt.hands[key]=run?'fist':'free'
 const wrist=V.edge||V.oblique?(end-(run?5:9))*d*(V.edge?1:.86):
    (run?ilMix(8,137,lift):13)*A.screen*(V.back?-1:1)
 ilPoseAt(meta,u,key,e,w,wrist)
}
function ilCycle(name='walk',view=1){
 const meta=ilMeta(view),V=ilView(view),run=name==='run',n=run?'Бег':'Ходьба'
 const out=[]
 for(let i=0;i<8;i++){
   const u=skNeutral(view),headView=view,face=run?{tiltR:21,tiltL:19,browL:-10,browR:-10,gazeY:15,mouth:1}:{gazeY:12}
   const opt={headView,face,hands:{},soles:{},layers:{}}
   const profile=V.edge?1:V.oblique?.71:0,depth=V.edge?0:V.oblique?.55:1
   const wave=(i>3?-1:1)*[.6,1,.62,.23][i%4]
   u.dy=(run?[24,43,9,-4]:[16,24,6,0])[i%4]
   u.dx=depth*wave*(V.back?1:-1)*(run?10:7)
   u.waist=-(run?7.2:1.55)*V.dir*profile+wave*depth*1.35
   u.chest=-(run?2.8:.35)*V.dir*profile
   u.head=(run?4.7:1.35)*V.dir*profile-wave*depth*1.4
   for(const side of ['r','l']){
    const j=(i+(side==='l'?4:0))%8
    ilGaitLeg(meta,V,side+'l',u,opt,run,j)
    ilGaitArm(meta,V,side+'a',u,opt,run,j)
   }
   if(!V.edge&&!V.oblique)opt.forwardLeg=(i<2||i>5)!==V.back?'rl':'ll'
   out.push({id:name+'-'+(i+1),name:n+' · 0'+(i+1),view,u,opt})
 }
 return out
}
