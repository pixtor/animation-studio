const HF_HOME='55:932351';
function hfMark(n,t){n.setPluginData('hfPart',t);return n}
function hfTag(n){return n&&n.getPluginData('hfPart')}
function hfFind(n,tag){return n&&n.children&&n.children.find(x=>hfTag(x)===tag)}
function hfFigureInfo(g){
 const info={};
 for(const k of skHands){
  const q=g.reg[k+'-hand'],active=g.state.fingers&&g.state.fingers[k];
  if(q&&q.type==='INSTANCE'&&q===skGetHand(q)&&q.parent.type==='FRAME'&&Math.abs(q.width/q.height-148/150)<.002){
   const ref=comp(q),t=active?hfClean(active):hfFromVariant(ref);
   if(!active&&haCanRest(t)&&haInContact(q))t.flat=true;
   t.side=ref['Рука'];
   info[k]={q:t,live:!!active,ref,convert:false}
  }
 }
 return info
}
function hfFromVariant(ref){
 const p=ref['Жест'],v=parseInt(ref['Ракурс'],10);
 check(HF_GEST[p]&&HF_VIEWS[v-1],'Неизвестный жест или ракурс кисти.');
 const t=hfBasePose(p,v,ref['Рука']||'Левая');if(ref.hfPad&&haCanRest(t))t.flat=true;return t
}
function hfPeg(q,active,detail=false){
 const p=q.parent,ref=comp(q),old=hfFind(p,'live');
 if(!active){
  if(old){const visible=old.getPluginData('hfOrig')!=='0';q.visible=visible;old.remove()}
  return null
 }
 check(ref&&ref['Рука']&&q.parent.type==='FRAME','Пальцы доступны на рабочей копии кисти.');
 const t=hfClean(active);t.side=ref['Рука'];
 const code='h34.'+(detail?'d.':'')+hfShapeKey(t),size=q.width,order=p.children.indexOf(q);
 if(old&&old.getPluginData('hfKey')===code&&Math.abs(old.width-size)<.001){
  old.relativeTransform=q.relativeTransform;if(q.visible)q.visible=false;old.visible=true;return old
 }
 let rig;
 const saved=old?old.getPluginData('hfOrig'):(q.visible?'1':'0');
 const prior=p.children.slice();
 try{
   rig=hfDraw(p,t,detail);
   if(Math.abs(size-148)>.001)rig.rescale(size/148);
   rig.setPluginData('hfKey',code);rig.setPluginData('hfOrig',saved);
   p.insertChild(order+1,rig);rig.relativeTransform=q.relativeTransform;
   check(dist2(proj(q.relativeTransform,[q.width*.5,q.height*22/150]),proj(rig.relativeTransform,[rig.width*.5,rig.height*22/150]))<.01,'Переместилось запястье');
   if(old)old.remove();
   q.visible=false;return rig
 }catch(err){
   for(const a of p.children)if(!prior.includes(a)&&!a.removed&&hfTag(a)==='live')a.remove();
   throw err
 }
}
function hfSync(g,u){
 for(const k of skHands){
  const q=g.reg[k+'-hand'],active=u.fingers&&u.fingers[k];
  if(!q||q.type!=='INSTANCE'||q.parent.type!=='FRAME')continue;
  if(!active&&!hfFind(q.parent,'live'))continue;
  if(active){active.side=comp(q)['Рука'];if(haCanRest(active))haSetContact(q,active)}
  hfPeg(q,active,!!active&&!!active.guides)
 }
}
function hfKeyBlend(u,A,B,f){
 const aa=A.u.fingers||{},bb=B.u.fingers||{};
 if(!A.u.fingers&&!B.u.fingers)return;
 u.fingers={};
 for(const k of skHands){
  const a=aa[k],b=bb[k];if(!a&&!b)continue;
  const from=a||hfFromVariant(A.details.hands[k]),to=b||hfFromVariant(B.details.hands[k]);
  const q=hfBlend(from,to,f);
  if(!a&&from.p!==A.details.hands[k]['Жест']&&f<.5)continue;
  if(!b&&to.p!==B.details.hands[k]['Жест']&&f>=.5)continue;
  q.guides=!!(a&&b&&a.guides&&b.guides);
  u.fingers[k]=q
 }
 if(!Object.keys(u.fingers).length)delete u.fingers
}
function hfTurnRestore(r,u){
 if(!u.fingers)return r;
 r.u.fingers={};
 for(const k of skHands){
  const active=u.fingers[k],ref=r.details.hands[k];
  if(!active||!ref)continue;
  const q=hfClean(active);q.v=hfFromVariant(ref).v;q.side=ref['Рука'];r.u.fingers[k]=q
 }
 return r
}
function hfSoloInfo(frame){
 const a=skGetMeta(frame,'handLab'),q=hfFind(frame,'source');
 check(a&&q,'Выберите всю рамку с кистью');
 return {solo:{q:hfClean(a.q),ref:comp(q),live:a.live,convert:false},saved:a.initial,marks:a.marks||[]}
}
function hfSoloPut(frame,a){
 const prior=skGetMeta(frame,'handLab');
 const q=hfFind(frame,'source'),o=hfClean(a.q);check(q,'Нет исходной кисти');
 const old=comp(q),props={'Жест':o.p,'Рука':o.side,'Ракурс':HF_VIEWS[o.v-1]},M=q.relativeTransform;
 try{
  if(Object.keys(props).some(k=>props[k]!==old[k])){q.setProperties(props);q.relativeTransform=M}
  haSetContact(q,o);
  const n=hfPeg(q,a.live?o:null,true);
  a.q=o;hfAlignSolo(frame,a,prior);skSetMeta(frame,'handLab',a);
  return n
 }catch(e){try{q.setProperties(old);q.relativeTransform=M;if(prior)haSetContact(q,prior.q)}catch(x){}throw e}
}
function hfUserChange(g,k,q,app){
 check(skHands.includes(k),'Выберите руку Эмиля');
 check(!skLightMask(g),'Откройте позу без закреплённых рукояток.');
 const allowed=hfFigureInfo(g)[k];check(allowed,'Подходит свободная кисть в рабочей копии.');
 const u=skCopyData(g.state);
 if(q){
  if(!u.fingers)u.fingers={};
  const fresh=hfClean(q);fresh.side=allowed.ref['Рука'];u.fingers[k]=fresh
 }else if(u.fingers){
  delete u.fingers[k];if(!Object.keys(u.fingers).length)delete u.fingers
 }
 const hand=g.reg[k+'-hand'],prior=comp(hand),M=hand.relativeTransform,rest=haInContact(hand);
 try{
  if(q)haHoldVariant(hand,u.fingers[k]);
  skRunState(g,u,app)
 }catch(e){
   try{hand.setProperties(prior);hand.relativeTransform=M;haSetContact(hand,{...hfFromVariant(prior),flat:rest})}catch(x){}
   throw e
 }
 return q?'Положение пальцев сохранено.':'Восстановлен связанный рисунок.'
}
function hfHandInstance(app,t){
 const list=app.z.hands.children,main=list.find(o=>{const p=o.variantProperties;return p&&p['Жест']===t.p&&p['Рука']===t.side&&p['Ракурс']===HF_VIEWS[t.v-1]});
 check(main,'Не найдена кисть '+t.p+' '+t.v);return main
}
function hfWidget(p,app,t,x,y,scale,tag,marks=[]){
 const a=hfClean(t),f=hfMark(skRect(p,tag,x,y,148*scale,150*scale),'widget');
 const q=hfMark(skAt(f,hfHandInstance(app,a),'Связанный вариант кисти',0,0,scale),'source');
 hfSoloPut(f,{q:a,initial:a,live:true,marks:marks.map(q=>hfClean(q))});
 return f
}
function hfWidgetState(f){return Object.assign({kind:'hand',id:f.node.id,title:f.node.name,view:1},hfSoloInfo(f.node))}
async function hfSoloAction(app,f,e){
 const n=f.node;
 check(f.kind==='hand'&&hfTag(n)==='widget','Выберите кисть для редактирования.');
 const a=skGetMeta(n,'handLab');check(a,'Не найдены параметры кисти.');
 let message='Положение пальцев сохранено.';
 if(e.type==='fingers'){
   if(!e.q){a.live=false;message='Восстановлен связанный вариант кисти.'}
   else{a.q=hfClean(e.q);a.live=true}
   hfSoloPut(n,a)
 }else if(e.type==='fingerReset'){
  a.q=hfClean(a.initial);a.live=true;hfSoloPut(n,a);message='Исходное положение возвращено.'
 }else if(e.type==='fingerKey'){
  if(!a.marks)a.marks=[];
  const i=e.idx;if(e.action==='save'){check(a.marks.length<12,'В одном цикле доступно 12 ключей.');a.marks.push(hfClean(a.q));message='Ключ '+a.marks.length+' добавлен.'}
  else{
   skAssertKey(i,a.marks);
   if(e.action==='shift'){const j=i+(e.dir===1?1:-1);skAssertKey(j,a.marks);const prev=a.marks.splice(i,1);a.marks.splice(j,0,prev[0]);message='Ключи переставлены.'}
   if(e.action==='drop'){a.marks.splice(i,1);message='Ключ удалён.'}
   if(e.action==='replace'){a.marks[i]=hfClean(a.q);message='Обновлён ключ '+(i+1)+'.'}
   if(e.action==='restore'){a.q=hfClean(a.marks[i]);a.live=true;hfSoloPut(n,a);message='Выбран ключ '+(i+1)+'.'}
  }
  skSetMeta(n,'handLab',a)
 }else if(e.type==='fingerBuild')return await hfUserClip(app,n,a,e);
 else throw Error('Выберите действие с кистью.');
 return {data:hfWidgetState(f),message}
}