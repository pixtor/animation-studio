function skPole(meta,k,state){
 const q=meta.limbs[k],pr=q.role['Ракурс']||'';
 const side=Math.sign(q.turnAngle)||q.side;
 if(Math.abs(q.turnAngle)>12||!q.leg)return side;
 if(pr==='Сзади'||pr==='Анфас')return (pr==='Анфас'?1:-1)*(k==='ll'?1:-1);
 return -q.reflection
}
function skForeshorten(meta,lm,c,start,mid,end,side){
 const [S,E,W]=lm.points,role=lm.role['Ракурс']||'',mirror=/^Сзади$/.test(role);
 const direct=role==='Анфас'||role==='Сзади',factor=direct ? .133:/.верти|¾/.test(role) ? .71:1;
 if(!lm.leg||c.flat||factor===1||!['Прямая','Полусогнута','Сгиб 45°','Шаг вперёд'].includes(lm.role['Сгиб']))return mid;
 const base=toUnit(S,W),axis=toUnit(start,end),perp=left2(axis);
 const projection=dp(sub2(mid,start),axis),h=dp(sub2(mid,start),perp),b=dp(sub2(E,S),left2(base));
 const dh=Math.max(0,Math.abs(h)-Math.abs(b)),target=Math.abs(h)<Math.abs(b)?(Math.sign(b)||-side)*Math.abs(h):b-side*dh*factor;
 const k=direct&&!mirror ? .024:0;
 const axial=projection+Math.min(3,dh*k);
 return add2(pointM(start,axis,axial),mul2(perp,target))
}
function skShoeSupports(src,shoe,data=null,rotation=0){
 const art=shoe.findAll(t=>t.type==='VECTOR'&&t.visible&&/Рант|Подошва|Протектор|Пятка|Носок кроссовка/.test(t.name));
 const points=[];for(const f of art){for(const p of f.vectorPaths)for(const path of cPath(p.data,toParent(shoe,f)))for(const c of path.s)for(let k=0;k<=18;k++)points.push(cvEval(c,k/18))}
 if(points.length<2)return [[0,0],[0,45],[18,46],[-30,45]];
 const x0=Math.min(...points.map(t=>t[0])),x1=Math.max(...points.map(t=>t[0]));
 function floor(r0,r1){const group=points.filter(v=>v[0]>=mix1(x0,x1,r0)&&v[0]<=mix1(x0,x1,r1));const p=(group.length?group:points).reduce((a,b)=>a[1]>b[1]?a:b);return round2(rot2(sub2(inSpace(src,shoe,p),inSpace(src,shoe,[120,120])),-rotation))}
 if(data){
  const m=toParent(src,shoe),a=proj(m,[120,120]);
  const pts=points.map(pt=>round2(rot2(sub2(proj(m,pt),a),-rotation))).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const result=[];
  for(const p of pts){while(result.length>1&&cross2(sub2(result[result.length-1],result[result.length-2]),sub2(p,result[result.length-1]))>=-.00001)result.pop();result.push(p)}
  data.sole=result;data.pinView=shoe.name+'/'+JSON.stringify(comp(shoe))
 }
 const primary=floor(0,1),heel=floor(.7,.91),toe=floor(.1,.34);
 return [[0,0],primary,heel,toe]
}
function skHandSupports(src,hand){
 const world=p=>round2(sub2(inSpace(src,hand,p),inSpace(src,hand,[74,22])));
 return [[0,0],world([74,58]),world([74,65]),world([74,102])]
}
function skStretchMap(p,axis,o,d,min,max){
 const t=dp(sub2(p,o),axis),l=max-min;
 if(t<=min)return p;if(t>=max)return pointM(p,axis,d);
 const rate=clamp2((t-min)/l),a=Math.min(.18,Math.max(.02,.85-Math.abs(d/l)));
 const x=rate<a?rate*rate/(2*a):rate>1-a?1-a-(1-rate)*(1-rate)/(2*a):rate-a*.5;
 return pointM(p,axis,d*x/(1-a))
}
function skStretchLimb(g,k,c){
 const m=g.meta.limbs[k],j=skAxis(...m.local,m.leg),reg=g.reg,[S,E,W]=m.points;
 const move=mul2(toUnit(S,E),c.deltaA),tail=mul2(toUnit(E,W),c.deltaB);
 const tag=k+'-';
 function setAt(n,dx,dy){if(!n)return;let bm=skGetMeta(n,'rest');if(!bm){bm=n.relativeTransform;skSetMeta(n,'rest',bm)}
 n.relativeTransform=relMatrix(offset(dx,dy),bm);const f=n.parent.children.find(a=>a.name===n.name+' · посадка'&&skId(a)==='render');if(f)f.relativeTransform=n.relativeTransform}
 setAt(reg[tag+'seam'],move[0],move[1]);
 for(const name of ['watch','cuff','sock','band'])setAt(reg[tag+name],tail[0],tail[1]);
 skFrameSpin(reg[tag+'bend'],c.fold,move[0],move[1]);
 const tip=reg[tag+'tip'];if(m.tipCoupled)setPolar(tip,inLocal(g.top,reg[k],c.w),c.fold+c.roll);else skFrameSpin(tip,c.roll,tail[0],tail[1]);
 for(const ix of [0,1]){
 const key=tag+(ix?'lower':'upper'),src=reg[key],amt=ix?c.deltaB:c.deltaA;
 const o=[src.width/2,src.height/2],axis=ix?j.v:j.u,d=m.split?(m.leg?38:29):j.band;
 const lo=ix?d+3:j.sep+6,initialSpan=ix?Math.max(lo+22,j.bl-(j.leg?31:29)):Math.max(lo+22,j.al-d-3);
 const hi=ix&&m.leg?Math.min(j.bl-5,Math.max(initialSpan,lo-amt*1.05)):initialSpan;
 const a=c.fold*m.reflection;
 const fn=Math.abs(amt)<.014?null:ix&&!m.leg?skFocusEnd(o,j,amt):p=>skStretchMap(p,axis,o,amt,lo,hi);
 const adjust=!m.split&&Math.abs(a)>22.01;
 skShapeFollow(g,key,'b3/'+r(amt)+'/'+(adjust?r(a):0),adjust?skJoinMotion(j,a,src,ix,c.deltaA,c.deltaB,fn,m):fn)
 }
}
function skFocusEnd(o,j,delta){
 return p=>{const t=dp(sub2(p,o),j.sum)/Math.max(.35,j.zoom),l=Math.min(9,j.band*.58);const q=t>=l?t:t<=-l?0:((t+l)*(t+l))/(4*l);return pointM(p,j.v,q*(delta/j.bl))}
}
function skFoldExtra(m,src,ang,amt,da=0){
 if(m.split||(Math.abs(ang)<.012&&Math.abs(amt)<.012))return null;
 const o=[src.width/2,src.height/2],joint=skAxis(...m.local,m.leg);
 const w3=skJointTurn(joint,ang),fn=m.leg||Math.abs(amt)<.012?null:skFocusEnd(o,joint,amt);
 const f=p=>{const v=sub2(fn?fn(p):p,o);return add2(o,rot2(v,ang*w3(v)))};return skStripeFrame(f,m,joint,ang,o,0,fn,da,amt)
}
function skFloorPoint(lm,deg){
 const pts=lm.sole||lm.contacts.slice(1);return pts.reduce((a,b)=>rot2(b,deg)[1]>rot2(a,deg)[1]?b:a)
}
function skPlant(lm,a){
 const toe=lm.contacts[3],lo=skFloorPoint(lm,a),floorY=lm.contacts[1][1];
 return [toe[0]-rot2(toe,a)[0],floorY-rot2(lo,a)[1]]
}
function skReleaseProjected(meta,u,k){
 const loc=skKinematics(meta,u).limbs[k],c=u[k],lm=meta.limbs[k];
 const a=dist2(lm.points[0],lm.points[1]),b=dist2(lm.points[1],lm.points[2]);
 c.lenA=dist2(loc.s,loc.e)/a;c.lenB=dist2(loc.e,loc.w)/b;
 return skUnpin(meta,u,k)
}
function skJointTurn(j,a){
 const dir=left2(j.sum),s=Math.sign(a)||1;
 const alpha=Math.abs(a)*DEG*.5,band=Math.max(5,j.band-4);
 const near=skFade(Math.abs(a),22,64),half=Math.min(1.528,alpha+clamp2((1.564-alpha)*.42,.037,.24));
 const bleed=Math.min(.11,(half-alpha)*.63/half);
 const T=Math.tan(half);
 return p=>{
   const u=dp(p,j.sum),d=dp(p,dir)*s;
   const basic=skFade(u,-band,band);
   if(near<1e-5||d<=.01)return basic;
   const transition=Math.max(.08,Math.min(.25,band/(Math.max(1,T)*200)));
   const dh=Math.max(d,band/Math.max(.15,T)*.73);
   const phi=Math.atan2(u,dh);
   const x=clamp2(.5+phi/(2*half));
   const b=Math.max(.006,bleed);
   const q=x<b?x*x/(2*b):x>1-b?1-b-(1-x)*(1-x)/(2*b):x-b*.5;
   const cover=skFade(d,.03,Math.max(4,Math.min(band*.6,.72*band/T)));
   return mix1(basic,q/(1-b),cover*near)
 }
}
function skAdaptiveElbow(j,a,v){return rot2(v,a*skJointTurn(j,a)(v))}
function skJoinMotion(j,a,src,ix,deltaA,deltaB,move,m){
 const turn=skJointTurn(j,a),o=[src.width*.5,src.height*.5],e=ix?o:pointM(o,j.u,j.al+deltaA);
 const calc=p=>{
  const q=move?move(p):p,z=sub2(q,e),amount=turn(z)-ix;
  return Math.abs(amount)<.00001?q:add2(e,rot2(z,a*amount))
 };return m?skStripeFrame(calc,m,j,a,e,ix,move,deltaA,deltaB):calc
}