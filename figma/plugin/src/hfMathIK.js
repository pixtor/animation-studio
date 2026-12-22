function skTwoBone(S,E,W,s,aim,sign,angleLimit=171){
 const a=dist2(S,E),b=dist2(E,W),dir=sub2(aim,s),dist=vlen(dir),reach=a+b;
 const lower=Math.sqrt(Math.max(.0001,a*a+b*b+2*a*b*Math.cos(angleLimit*DEG)));
 const d=clamp2(dist,lower,reach),unit0=dist<.0001?toUnit(S,W):mul2(dir,1/dist);
 const cosine=clamp2((a*a+d*d-b*b)/(2*a*d),-1,1);
 const e=add2(s,mul2(rot2(unit0,-sign*Math.acos(cosine)/DEG),a)),w=pointM(s,unit0,d);
 return {start:s,elbow:e,end:w,drift:dist2(aim,w),reach,aim}
}
function skRotateJoint(origin,end,deg,dest){return add2(dest,rot2(sub2(end,origin),deg))}
function skKinematics(meta,state){
 const body=meta.body,base=body.hip,u=state;
 const m0=spinM(base,u.hip,add2(base,[u.dx,u.dy])),m1=relMatrix(m0,spinM(body.waist,u.waist)),m2=relMatrix(m1,spinM(body.chest,u.chest)),m3=relMatrix(m2,spinM(body.neck,u.neck)),m4=relMatrix(m3,spinM(body.head,u.head));
 const pt={hip:proj(m0,base),waist:proj(m1,body.waist),chest:proj(m2,body.chest),neck:proj(m3,body.neck),head:proj(m4,body.head)};
 const result={m:[m0,m1,m2,m3,m4],body:pt,limbs:{},alerts:[]};
 const tilt=u.pushup&&typeof uniPushProjection==='function'?uniPushProjection(meta,u,result):null;
 for(const k of skLimbs){
  const lm=meta.limbs[k],c=u[k],[S,E,W]=lm.points,t=lm.leg?(tilt?.legs||m0):(tilt?.arms||m2),theta=lm.leg?u.hip:u.hip+u.waist+u.chest;
  const s=proj(t,S),a0=ang(sub2(E,S)),b0=ang(sub2(W,E));
  const absEnd=c.pin?c.roll:theta+c.swing+c.fold+c.roll,anchor=c.anchor?hfContactVector(lm,u,k,c.anchor):[0,0];
  let e,w,drift=0,aim=null,swing=c.swing,fold=c.fold,roll=c.roll,thetaEnd=absEnd;
  if(c.pin&&Array.isArray(c.aim)){
   aim=sub2(c.aim,rot2(anchor,absEnd));const side=(c.reverse?-1:1)*(c.pole||lm.side||1);
   const length=tilt&&lm.leg&&c.projLock&&c.anchor===3?tilt.legLength(S,E,W,s,aim):null;
   const le=c.projLock?mix2(S,E,length||c.lenA||1):E;
   const lw=c.projLock?add2(le,mul2(sub2(W,E),length||c.lenB||1)):W;
   const sln=skTwoBone(S,le,lw,s,aim,side,Math.max(Math.abs(lm.turnAngle)+1,lm.leg?151:(c.gripLimit||153)));
   w=sln.end;e=c.projLock?sln.elbow:skForeshorten(meta,lm,c,s,sln.elbow,w,side);drift=sln.drift;
   if(drift>.45)result.alerts.push(skWords[k]+' · цель за пределами длины на '+r(drift)+' px');
   swing=normalizeDeg(ang(sub2(e,s))-a0-theta);fold=normalizeDeg(ang(sub2(w,e))-b0-theta-swing);roll=normalizeDeg(absEnd-theta-swing-fold)
  }else{
   e=skRotateJoint(S,mix2(S,E,c.lenA||1),theta+swing,s);w=skRotateJoint(E,mix2(E,W,c.lenB||1),theta+swing+fold,e);
  }
  const support=add2(w,rot2(anchor,thetaEnd));
  result.limbs[k]={s,e,w,swing,fold,roll,theta,thetaEnd,support,aim,drift,deltaA:dist2(e,s)-dist2(S,E),deltaB:dist2(e,w)-dist2(E,W)};
 }
 return result
}
function skSpaceAngles(meta,points,k,angles,fix=false){
 const lm=meta.limbs[k],c=angles[k],[S,E,W]=lm.points;
 const p0=skKinematics(meta,angles),a=p0.limbs[k].s,t=p0.limbs[k].theta;
 const [e,w]=points;const turn=normalizeDeg(ang(sub2(e,a))-ang(sub2(E,S))-t);
 c.swing=turn;c.fold=normalizeDeg(ang(sub2(w,e))-ang(sub2(W,E))-t-turn);if(fix)c.roll=-t-turn-c.fold;return c;
}
function skPinTo(meta,state,k,anchor=0,pos=null){
 const s=skKinematics(meta,state).limbs[k],c=state[k],lm=meta.limbs[k],v=hfContactVector(lm,state,k,anchor);
 if(!c.pin){c.roll=normalizeDeg(s.thetaEnd);c.projLock=(lm.leg&&Math.abs(c.fold)>.001)||Math.abs((c.lenA||1)-1)>.0005||Math.abs((c.lenB||1)-1)>.0005}
 c.pole=Math.abs(c.fold)<.001&&Math.abs(lm.turnAngle+s.fold)<12?skPole(meta,k,state):(Math.sign(cross2(sub2(s.e,s.s),sub2(s.w,s.e)))||lm.side)*(c.reverse?-1:1);
 c.pin=true;c.anchor=anchor;c.aim=pos||add2(s.w,rot2(v,c.roll));return c
}
function skUnpin(meta,state,k){
 const s=skKinematics(meta,state).limbs[k],c=state[k];if(c.pin){const P=meta.limbs[k].points;c.lenA=dist2(s.s,s.e)/dist2(P[0],P[1]);c.lenB=dist2(s.e,s.w)/dist2(P[1],P[2]);}Object.assign(c,{pin:false,projLock:false,anchor:0,aim:null,swing:s.swing,fold:s.fold,roll:s.roll});delete c.gripLimit;return c
}
