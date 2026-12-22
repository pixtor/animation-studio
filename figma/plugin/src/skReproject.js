function skViewAxes(view){
 const a=view*Math.PI*.25;
 const snap=x=>Math.abs(x)<.00001?0:x;
 return {side:snap(Math.sin(a)),front:snap(Math.cos(a))}
}
function skViewWeight(p,q){
 return p.side===0?q.front:q.side/p.side
}
function skTurnBody(before,after,old,next){
 const p=skViewAxes(before.view),q=skViewAxes(after.view);
 const factor=skViewWeight(p,q);
 next.dx=clamp2(old.dx*factor,-460,460);
 const limits=[60,39,24,23,35];
 skBodyKeys.forEach((key,i)=>next[key]=clamp2(old[key]*factor,-limits[i],limits[i]));
}
function skLiftContact(meta,dest,state,u,k){
 const from=meta.limbs[k],to=dest.limbs[k],c=state[k],b=u[k];
 if(!c.pin||!Array.isArray(c.aim))return;
 const mark=c.anchor||0,rot0=c.roll||0,ax=skViewAxes(meta.view),ay=skViewAxes(dest.view);
 const tangent=skViewWeight(ax,ay);
 const fixed=mark>0?from.contacts[mark]:[0,0],ident=mark>0?to.contacts[mark]:[0,0];
 const base=add2(from.points[2],fixed),off=sub2(c.aim,base);
 const spread=ax.front!==0&&Math.abs(off[0])<55&&Math.abs(off[1])<24;
 const narrow=spread?ay.front/ax.front:tangent;
 const plus=[off[0]*narrow,off[1]];
 const anchor=add2(add2(to.points[2],ident),plus);
 const flat=Math.abs(from.turnAngle)<=12&&Math.abs(to.turnAngle)<=12&&['Прямая','Полусогнута'].includes(from.role['Сгиб']);
 b.pin=true;b.anchor=mark;b.aim=anchor;b.reverse=!!c.reverse;
 b.roll=clamp2(rot0*tangent,-135,135);
 b.pole=skPole(dest,k,u);
 if(flat){b.projLock=false;b.lenA=1;b.lenB=1}
}
function skAdjustHands(prev,next,state,u,info){
 const v=next.view,p=skViewAxes(prev.view),q=skViewAxes(v);
 const sol=skKinematics(prev,state),R=sol.limbs.ra,L=sol.limbs.la;
 const A=[sub2(R.e,R.s),sub2(L.e,L.s)],B=[sub2(R.w,R.e),sub2(L.w,L.e)];
 const tilt=u.hip+u.waist+u.chest;
 const coupled=state.ra.pin===state.la.pin&&state.ra.reverse===state.la.reverse&&(!info||!info.hands||!info.hands.la||!info.hands.ra||info.hands.la['Жест']===info.hands.ra['Жест'])&&Math.abs(A[0][1]-A[1][1])<38&&Math.abs(B[0][1]-B[1][1])<43;
 const dir=skViewWeight(p,q);
 const project=(pair,k,i)=>{
   const src=pair[k],d=(k===0?-1:1);
   const cx=(pair[0][0]+pair[1][0])*.5,cy=(pair[0][1]+pair[1][1])*.5;
   const side=(pair[1][0]-pair[0][0])*.5;
   const animate=skFade(118-cy,7,128);
   if(coupled){
     if(p.side&&q.side&&Math.abs(Math.abs(q.side)-Math.abs(p.side))<.01){
       const copy=pair[dir<0?1-k:k];
       return [copy[0]*dir,copy[1]]
     }
     if(!q.side){
       const close=skFade(116-(B[0][1]+B[1][1])*.5,3,118);
       const width=i?10+close*66:23+close*14;
       return [q.front*d*(i?-1:1)*width,cy]
     }
     if(p.side){
       let fore=cx/p.side;
       if(i===0)fore*=.78;
       let out=p.front?side/p.front:(i===0?8:-18);
       if(q.front===0)out=0;
       return [fore*q.side+out*q.front*d,cy]
     }
     const z=Math.sqrt(Math.max(0,Math.pow(i?123:114,2)-cy*cy));
     const forward=i?-z*(.40+.58*animate):-z*.53;
     return [forward*q.side+side*q.front*d/p.front,cy]
   }
   if(q.side===0&&p.side!==0){
    const toward=src[0]*p.side<0;
    const w=i?(toward?-1:1)*Math.max(14,Math.abs(src[0])*.62):Math.max(17,Math.abs(src[0])*.49);
    return [q.front*d*w,src[1]]
   }
   if(p.side===0&&q.side!==0){
    return [src[0]*q.front/p.front-q.side*Math.sqrt(Math.max(0,Math.pow(i?124:112,2)-src[1]*src[1]))*(i ? .85:.39),src[1]]
   }
   return [src[0]*(dir<0?-1:1),src[1]]
 };
 for(const [j,k] of skHands.entries()){
   const c=u[k],a=state[k],prevK=prev.limbs[k],lm=next.limbs[k],old=sol.limbs[k];
   if(!a.pin&&Math.abs(old.swing)+Math.abs(old.fold)+Math.abs(old.roll)<.0001&&Math.abs(prevK.turnAngle)<20&&Math.abs(old.deltaA)<.2&&Math.abs(old.deltaB)<.2)continue;
   const [S,E,W]=lm.points,t=project(A,j,0),b=project(B,j,1);
   const dx0=dist2(S,E),dx1=dist2(E,W);
   c.pin=false;c.reverse=false;c.anchor=0;c.aim=null;
   c.lenA=clamp2(vlen(t)/dx0,.47,1);c.lenB=clamp2(vlen(b)/dx1,.45,1);
   c.swing=normalizeDeg(ang(t)-ang(sub2(E,S))-tilt);
   c.fold=normalizeDeg(ang(b)-ang(sub2(W,E))-tilt-c.swing);skRelimit(u,k,next);
   c.roll=old.roll*skViewFactor(prev.view,k,'end')*skViewFactor(v,k,'end');
   if(a.pin){
    skPinTo(next,u,k,a.anchor);
    if(a.reverse){c.reverse=true;c.pole*=-1}
   }
   if(v===4)c.layer='far';
 }
}
function skReuseLocks(original,converted){
 const groups={};
 for(const [i,t] of original.entries()){
  for(const k of skLimbs){
   const old=t.u[k],c=converted[i].u[k];
   if(!old.pin||!c.pin||!old.aim||!c.aim)continue;
   const key=[k,old.anchor,...old.aim.map(t=>Math.round(t*100))].join('/');
   if(!groups[key])groups[key]=[];
   groups[key].push(c)
  }
 }
 for(const group of Object.values(groups)){
  if(group.length<2)continue;
  const first=group[0];for(const c of group.slice(1))c.aim=first.aim.slice()
 }
}
function skHeading(label,from,to){
 const face=skDirs8.concat(['Чуть влево','Чуть вправо','Почти профиль влево','Почти профиль вправо']);
 const values=[0,45,90,135,180,225,270,315,22.5,337.5,67.5,292.5];
 const a=face.indexOf(label);
 if(a<0)return skDirs8[to];
 const angle=values[a]+45*(to-from),dif=z=>Math.abs(normalizeDeg(z-angle));
 const index=values.reduce((best,v,i)=>dif(v)+.001<dif(values[best])?i:best,to);
 return face[index]
}