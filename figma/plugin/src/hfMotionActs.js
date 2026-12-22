function skAssertKey(idx,list){check(Number.isInteger(idx)&&idx>=0&&idx<list.length,'Укажите номер ключа')}
function skApplyForm(g,op,app){
 const details=skPoseDetails(g);
 if(op.k==='head'){
  check(op.key==='Поворот'||op.key==='Эмоция','Не найден параметр головы');
  const list=op.key==='Поворот'?app.info.faces:app.info.emotions;
  check(list.includes(op.v),'Проверьте вариант головы');details.face[op.key]=op.v;
  if(g.state.faceRig){const h=g.state.faceRig;if(op.key==='Эмоция')g.state.faceRig=hdPreset(h.turn,op.v,{guide:h.guide});else h.turn=hdDir(op.v)}
 }else if(skFeet.includes(op.k)){
  foManual(g,op.k,g.state);
  const q=details.shoes[op.k],a=app.info.footwear;
  check(q&&['Ракурс','Фаза'].includes(op.key),'Выберите кроссовок');
  if(op.key==='Ракурс'){
   check(a[op.v]&&a[op.v].length,'Не найден вид кроссовка');
   q['Ракурс']=op.v;if(!a[op.v].includes(q['Фаза']))q['Фаза']=a[op.v][0]
  }else{
   check(a[q['Ракурс']].includes(op.v),'Проверьте фазу обуви');q['Фаза']=op.v
  }
 }else if(op.k==='watch'){
  check(app.info.watches.includes(op.v),'Проверьте вид часов');details.watch=op.v
 }else{
  check(skHands.includes(op.k)&&['Жест','Ракурс'].includes(op.key),'Выберите кисть');
  const values=op.key==='Жест'?app.info.gestures:app.info.projections;
  check(values.includes(op.v),'Проверьте жест и ракурс');
  if(op.key==='Жест'&&skLightMask(g))check(op.v==='Гриф','У скакалки нужен хват «Гриф»');
  details.hands[op.k][op.key]=op.v;
  if(g.state.fingers&&g.state.fingers[op.k]){
   const active=g.state.fingers[op.k];
   if(op.key==='Жест'&&HF_GEST[op.v])g.state.fingers[op.k]=Object.assign(hfBasePose(op.v,active.v,active.side),{guides:active.guides,pin:active.pin,prop:active.prop});
   else if(op.key==='Ракурс'&&parseInt(op.v,10)<=HF_VIEWS.length){
     const idx=parseInt(op.v,10);
     check(!active.prop||hfAllowed(active.prop).includes(idx),'Снимите предмет или выберите доступный для него ракурс в разделе «Пальцы и предмет».');
     active.v=idx;if(!haCanRest(active))delete active.flat
   }
   else delete g.state.fingers[op.k]
  }
 }
 skPutFace(g,details);skRunState(g,g.state,app)
}
function skApplyDials(f,e){
 const n=f.node,d=skDialRead(n),tip=e.type==='dial';
 const oldV=d.view,v=tip?oldV:e.v;
 if(tip){
  if(e.key==='wa'){check(skLeans.includes(e.v),'Выберите наклон');d.wa=e.v}
  else if(e.key==='axis'&&skLimbs.includes(e.k))d.dials[e.k]=!!e.v;
  else if(e.k==='head'&&(e.key==='Поворот'||e.key==='Эмоция'))d.face[e.key]=e.v;
  else if(skHands.includes(e.k)&&(e.key==='Жест'||e.key==='Ракурс'))d.hands[e.k][e.key]=e.v;
  else{
   check(skLimbs.includes(e.k)&&[0,1,2].includes(e.idx),'Укажите сустав');
   check(skValues(v,e.k,['root','mid','end'][e.idx]).includes(e.v),'Выберите доступный угол');
   d.limbs[e.k][e.idx]=e.v
  }
 }
 check(!!skDirs8[v],'Выберите ракурс');
 const t=skTranslateNative(n,d,v);
 const p=skViewSelector(n);
 for(const k of skLimbs)if(t.data.dials[k]!==d.dials[k]){
  const mid=skFindMain(p,k).findOne(q=>skByProp(q,skPropAngle(k,'mid'))),key=Object.keys(mid.componentProperties).find(y=>y.startsWith('Оси '));
  if(key){const opts={};opts[key]=d.dials[k];mid.setProperties(opts)}
 }
 return t.changed.length?'В этом ракурсе выбран ближайший угол. '+t.changed.join(', '):tip?'Поза обновлена.':'Сохранены углы и жесты. '+skDirs8[v]+'.'
}
function skPoseStep(g,e,app){
 if(e.type==='foot')return foChange(g,e,app);
 if(e.type==='hfArm')return hfPoseGrip(g,e,app);
 if(e.type==='pair')return hfPairChange(g,e,app);
 if(e.type==='fingers')return hfUserChange(g,e.k,e.q,app);
 const list=skKeyStrip(g);
 const i=e.idx;
 if(e.type==='save'){list.push(skFrameData(g));skFrameSet(g,list);return 'Добавлен ключ '+list.length+'.'}
 if(['restore','replace','drop','shift'].includes(e.type)){
  skAssertKey(i,list);
  if(e.type==='restore'){
   const rec=skCopyData(list[i]);rec.u.markers=g.state.markers;rec.u.contacts=g.state.contacts;
   skPutFace(g,rec.details);skRunState(g,rec.u,app);return 'Выбран ключ '+(i+1)+'.'
  }
  if(e.type==='replace')list[i]=skFrameData(g);
  else if(e.type==='drop')list.splice(i,1);
  else{skAssertKey(i+e.dir,list);const one=list.splice(i,1)[0];list.splice(i+e.dir,0,one)}
  skFrameSet(g,list);return e.type==='drop'?'Ключ удалён.':'Ключи обновлены.'
 }
 if(e.type==='face'){skApplyForm(g,e,app);return ''}
 check(!e.k||skLimbs.includes(e.k),'Выберите руку, ногу или корпус');
 if(e.type==='axis'&&e.key==='ropeDeg')check(skLightMask(g),'Нет скакалки');
 skEditRig(g,e,app);return ''
}
function skRelimit(u,k,meta){
 const c=u[k],a=meta.limbs[k].turnAngle;
 c.fold=clamp2(c.fold+a,-155,155)-a
}
function skDialPoseApprox(g,U){
 const v=g.meta.view,sol=skKinematics(g.meta,U),r={view:v,wa:0,limbs:{}};for(const k of skLimbs){
  const q=sol.limbs[k],m=g.meta.limbs[k],front=skFrontLeg(v,k);
  r.limbs[k]=[q.swing*skViewFactor(v,k,'root'),q.fold*skViewFactor(v,k,'mid'),q.roll*skViewFactor(v,k,'end')];
  if(front){
   const [s,e,w]=m.points,len=(dist2(q.e,q.s)+dist2(q.e,q.w))/2;
   const alpha=2*Math.acos(clamp2(len/206,.7071,1))/DEG;
   const a=s=>Math.min(90,Math.max(-90,s));const t=r.limbs[k];
   t[0]=a(t[0]/(t[0]>0 ? .093:.067));t[1]=Math.max(Math.abs(t[1]),alpha);t[2]=a(t[2]/.31)
  }
 }
 return r
}
async function skTurnFree(parent,src,app,view){
 const from=skPoseRead(src),g0=await skPriorView(from),m0=g0.meta,front=view===0||view===4;
 if(g0.meta.view===view){
  const g=skPoseRead(skClone(parent,g0.top,offset(0,0)));
  try{const u=skCopyData(g.state);u.markers=from.state.markers;u.contacts=from.state.contacts;
   skRunState(g,u,app);return g
  }catch(e){if(!g.top.removed)g.top.remove();throw e}
 }
 const g=await skBuildDialRig(parent,app,view,null);
 try{
 const base=skPoseDetails(g),prev=skPoseDetails(g0),rotate=await gtRotations(g0,g);
 function convert(state,art){
   const before=g0.state;g0.state=skCopyData(state);
   let u;
   try{u=skTransferCore(g0,g)}finally{g0.state=before}
   skTurnBody(g0.meta,g.meta,state,u);
   const d=skDialPoseApprox(g0,state);
   for(const k of skFeet){
    const c=u[k],a=d.limbs[k];if(c.pin)skUnpin(g.meta,u,k);
    if(front){
     c.swing=skFrontScale(view,k,'root',a[0]);
     c.fold=skViewFactor(view,k,'end')*Math.abs(a[1])*.062;
     c.roll=skFrontScale(view,k,'end',a[2])-c.fold;
     c.lenA=1-.19*Math.pow(Math.sin(a[1]*DEG*.8),2);c.lenB=1-.36*Math.pow(Math.sin(a[1]*DEG*.7),2)
    }else if(skFrontLeg(m0.view,k)){
     c.swing=skViewFactor(view,k,'root')*a[0];c.fold=skViewFactor(view,k,'mid')*a[1];c.roll=skViewFactor(view,k,'end')*a[2]
    }
    skRelimit(u,k,g.meta);if(state[k].pin)skLiftContact(g0.meta,g.meta,state,u,k)
   }
   for(const k of skHands)if(!u[k].pin)skRelimit(u,k,g.meta);
   if(!skLightMask(g0))skAdjustHands(g0.meta,g.meta,state,u,art);
   const detail=skCopyData(base);skShoeTurn(detail,art,app.info.footwear);if(art.face&&detail.face)detail.face['Поворот']=skHeading(art.face['Поворот'],g0.meta.view,view);
   if(art.face&&detail.face)detail.face['Эмоция']=art.face['Эмоция'];
   for(const k of skHands)if(art.hands[k]&&detail.hands[k])detail.hands[k]['Жест']=art.hands[k]['Жест'];
   const attached=skLightMask(g0);
   if(attached){const art=skPoseDetails(g);art.face=detail.face;return {u:skRopeTransfer(g0.meta,g.meta,state,u,attached),details:art}}
   return {u,details:detail}
 }
 function project(u,detail){const r=convert(u,detail);const a=foTransferred(g,hfTurnRestore(rotate?rotate(u,detail,r):r,u),u);if(u.faceRig){a.u.faceRig=hdFrom(u.faceRig);hdFaceDetails(g,a.u,a.details)}return a}
 const orig=skKeyStrip(g0),list=orig.map(t=>project(t.u,t.details));
 const t=project(g0.state,prev);skReuseLocks(orig.concat([{u:g0.state}]),list.concat([t]));t.u.markers=from.state.markers;t.u.contacts=from.state.contacts;
 skPutFace(g,t.details);skRunState(g,t.u,app);skFrameSet(g,list);skViewLink(g0,g);return g
 }catch(e){if(!g.top.removed)g.top.remove();throw e}
}
async function skPanelCopy(app,focus,e){
 const place=app.temp?{root:app.temp,x:1050,y:520}:skPlaceFor(app.page);
 const type=e.type;
 const sel=type==='new'?null:focus;check(!sel||['free','native','wrapped','preset','rope','gait'].includes(sel.kind),'Выберите Эмиля целиком');
 let g;
 try{
  if(sel&&sel.kind==='free'&&type==='turn'&&e.v!==skPoseRead(sel.node).meta.view)g=await skTurnFree(place.root,sel.node,app,e.v);
  else g=await skActiveFrom(place.root,sel,app,e.v===undefined?1:e.v);
  const x=g.top;
  x.x=place.x;x.y=place.y;
  const srcAction=skGetMeta(x,'clipSource');x.name='Эмиль · '+(srcAction?srcAction.title+' · ':'')+skDirs8[g.meta.view]+' · '+skNum(place.root.children.filter(q=>skId(q)==='figure').length);
  x.visible=true;x.locked=false;
  check(Math.abs(x.width-854)<.2&&Math.abs(x.height-1012)<.2,'Скопируйте фигуру в исходном размере 854 × 1012');
  const stop=skFrameData(g);skSetMeta(g.top,'startPose',stop);
  return g
 }catch(e){if(g&&g.top&&!g.top.removed)g.top.remove();throw e}
}