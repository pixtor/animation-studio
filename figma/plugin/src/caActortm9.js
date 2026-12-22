// Состояния сборки. Меняем углы у суставов, длины — только в глубину кадра.
function tmPose(id,name,view,headView,face,hands,angles,joints){
 const meta=tmMeta(view),u=Object.assign(skNeutral(view),angles),opt={headView,face,hands,layers:{}}
 for(const k of Object.keys(joints||{})){
  const [x,y,a,b,w,r]=joints[k]
  ilPoseAt(meta,u,k,ilHome(x,y),ilHome(a,b),w)
  if(r)opt.layers[k]=r
 }
 return {id,name,view,u,opt}
}
function tmPresets(){
 const stance=tmPose('stand','Слушает',1,1,{browL:12,browR:6,gazeX:0,gazeY:18,smile:-13},{ra:'free',la:'free'},{head:-1},{})
 const quiet=tmPose('quiet','Тише!',0,.5,{mouth:0,browL:38,browR:-8,gazeX:87,gazeY:61,smirk:8,pitch:14},{ra:'quiet',la:'free'},{head:-4,waist:-1},
   {ra:[-135,425,-60,331,-168,'front']})
 const coffee=tmPose('coffee','Кофе',1,1,{mouth:1,blinkL:100,blinkR:100,pitch:55,browL:13,browR:8},{ra:'cup',la:'free'},{waist:2,head:-8},
   {ra:[-157,414,-140,306,-175,'front'],rl:[-61,744,37,869,-56]})
 coffee.opt.forwardLeg='rl'
 const offer=tmPose('offer','Объясняет',1,.5,{mouth:16,jaw:46,gazeX:-55,gazeY:12,tiltL:-51,tiltR:-43,browR:20,cheeks:11},{ra:'offer',la:'free'},
  {waist:3,head:-11},{ra:[-132,465,-192,394,103,'front'],rl:[-58,747,14,879,-53]})
 offer.opt.forwardLeg='rl'
 const laugh=tmPose('laugh','Смеётся',0,.5,{mouth:11,jaw:79,wide:5,blinkL:100,blinkR:100,browR:15,browL:31,cheeks:100,pitch:-11},
  {ra:'cross',la:'cross'},{waist:3,head:-11},{ra:[-88,461,18,402,-112,'front'],la:[117,470,8,425,110,'front']})
 const lap=tmPose('laptop','Работает за ноутбуком',1,1,{mouth:0,gazeX:-63,gazeY:97,pitch:100,smile:20,browL:17,browR:12},
  {ra:'type',la:'type'},{dy:94,waist:-6,chest:-4,head:-6},{ra:[-144,564,-100,603,-76,'front'],la:[129,548,42,606,88,'front'],rl:[-166,757,-161,936,0],ll:[-56,765,-39,939,0]})
 lap.opt.prop='laptop'
 return [stance,quiet,coffee,offer,laugh,lap]
}
function tmCycle(name='walk',view=1){
 const meta=tmMeta(view),V=ilView(view),run=name==='run',n=run?'Бег':'Ходьба'
 const out=[]
 for(let i=0;i<8;i++){
   const u=skNeutral(view),headView=view,face=run?{tiltR:17,tiltL:19,browL:-11,browR:-18,gazeY:10,mouth:1}:{gazeY:7,smile:-8}
   const opt={headView,face,hands:{},soles:{},layers:{}}
   const profile=V.edge?1:V.oblique?.71:0,depth=V.edge?0:V.oblique?.55:1
   const wave=(i>3?-1:1)*[.6,1,.62,.23][i%4]
   u.dy=(run?[23,43,9,-4]:[16,24,6,0])[i%4]
   u.dx=depth*wave*(V.back?1:-1)*(run?9:6)
   u.waist=-(run?6.24:1.75)*V.dir*profile+wave*depth*1.35
   u.chest=-(run?2.36:.52)*V.dir*profile
   u.head=(run?4.7:1.35)*V.dir*profile-wave*depth*1.4
   for(const side of ['r','l']){
    const j=(i+(side==='l'?4:0))%8
    tmStride(meta,V,side+'l',u,opt,run,j)
    tmStrideArm(meta,V,side+'a',u,opt,run,j)
   }
   if(!V.edge&&!V.oblique)opt.forwardLeg=(i<2||i>5)!==V.back?'rl':'ll'
   out.push({id:name+'-'+(i+1),name:n+' · 0'+(i+1),view,u,opt})
 }
 return out
}
function tmStride(meta,V,key,u,opt,run,i){
 const A=ilSide(V,key),q=skKinematics(meta,u).limbs[key],{s}=q
 const [S,E,W]=meta.limbs[key].points,a=ilNorm(ilSub(E,S)),b=ilNorm(ilSub(W,E))
 const fwd=run?[61,-3,-84,-153,-165,-108,-17,58][i]:[98,49,0,-52,-103,-58,17,88][i]
 const roll=run?[0,0,-27,-51,-61,-58,-36,-3][i]:[8,0,0,-5,-16,-31,-12,6][i]
 const d=V.dir,p=V.edge?1:V.oblique?.735:0,face=V.back?-1:1
 const toe=ilRot([-109,51],roll),heel=ilRot([40,53],roll)
 const support=run?i<3:i<=4
 const Y=support?986-Math.max(56,toe[1],heel[1]):(run?[0,0,0,803,761,750,803,878]:[0,0,0,0,0,868,889,917])[i]
 const [kz,ky]=ilKnee(a,b,fwd,Y-s[1])
 const drift=A.screen*(V.edge?0:V.oblique?4:8)
 const zScale=V.edge?0:V.oblique?.58:1
 const depthY=fwd*(run?.061:.06)*face*zScale
 const kneeOut=A.screen*(V.edge?0:V.oblique?.025:.063)*Math.max(0,kz)
 const joint=[s[0]-kz*d*p+drift*.51+kneeOut,s[1]+ky+kz*.045*face*zScale]
 const w=[s[0]-fwd*d*p+drift,Y+depthY+(V.oblique?(A.near?1:-1)*2:0)]
 if(!V.oblique&&!V.edge){
  joint[1]=Math.min(joint[1],w[1]-(run?76:109))
  joint[0]=s[0]+A.screen*(run?12:8)
 }
 ilPoseAt(meta,u,key,joint,w,roll*d*(V.edge?1:V.oblique?.83:.15))
 const showSole=V.back?ilClip((-roll-9)/55):ilClip((roll-4)/8)
 if(showSole>0)opt.soles[key]=showSole*(V.back?100:38)
}

function tmStrideArm(meta,V,k,u,opt,run,i){
 ilGaitArm(meta,V,k,u,opt,run,i)
 if(!run||V.edge)return
 const q=skKinematics(meta,u).limbs[k],A=ilSide(V,k)
 let w=q.w,theta=q.thetaEnd
 if(!V.oblique){
   const f=(V.back?-1:1)*A.side
   const x=[-8,20,60,67,61,64,42,18][i]
   const y=[87,72,23,-25,-51,-25,38,76][i]
   w=ilStep(q.e,[-x*f,y],1)
   theta=ilDelta(ilAngle(q.e,w)-90)
 }else if(ilNorm(ilSub(q.w,q.e))<74)w=ilStep(q.e,ilUnit(q.e,q.w),74)
 ilPoseAt(meta,u,k,q.e,w,theta)
}
