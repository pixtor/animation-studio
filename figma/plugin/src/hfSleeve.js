function hfRailCurve(E,U,V,angle,r,root,end,ws,sign,sleeve){
 const plus=sign===1,theta=Math.abs(angle),bend=angle*sign>0;
 const perp0=left2(U),perp1=left2(V),r0=sign*r,ri=sign*ws;
 const a=pointM(E,perp0,r0),b=pointM(E,perp1,r0);
 const tan=Math.tan(Math.min(140,theta)*DEG*.5);
 const cut=bend?Math.min(103,(r+(sleeve?6.6:10))*tan):(.13*tan+1.1);
 const p=pointM(a,U,-cut),q=pointM(b,V,cut);
 const span=vlen(sub2(p,root)),T=pointM(end,perp1,ri);
 const turn=hfRamp(0,-.96,U[1]),sway=hfRamp(.13,.86,U[1]);
 const start=plus?unit([-1,.32-turn*.85]):unit([-1,.19+sway*.52-turn*.74]);
 const test=Math.abs(angle)>113&&bend,near=U[1]>.6;
 const flow=clamp2(dp(start,toUnit(root,p)),0,1),t1=span*(.21+flow*.14);
 const c1=pointM(root,start,t1),c20=pointM(p,U,span*(test?-.20:near?-.29:-.34)),c2=pointM(c20,perp0,sign*hfRamp(20,115,span)*(sleeve?5.8:3.2));
 const rail=[root];
 const c=(l,m,n)=>rail.push(l,m,n);
 c(c1,c2,p);
 const fillet=bend?Math.max(.5,(cut-r*tan)*.67):r*4/3*Math.tan(theta*DEG*.25)+cut;
 if(theta>1)c(pointM(p,U,fillet),pointM(q,V,-fillet),q);
 const len=vlen(sub2(q,T)),extra=hfRamp(30,100,len);
 const bulge=sign*extra*(sleeve?2.45:1.55);
 c(pointM(pointM(q,V,len*.35),perp1,bulge),pointM(pointM(T,V,-len*.24),perp1,sign*(sleeve?3.5:2.5)*extra),T);
 return {list:rail,top:p,low:q,bend,fillet,cap:T}
}
function hfRailD(P){
 return 'M '+hfX(P[0])+' C '+P.slice(1).map(hfX).join(' ')
}
function hfSleeveGeom(S,E,W){
 const u=toUnit(S,E),v=toUnit(E,W),T=pointM(W,v,-16.2),angle=normalizeDeg(ang(v)-ang(u));
 const outer=hfRailCurve(E,u,v,angle,30.2,[370.4,251.2],T,23.5,1,true);
 const inside=hfRailCurve(E,u,v,angle,30.2,[342.5,334.5],T,23.5,-1,true);
 const D=hfRailD(outer.list)+' L '+hfRailD(inside.list.slice().reverse()).slice(2)+' Z';
 const lines=hfRailD(outer.list)+' '+hfRailD(inside.list);
 const stripes=[];
 for(let i=0;i<3;i++){
  const r=[24.1,16.3,8.5][i],d=[18.8,11.4,4][i];
  const q=hfRailCurve(E,u,v,angle,r,[369.4,258.4+8.32*i],T,d,1,false);
  stripes.push(hfRailD(q.list))
 }
 const side=angle>=0?outer:inside;
 const base=centroid2(side.top,side.low),turn=toUnit(base,E),n=mul2(left2(turn),angle>=0?1:-1);
 const len=clamp2(15+Math.abs(angle)*.1,15,28);
 let crease=hfRibbon([pointM(base,turn,.65),pointM(pointM(base,turn,.48*len),n,2.1),pointM(pointM(base,turn,len),n,7.8)],[2.5,1.42,.02]);
 if(angle>0){
   const f=pointM(pointM(E,left2(u),-30.15),u,-20),g=pointM(f,left2(u),19);
   crease=hfRibbon([f,pointM(centroid2(f,g),u,3),pointM(g,u,3.8)],[2.25,1.35,.04])
 }
 return {D,lines,stripes,crease,empty:Math.abs(angle)<28}
}
function hfCoverArm(g,k,h,active){
 const key=k+'-',src=g.reg[k],bend=g.reg[key+'bend'];
 const list=[g.reg[key+'upper'],g.reg[key+'lower'],g.reg[key+'seam'],g.reg[key+'cap']];
 for(const n of [src,bend])for(const x of n.children)if(skId(x)==='render'&&/руки|рукав|сустав|Локоть|Предплечье/i.test(x.name))list.push(x);
 for(const x of list){
  if(!x)continue;
  const before=x.getPluginData('hfAlpha');
  if(active){if(before==='')x.setPluginData('hfAlpha',String(x.opacity));if(x.opacity!==0)x.opacity=0}
  else if(before!==''){x.opacity=Number(before);x.setPluginData('hfAlpha','')}
 }
}
function hfArmTailor(g,u,sol){
 if(g.meta.view!==0)return;
 for(const k of ['ra','la']){
  const near=g.reg[k],prev=hfFind(near,'exercise');
  const kinematics=sol.limbs[k],lim=(k==='ra'?1:-1)*kinematics.swing;
  const use=!!(u.pair||((u.demoArm===k||u[k]?.hfPreset)&&lim>4&&lim<130&&!u.chest&&!u.hip&&!u.waist&&!u.dx));
  if(!use){
   if(prev){hfCoverArm(g,k,null,false);prev.remove()}
   continue
  }
  const b=sol.limbs[k];
  const info=k==='la'?[-1,854]:[1,0];
  const map=p=>[info[1]+p[0]*info[0],p[1]-u.dy],M=[[info[0],0,info[1]],[0,1,u.dy]];
  const geo=hfSleeveGeom(map(b.s),map(b.e),map(b.w));
  const n=hfMark(skRect(near,'Рукав · высокая опора',0,0,854,1012),'exercise');
  try{
   n.relativeTransform=relMatrix(wrapInv(toParent(g.top,near)),M);
   near.insertChild(near.children.indexOf(g.reg[k+'-bend']),n);
   skVector(n,'Крой костюма',geo.D,skPaint('#232742'));
   skVector(n,'Силуэт',geo.lines,[],skPaint('#0B0C17'),2.55);
   if(!geo.empty)skVector(n,'Складка',geo.crease,skPaint('#0B0C17'));
   for(const [j,z] of geo.stripes.entries())skVector(n,'Лампас '+(j+1),z,[],skPaint('#FF8010'),5.2,'NONE','ROUND');
   hfCoverArm(g,k,null,true);if(prev)prev.remove()
  }catch(e){if(!n.removed)n.remove();throw e}
 }
}