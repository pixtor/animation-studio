const skFaceSin=[0,.705,1,.705,0,-.705,-1,-.705],skFaceCos=[1,.709,.068,-.709,-1,-.709,.068,.709];
function skEndCode(v){return [0,1,2,3,4,3,2,1][v]}
function skHandleCenter(g,k){
 const hand=g.reg[k+'-hand'],q=skGetHand(hand),view=Number(comp(q)['Ракурс'].slice(0,2));
 const side=comp(q)['Рука']==='Правая'?-1:1;
 const pt=view===3?[74-side*12,66.1]:view===7?[74+side*12,66.1]:[74,66];
 return inSpace(g.top,q,pt)
}
function skAnchorKnobs(g,kit,degree){
 const out=[],v=g.meta.view,t=degree*DEG,X=-Math.sin(t),Y=Math.cos(t);
 for(const k of skHands){
  const widget=g.reg[k+'-tip'],hand=g.reg[k+'-hand'],code=skEndCode(v),part=kit.parts[code];
  const hName=k+'-rope';let a=skFind(widget,hName);
  if(!a){a=skMark(skAt(widget,part,'Рукоятка · '+skWords[k].toLowerCase(),0,0),hName);widget.insertChild(0,a)}
  const center=skHandleCenter(g,k),c=inLocal(g.top,widget,center);
  const spin=v>4?1:v===4||v===0?(k==='ra'?-1:1)*(v===4?-1:1):-1;
  const basis=unit(sub2(skPointWorld(g,k,[94,65]),skPointWorld(g,k,[74,65])));
  let aim=basis[0]*spin<0?mul2(basis,-1):basis;
  const rot=ang(aim);const screen=normalizeDeg(rot-(spin<0?180:0));
  const lead=spin*-1*clamp2(-spin*screen*(v===2||v===6 ? .66:.86)-Y*8+X*3,2,54);
  const dir=rot2([spin,0],code===0||code===4?0:lead);
  const locd=sub2(inLocal(g.top,widget,add2(center,dir)),c);
  setPolar(a,c,ang(locd));
  const p=inSpace(g.top,a,add2(skHandlePivot,skCapEnds[code]));
  out.push({k,p,c:center,tip:a.id,code})
 }
 return out
}
function skCableData(v,h,degrees){
 const phi=DEG*degrees,cs=skFaceCos[v],sn=skFaceSin[v],front=-Math.sin(phi),down=Math.cos(phi);
 const A=h[0].p,B=h[1].p,center=centroid2(A,B),S=mul2(sub2(B,A),.5),L=219;
 const half=dev=>[front*(-sn)*dev,down*dev];
 const span=dist2(A,B)/2;
 const length=546;
 const swell=skFade(down,.73,.975);
 const under=Math.max(0,Math.max(0,down)*length+center[1]-974);
 const radius=length-under/Math.max(.35,down);
 const proj=half(radius),stretchX=[cs*50,0];
 const bottom=add2(center,proj);
 function curve(s){
   const q0=s<0?A:B;
   const q1=add2(pointM(q0,proj,.506+swell*.047),mul2(stretchX,s));
   const q2=add2(pointM(center,proj,1),mul2(S,s*(.725+.30*swell)));
   const depth=[s*sn*L+cs*62,s*sn*(L+50)+cs*(62+front*radius*(.506+swell*.047)),s*sn*(L*(.725+.3*swell))+cs*(62+front*radius),cs*(62+front*radius)];
   return [[q0,q1,q2,bottom],depth]
 }
 const groups={far:[],near:[]};
 for(const [c,depth] of [curve(-1),curve(1)]){
  const roots=cRoots(depth),sub=roots.concat([1]);
  let t0=0,remain=c;
  for(const t of sub){
   const frag=t>=1?[remain,[]]:cSplit(remain,(t-t0)/(1-t0));const t1=(t+t0)*.5,k1=1-t1;
   const z=depth[0]*k1*k1*k1+3*depth[1]*t1*k1*k1+3*depth[2]*t1*t1*k1+depth[3]*t1*t1*t1;
   const name=z>=0?'near':'far';groups[name].push({a:frag[0][0],s:[frag[0]],z:false});t0=t;remain=frag[1];
  }
 }
 return {groups,bottom,center,radius,front,down,A,B,span}
}
function skCordRender(g,handles,degree){
 const data=skCableData(g.meta.view,handles,degree),t=g.top;
 for(const role of ['far','near']){
   const groups=data.groups[role],tag='rope-'+role;
   const prev=skOn(t,tag);if(prev)prev.remove();if(!groups.length)continue;
   const f=skMark(skRect(t,role==='far'?'Шнур · сзади':'Шнур · перед фигурой',0,0,854,1012),tag);
   if(role==='far')t.insertChild(0,f);
   const p=cData(groups);skJointCurve(f,'Контур',p,'#112538',8);skJointCurve(f,'Шнур',p,'#1499A0',4.3)
 }
 return data
}