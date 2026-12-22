function skJointCurve(p,name,path,ink,w=3,opacity=1){
 const n=skVector(p,name,path,[],skPaint(ink),w,'ROUND','ROUND');n.opacity=opacity;return n;
}
function skPointStr(p){return r(p[0])+' '+r(p[1])}
function skWire(points){return 'M '+points.map(skPointStr).join(' L ')}
function skRoundPath(c,radius){
 const x=c[0],y=c[1],b=radius,k=.55228475*b;const fmt=pts=>pts.map(t=>r(t)).join(' ');
 return 'M '+fmt([x,y-b])+' C '+fmt([x+k,y-b,x+b,y-k,x+b,y])+' C '+fmt([x+b,y+k,x+k,y+b,x,y+b])+' C '+fmt([x-k,y+b,x-b,y+k,x-b,y])+' C '+fmt([x-b,y-k,x-k,y-b,x,y-b])+' Z'
}
function skDots(p,name,pts,ink,border='night',rad=7,w=2){return skVector(p,name,pts.map(q=>skRoundPath(q,rad)).join(' '),skPaint(ink),skPaint(border),w)}
function skGripPoint(g,k){const m=g.meta.limbs[k],u=g.state[k],c=m.contacts;
 const active=u.pin?u.anchor:m.leg?1:1;
 return hfContactVector(m,g.state,k,active)
}
function skGuideUpdate(g,sol,flags={}){
 const {top,reg,meta,state}=g,frame=(key,name)=>{const prev=skOn(top,key);
 if(prev)prev.remove();const t=skMark(skRect(top,name,0,0,top.width,top.height),key);return t};
 const drawing=frame('wires','Скелет · суставы'),anchors=frame('pins','Контакты · ладони и подошвы');
 const b=sol.body,q=sol.limbs,spine=[b.hip,b.waist,b.chest,b.neck,b.head];
 const clav=centroid2(q.la.s,q.ra.s),jm=add2(b.neck,mul2(rot2([0,-1],state.head+state.neck+state.hip+state.waist+state.chest),105));
 const bands=[['Плечевой пояс',skWire([q.ra.s,clav,q.la.s])+' '+skWire([clav,b.neck])+' '+skWire([b.head,jm])],['Спина',skWire(spine)],['Таз',skWire([q.rl.s,q.ll.s])]];
 const ends={};for(const k of skLimbs){
  const c=q[k],lm=meta.limbs[k],delta=skGripPoint(g,k),end=add2(c.w,rot2(delta,c.thetaEnd));ends[k]=end;
  if(!lm.leg)ends[k]=add2(c.w,rot2(lm.contacts[1],c.thetaEnd));
  bands.push([skWords[k],skWire([c.s,c.e,c.w,ends[k]])])
 }
 const hash=bands.map(a=>a[1]).join(' ');
 skJointCurve(drawing,'Контур костей',hash,'night',10,.77);
 skJointCurve(drawing,'Ось тела',bands.slice(0,3).map(a=>a[1]).join(' '),'#FFF8EC',4.4);
 const sides=[['Правая сторона',['ra','rl'],'#40E4DC'],['Левая сторона',['la','ll'],'#FFB14D']];
 for(const [name,list,color] of sides){
  const line=list.map(k=>skWire([q[k].s,q[k].e,q[k].w,ends[k]])).join(' ');
  skJointCurve(drawing,name,line,color,5.25);
  const pts=[];for(const k of list)pts.push(q[k].s,q[k].e,q[k].w);skDots(drawing,name+' · оси',pts,color,'night',8.4,2.7);
  skDots(drawing,name+' · центры',pts,'night',color,2.9,1);
 }
 skDots(drawing,'Шея, голова, позвонки',[b.neck,b.head,b.chest,jm],'paper','night',7.4,2.9);
 const o=b.hip;skDots(drawing,'Центр таза',[o],'night','paper',12.3,3.8);skJointCurve(drawing,'Центр вращения',skWire([add2(o,[-6,0]),add2(o,[6,0])])+' '+skWire([add2(o,[0,-6]),add2(o,[0,6])]),'paper',3);
 for(const [k,obj] of Object.entries(q)){
   const active=state[k].pin,lm=meta.limbs[k],ang=obj.thetaEnd,col=k[0]==='l'?'#D86706':'#00787B';
   const mark=active?obj.support:ends[k],pt=lm.leg?[add2(obj.w,rot2(hfContactVector(lm,state,k,2),ang)),add2(obj.w,rot2(hfContactVector(lm,state,k,3),ang))]:[add2(obj.w,rot2(lm.contacts[1],ang))];
   if(lm.leg)skJointCurve(anchors,'Пятка и носок',skWire(pt),col,3.2);
   skDots(anchors,skWords[k]+' · опоры',pt,'paper',col,6,3.5);
   if(active){
    const target=state[k].aim;
    if(dist2(target,mark)>1)skJointCurve(anchors,'Предел досягаемости',skWire([target,mark]),'#CF3B57',3.3);
    const L=14;skBox(anchors,'Цель · '+skWords[k],target[0]-L,target[1]-L,L*2,L*2,dist2(target,mark)>1?'#CF3B57':col,7);
    skJointCurve(anchors,'Фиксатор',skWire([add2(target,[-7,0]),add2(target,[7,0])])+' '+skWire([add2(target,[0,-7]),add2(target,[0,7])]),'paper',3);
   }
 }
 drawing.visible=flags.markers===undefined?!!state.markers:flags.markers;anchors.visible=flags.contacts===undefined?!!state.contacts:flags.contacts;
 drawing.locked=true;anchors.locked=true;g.reg.wires=drawing;g.reg.pins=anchors;return [drawing,anchors]
}