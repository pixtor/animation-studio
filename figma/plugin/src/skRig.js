const skKeyNames=[['Плечо','Локоть','Запястье'],['Бедро','Колено','Голеностоп']];
function skGuidesAt(src,leg){const t=src.children.find(v=>v.name==='Суставы '+(leg?'ноги':'руки'));check(t,'Оси потеряны '+src.name);return t}
function skInsideFrame(p,h,w,at){const f=skPivot(p,h,proj(wrapInv(toParent(at.root,p)),at.point),w);return f}
function skGraft(target,design,leg,cutMatrix=null,mode='bind'){
 const bare=mode==='bare',root=target,children0=target.children.slice(),axes=jointGuide(root),guide=skGuidesAt(root,leg),key=leg?1:0,dim=leg?[516,494,252]:[362,352,242];
 const transform=cutMatrix||offset(0,0),plan=design.plan,behind=plan.behind;const arr=[],points=[],changes=[],kept=[];
 for(let q=0;q<3;q++)check(dist2(axes[q],proj(transform,plan.joints[q]))<.18,'Оси не совпадают '+target.id+' '+q+' '+JSON.stringify([axes,plan.joints,transform]));
 const attrs=children0.filter(z=>leg?/^Кроссовок$|^Резинка и носок$|^Носок$/.test(z.name):/^Кисть|^Манжета|^Часы/.test(z.name));
 const initial=attrs.map(z=>({a:z,m:z.relativeTransform,refs:z.componentPropertyReferences,visible:z.visible,ex:z.isExposedInstance}));check(attrs.length>=2,'Нет одежды '+root.name);
 const sock=attrs.find(z=>z.name==='Носок'),shoe=attrs.find(z=>z.name==='Кроссовок'),ank=attrs.find(z=>z.name==='Резинка и носок');
 const extShoe=leg&&plan.split&&behind&&children0.indexOf(shoe)>children0.findIndex(a=>a.name==='Бедро');
 const names=skKeyNames[key],frames=[];
 function hinge(p,ix,nm){
  const at=p===root?axes[ix]:proj(wrapInv(toParent(root,p)),axes[ix]),f=skPivot(p,nm||names[ix],at,dim[ix]);
  skMark(f,['base','joint','end'][ix]);skSetMeta(f,'pivot',round2(axes[ix]));frames[ix]=f;points.push([f.id,ix,round2(axes[ix])]);return f;
 }
 function art(p,ix){
  const m=design.parts[ix],loc=plan.joints[ix<2?0:1];
  const n=m.createInstance();p.appendChild(n);n.name=skPartKeys[key][ix];const rel=relMatrix(transform,offset(loc[0]-m.width*.5,loc[1]-m.height*.5));
  n.relativeTransform=p===root?rel:relMatrix(wrapInv(toParent(root,p)),rel);
  skMark(n,'piece'+ix);arr[ix]=n;return n;
 }
 function keep(p,a){
  if(!a)return null;const t=initial.find(i=>i.a.id===a.id);check(t,'Потерян аксессуар');
  p.appendChild(a);a.relativeTransform=relMatrix(wrapInv(toParent(root,p)),t.m);
  if(a.visible!==t.visible)a.visible=t.visible;
  if(t.ex!==a.isExposedInstance)a.isExposedInstance=t.ex;
  if(Object.keys(t.refs||{}).length&&JSON.stringify(a.componentPropertyReferences)!==JSON.stringify(t.refs))a.componentPropertyReferences=t.refs;
  kept.push(a.id);return a;
 }
 const upper=hinge(root,0,leg?'Бедро · от таза':'Плечо · поворот');
 function addUpper(){art(upper,0);art(upper,1);art(upper,2)}
 function addLower(){
   const lower=hinge(upper,1,leg?'Колено · сгиб':'Локоть · сгиб');
   if(leg){
     if(sock)keep(lower,sock);
     if(plan.split&&ank&&children0.indexOf(ank)<children0.findIndex(v=>/^Голень/.test(v.name)))keep(lower,ank);
     if(sock)keep(hinge(lower,2),shoe);
     art(lower,3);
     if(ank&&!kept.includes(ank.id))keep(lower,ank);
     if(!extShoe&&!sock)keep(hinge(lower,2),shoe);
   }else{
     art(lower,3);const pivot=hinge(lower,2);
     keep(pivot,attrs.find(t=>t.name.startsWith('Кисть')));
     keep(lower,attrs.find(t=>t.name.startsWith('Манжета')));
     keep(lower,attrs.find(t=>t.name.startsWith('Часы')));
   }
   return lower
 }
 if(behind){addLower();addUpper();if(extShoe)keep(hinge(upper,2),shoe)}
 else{addUpper();addLower()}
 check(attrs.length===kept.length,'Потеря деталей '+target.id);
 if(!bare)for(const z of children0)if(z!==guide&&z.id!==guide.id&&!kept.includes(z.id)){changes.push(z.id);z.remove()}
 root.appendChild(guide);
 const atEnd=attrs.find(v=>leg?v.name==='Кроссовок':v.name.startsWith('Кисть')),actual=inSpace(root,atEnd,leg?[120,120]:[74,22]);
 const diff=dist2(axes[2],actual);
 check(diff<.3,'Сдвиг опоры '+root.id+' '+diff);
 for(const t of initial){const z=t.a;check(t.visible===z.visible&&t.ex===z.isExposedInstance,'Сброс видимости '+z.id);check(Object.keys(t.refs||{}).every(k=>z.componentPropertyReferences[k]===t.refs[k]),'Сброс свойства '+z.name)}
 skMark(root,'rigged-'+(leg?'leg':'arm'));skSetMeta(root,'anchors',{original:plan.id,axes:axes.map(round2),side:transform[0][0]<0?-1:1,depth:behind?-1:1});
 return {root:root.id,joints:points,partIds:arr.map(z=>z.id),removed:changes,kept,delta:r(diff)};
}