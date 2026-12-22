// Позы задаются точками в кадре. Обратный перевод в углы оставляет доступными все ручки общего скелета.
function anSetPose(meta,u,k,e,w,endAngle){
 const lm=meta.limbs[k],base=lm.points,a=skKinematics(meta,u).limbs[k],c=u[k];
 const A=dist2(base[0],base[1]),B=dist2(base[1],base[2]);
 if(!lm.leg&&dist2(a.s,w)>A+B)w=pointM(a.s,toUnit(a.s,w),A+B);
 const span=dist2(a.s,w);
 const scale=Math.max(1,span/(A+B));
 if(span>=A+B)e=mix2(a.s,w,A/(A+B));
 else{
  if(dist2(e,a.s)>A)e=pointM(a.s,toUnit(a.s,e),A);
  if(dist2(e,w)>B)e=pointM(w,toUnit(w,e),B);
  if(dist2(e,a.s)>A+.01){
   const axis=toUnit(a.s,w),along=(A*A+span*span-B*B)/(2*span);
   const side=Math.sign(cross2(axis,sub2(e,a.s)))||1;
   e=pointM(pointM(a.s,axis,along),left2(axis),side*Math.sqrt(Math.max(0,A*A-along*along)));
  }
 }
 const first=normalizeDeg(ang(sub2(e,a.s))-ang(sub2(base[1],base[0]))-a.theta);
 const second=normalizeDeg(ang(sub2(w,e))-ang(sub2(base[2],base[1]))-a.theta-first);
 c.swing=first;c.fold=second;c.roll=normalizeDeg(endAngle-a.theta-first-second);
 c.lenA=Math.min(scale,dist2(a.s,e)/A);c.lenB=Math.min(scale,dist2(e,w)/B);
}
function anPlant(meta,u,k,shift){
 const z=skKinematics(meta,u).limbs[k],x=meta.limbs[k].points[2][0]+shift;
 const w=[x,929],s=z.s;
 const axis=toUnit(s,w),h=Math.min(41,Math.sqrt(Math.max(0,146*146-(dist2(s,w)*.5)**2)));
 const e=pointM(mix2(s,w,.49),left2(axis),(k==='ll'?-1:1)*h*.55);
 anSetPose(meta,u,k,e,w,0)
}
function anPresets(){
 const out=[];
 function pose(id,name,view,opt,setup){
  const u=skNeutral(view),meta=anMeta(view);
  if(setup)setup(u,meta,(k,e,w,t)=>anSetPose(meta,u,k,e,w,t));
  out.push({id,name,view,u,opt})
 }
 pose('stand','Хмурое ожидание',1,{headView:1,face:{gazeX:-14,tiltL:7,tiltR:7},hands:{ra:'free',la:'free'}});
 pose('time','Опять опоздали',0,{headView:0,pocket:'ra',face:{gazeX:52,gazeY:95,pitch:88,browR:19,tiltL:38,tiltR:38,blinkR:18,blinkL:18},hands:{la:'watch',ra:'fist'}},(u,meta,arm)=>{
  u.head=6;
  arm('la',[587,476],[496,453],84);
  arm('ra',[263,496],[349,565],-78);
 });
 pose('point','Ты куда едешь?',1,{headView:1.5,face:{gazeX:-78,gazeY:-8,tiltR:90,tiltL:90,browR:-17,browL:-10,mouth:2,jaw:100},hands:{ra:'one',la:'fist'}},(u,meta,arm)=>{
  u.dx=32;u.dy=52;u.waist=-9;u.chest=-3;u.head=3;
  const z=skKinematics(meta,u).limbs;
  arm('ra',pointM(z.ra.s,[-.96,-.3],109),pointM(z.ra.s,[-.96,-.27],220),96);
  arm('la',pointM(z.la.s,[.9,.45],109),pointM(z.la.s,[.43,1.31],109),35);
  anPlant(meta,u,'rl',-91);anPlant(meta,u,'ll',118);
 });
 pose('alarm','Тормози!',1,{headView:1,face:{blinkL:-100,blinkR:-100,browR:97,browL:97,tiltR:-100,tiltL:-100,arch:-60,mouth:15,jaw:100,pitch:-18},hands:{ra:'open',la:'open'},front:{ra:true,la:true}},(u,meta,arm)=>{
  u.dy=54;u.dx=-6;u.waist=15;u.head=-8;
  const z=skKinematics(meta,u).limbs;
  arm('ra',pointM(z.ra.s,[-.43,.89],108),pointM(z.ra.s,[-.9,.05],108),163);
  arm('la',pointM(z.la.s,[.6,.85],108),pointM(z.la.s,[.85,-.05],108),-145);
  anPlant(meta,u,'rl',-24);anPlant(meta,u,'ll',-38);
 });
 pose('call','Кто пишет?',7,{headView:7,face:{blinkL:12,blinkR:19,browL:50,browR:-8,tiltR:43,mouth:5,pitch:67,gazeX:72,gazeY:83},hands:{ra:'free',la:'phone'},front:{la:true}},(u,meta,arm)=>{
  u.head=7;
  arm('la',[595,472],[652,375],-171);
  arm('ra',[303,505],[317,623],-8);
 });
 pose('laugh','Рассмешил',0,{headView:7.5,face:{blinkL:100,blinkR:100,browL:48,browR:55,arch:84,mouth:11,jaw:100,smile:33},hands:{la:'free',ra:'offer'}},(u,meta,arm)=>{
  u.dy=11;u.waist=-8;u.chest=-6;u.head=-7;
  arm('la',[527,500],[451,552],94);
  arm('ra',[221,449],[172,349],144);
  anPlant(meta,u,'rl',-20);anPlant(meta,u,'ll',18)
 });
 return out
}
function anStepLeg(meta,u,k,j,d,front,run,opt){
 const physical=run?[103,0,-103,-177,-169,-128,-18,86]:[105,52.5,0,-52.5,-105,-111,-63,31];
 const rise=run?[0,0,0,88,161,148,119,78]:[0,0,0,0,0,69,75,42];
 const slope=run?[9,0,-29,-60,-77,-57,-36,-8]:[10,0,0,0,-29,-36,-31,-4];
 const side=k==='ll'?1:-1,z=skKinematics(meta,u).limbs[k],lm=meta.limbs[k];
 const angle=-d*slope[j],anchor=lm.contacts[slope[j]>=0?2:3],rollGap=sub2(anchor,rot2(anchor,angle));
 const flatOffset=j===0||j===(run?2:4)?rollGap:[0,0];
 if(flatOffset===rollGap)flatOffset[1]+=lm.contacts[1][1]-anchor[1];
 const w0=lm.points[2],ground=w0[1];
 const x=physical[j],depth=front*x*.12;
 const w=[w0[0]+x*d+flatOffset[0],ground+depth-rise[j]+flatOffset[1]];
 const S=z.s;
 const A=dist2(lm.points[0],lm.points[1]),B=dist2(lm.points[1],lm.points[2]);
 const dv=w[1]-S[1]-depth,hz=x+flatOffset[0]*d;
 const L=Math.max(1,Math.hypot(dv,hz)),cos=anLimit((A*A+L*L-B*B)/(2*A*L),-1,1);
 const theta=Math.atan2(hz,dv)+Math.acos(cos);
 const E=[S[0]+A*Math.sin(theta)*d+(w0[0]-lm.points[0][0])*.43,S[1]+A*Math.cos(theta)+front*A*Math.sin(theta)*.12];
 if(d===0){
  E[0]+=side*front*Math.min(22,Math.max(3,Math.sin(theta)*16));
  if(run&&j>=4&&j<=5){
   w[0]=E[0]+side*front*12;
   w[1]=E[1]+(front>0?8:20);
   opt.folded[k]=true;
  }
 }
 if(front<0&&slope[j]<-18)opt.soles[k]=Math.abs(slope[j]);
 anSetPose(meta,u,k,E,w,angle)
}
function anStepArm(meta,u,k,j,d,front,run,opt){
 const upper=run?[42,20,-16,-48,-62,-42,-6,25]:[23,17,0,-16,-27,-20,-6,12];
 const fore=run?[129,111,85,53,24,44,80,113]:[39,33,19,1,-14,-8,3,23];
 const slant=upper[j]*Math.PI/180,bend=fore[j]*Math.PI/180;
 const z=skKinematics(meta,u).limbs[k],lm=meta.limbs[k],P=lm.points;
 const A=dist2(P[0],P[1]),B=dist2(P[1],P[2]);
 const p=(u,a,L,b)=>[u[0]+d*Math.sin(a)*L+b*front*front,u[1]+L*(Math.cos(a)+front*Math.sin(a)*(run?-.1:.05))];
 const e=p(z.s,slant,A,P[1][0]-P[0][0]);
 const w=p(e,bend,B,P[2][0]-P[1][0]);
 let angle=run?ang(sub2(w,e))-90:-d*fore[j]*.86;
 const side=(k==='la'?1:-1)*Math.sign(front);
 if(run&&d===0){
  e[0]=z.s[0]+side*[53,49,47,45,43,46,48,53][j];
  e[1]=z.s[1]+[83,94,105,95,76,88,103,92][j];
  w[0]=z.s[0]+side*[-21,-20,11,26,27,24,7,-18][j];
  w[1]=z.s[1]+[20,49,100,136,157,137,88,44][j];
  angle=side*[139,126,97,46,14,48,103,128][j];
  const forward=j<3||j>=6;
  if(forward===(front>0))opt.front[k]=true;
  else opt.behind[k]=true;
 }else if(!run&&d===0){
  const reach=side*[27,19,3,-4,-1,-4,4,22][j];
  w[0]-=reach;e[0]-=reach*.35;
  angle=side*[18,12,4,0,-6,0,8,15][j];
  if((Math.sin(slant)>0)!==(front>0))opt.behind[k]=true;
 }else if(run&&Math.abs(front)>.5){
  const reach=side*Math.sin(bend)*Math.abs(front);
  w[0]-=reach*(front>0?22:14);
  if(front>0&&lm.depth>0&&j!==3&&j!==4&&j!==5){
   opt.front[k]=true;
   w[1]+=18;
   if(j===0)w[1]+=10;
  }
  if(front<0&&lm.depth>0){
   e[1]+=23;
   w[1]+=19;
  }
  angle=ang(sub2(w,e))-90;
 }
 anSetPose(meta,u,k,e,w,angle)
}
function anCycle(name,view){
 const run=name==='run',v=anSelect(view).view,meta=anMeta(v);
 const d=[0,-.7071,-1,-.7071,0,.7071,1,.7071][v],front=[1,.7071,0,-.7071,-1,-.7071,0,.7071][v],frames=[];
 for(let i=0;i<8;i++){
  const u=skNeutral(v);
  u.dy=(run?[21,41,20,-2]:[19,25,2,7])[i%4]+(!run&&v%2===1?2:0);
  u.waist=d*(run?10:1.3);u.chest=d*(run?2:1);u.neck=-d*(run?4:1.5);u.head=d*(run?1:0);
  const opt={headView:v,hands:{ra:run?'fist':'free',la:run?'fist':'free'},face:{tiltL:run?37:0,tiltR:run?37:0},soles:{},folded:{},front:{},behind:{}};
  for(const k of ['ll','rl'])anStepLeg(meta,u,k,(i+(k==='ll'?0:4))%8,d,front,run,opt);
  for(const k of ['ra','la'])anStepArm(meta,u,k,(i+(k==='ra'?0:4))%8,d,front,run,opt);
  frames.push({id:name+'-'+v+'-0'+(i+1),name:(run?'Бег':'Ходьба')+' · 0'+(i+1),view:v,u,opt})
 }
 return frames
}
