function caBodyParam(rec,e){
 const s=skCopyData(rec);check(!!s.u,'Выберите персонажа целиком.');
 const v=s.view,u=s.u,k=e.k,c=k&&u[k],key=e.key;
 const num=Number(e.v),meta=caMeta(s.actor,v);
 if(key==='view'){check(skDirs8[num],'Выберите ракурс');return uniCastView(s,num,!!e.keep)}
 if(key==='markers')u.markers=!!e.v;
 else if(key==='pose')return uniStyleCopy(s,caPose(s.actor,e.v));
 else if(key==='blank')return uniStyleCopy(s,caBlank(s.actor,v));
 else if(key==='emblem'){u.emblem=!!e.v;s.opt.emblem=!!e.v}
 else if(key==='hand'){
   return uniSetHand(s,k,e.v);
 }else if(!k){
   const cap={dx:390,dy:380,waist:39,hip:90,chest:24,neck:23,head:35}[key];
   check(cap&&Number.isFinite(num),'Выберите ось корпуса.');u[key]=clamp2(num,-cap,cap);
   if(key==='head')s.q.roll=u.head
 }else{
   check(skLimbs.includes(k),'Укажите сторону.');
   if(key==='reset'){u[k]=skNeutral(v)[k];if(s.opt.front)delete s.opt.front[k];if(s.opt.behind)delete s.opt.behind[k];if(s.opt.layers)delete s.opt.layers[k];if(s.opt.forwardLeg===k)delete s.opt.forwardLeg}
   else if(key==='layer'){
     check(['front','back','auto'].includes(e.v),'Неизвестный слой');
     c.layer=e.v==='auto'?'auto':e.v==='front'?'over':'far';
     if(skHands.includes(k)){
       s.opt.layers={...s.opt.layers,[k]:e.v};
       if(['an','aa'].includes(rec.actor)){s.opt.front={...s.opt.front,[k]:e.v==='front'};s.opt.behind={...s.opt.behind,[k]:e.v==='back'}}
     }
     else {const pair=k==='ll'?'rl':'ll';u[pair].layer=e.v==='auto'?'auto':e.v==='front'?'far':'over';if(e.v==='auto')delete s.opt.forwardLeg;else s.opt.forwardLeg=e.v==='front'?k:pair}
   }else if(key==='sole'){check(skFeet.includes(k),'Выберите ногу.');s.opt.soles={...s.opt.soles,[k]:clamp2(num,0,100)}}
   else if(key==='pin'){if(e.v&&!c.pin)skPinTo(meta,u,k,0);else if(!e.v&&c.pin)skUnpin(meta,u,k)}
   else if(key==='pole')c.reverse=!!e.v;
   else if(key==='point'||key==='x'||key==='y'){
     if(!c.pin)skPinTo(meta,u,k,0);
     if(key==='point'){
       check(Array.isArray(e.v)&&e.v.length===2&&e.v.every(t=>Number.isFinite(t)),'Нужна точка опоры.');
       c.aim=e.v.map(t=>clamp2(t,-560,1480))
     }else c.aim[key==='x'?0:1]=clamp2(num,-560,1480);
   }else{
    check(Number.isFinite(num)&&['swing','fold','roll','lenA','lenB'].includes(key),'Выберите сустав.');
    if(c.pin&&key!=='roll')skUnpin(meta,u,k);
    if(key==='lenA'||key==='lenB')c[key]=clamp2(num,.3,1);
    else if(key==='fold'){const a=meta.limbs[k].turnAngle;c.fold=clamp2(num+a,-153,153)-a}
    else c[key]=clamp2(num,-180,180)
   }
 }
 return s
}
function caChangeQ(q,e){
 if(e.type==='hdDrag')return hdDrag(q,e.k,e.dx,e.dy,!!e.pair);
 if(e.type==='hdAll')return hdFrom(e.q);
 return hdParam(q,e.key,e.v)
}
function caApplyHead(g,q,app){
 const u=skCopyData(g.state),prior=skFrameData(g);
 if(q){u.head=clamp2(q.roll||0,-35,35);u.faceRig=hdFrom({...q,roll:0})}
 else delete u.faceRig;
 try{skRunState(g,u,app)}catch(err){skPutFace(g,prior.details);skRunState(g,prior.u,app);throw err}
}
function caTimedEm(keys){
 const frames=[],order=[];let end=0;
 for(const [i,t]of keys.entries()){frames.push([i,i,0]);order.push([end,i]);end+=clamp2(Math.round(t.hdTime||4),1,96)}
 return {frames,order,end,mode:'hold'}
}
async function caEmStory(app,src,kind,text){
 const g0=skPoseRead(src.node),start=hdFromFigure(g0),timer=hdStory(start,kind,text);
 const g=await skPanelCopy(app,src,{type:'copy'});
 try{
  const a=skFrameData(g),list=[];
  for(const z of timer){
    const t=skCopyData(a);t.u.faceRig=hdFrom({...z.q,roll:0});t.u.head=clamp2(z.q.roll,-35,35);t.details.face=hdNames(z.q);t.hdTime=z.len;list.push(t)
  }
  skFrameSet(g,list);skSetMeta(g.top,'loop',null);
  g.top.name='Эмиль · '+HD_MOVES.find(x=>x[0]===kind)[1]+' · '+skDirs8[g.meta.view];
  caApplyHead(g,start,app);
  return caResult(g.top,'Сохранены ключи мимики в новой позе. Ритм можно собрать в «Ключах».')
 }catch(e){if(!g.top.removed)g.top.remove();throw e}
}
async function caDispatch(app,f,e){
 if(['caJoint','caWardrobe','caTransfer','caShared','caShort'].includes(e.type))return uniPanelCommand(app,f,e);
 if(e.type==='caNew'){
    const id=e.actor||'em',chosen=Number.isInteger(e.turn)&&!!HD_D[e.turn],v=chosen?caBodyForHead(e.turn):skDirs8[e.v]?e.v:1;
    const turn=chosen?e.turn:HD_V.indexOf(v);
    if(e.body){
      if(id==='em'&&e.native){
       const g=await skPanelCopy(app,null,{type:'new',v});
       if(chosen&&turn!==HD_V.indexOf(v)){caApplyHead(g,hdPreset(turn),app);skSetMeta(g.top,'startPose',skFrameData(g))}
       return caResult(g.top,'Поза Эмиля готова.')
      }
      const rec=e.pose===undefined?caBlank(id,v):caPose(id,e.pose);
      return caCreate(app,chosen?caWithQ(rec,hdPreset(turn)):rec)
    }
    return caCreate(app,caHead(id,hdPreset(turn,0)))
 }
 if(e.type==='caCycle'){
    const id=e.actor||f&&caReadData(f).rec.actor;
    let marks=caLoop(id,e.mov,e.v);
    if(f&&f.node&&(CA_KINDS.includes(f.kind)||f.kind==='free')){
      const s=uniOriginal(f).rec;
      if(s.u&&s.actor===id)marks=marks.map(z=>uniStyleCopy(s,z,true))
    }
    return caCreate(app,marks[0],marks,'Восемь фаз в рабочей копии. Откройте «Ключи».')
 }
 check(f&&f.node,'Выберите образец головы или позу.');
 if(f.kind==='free'){
   const g=skPoseRead(f.node);
   if(e.type==='caExtract'){
     const full=skKeyStrip(g);
     const keys=full.map(t=>caHead('em',{...hdFrom(t.u.faceRig,t.details.face),roll:t.u.head||0},t.hdTime||4));
     return caCreate(app,caHead('em',hdFromFigure(g)),keys,'Голова отделена в рабочей копии.')
   }
   if(e.type==='caStory')return caEmStory(app,f,e.key,e.text);
   check(!f.shield,'Сначала создайте рабочую копию.');
   caApplyHead(g,e.type==='hdNative'?null:caChangeQ(hdFromFigure(g),e),app);
   return {data:skPanelState(f,g),message:e.type==='hdNative'?'Показан исходный компонент головы.':''}
 }
 check(CA_KINDS.includes(f.kind),'Откройте рабочую позу.');
 const n=f.node,d=caReadData(f),s=d.rec;
 if(e.type==='caCopy')return caCreate(app,s,d.marks);
 if(e.type==='caExtract')return caCreate(app,caHead(s.actor,s.q),d.marks.map(t=>caHead(t.actor,t.q,t.len)));
 if(e.type==='caAttach'){
   if(s.actor==='em'&&e.native){
     const g=await skPanelCopy(app,null,{type:'new',v:caBodyForHead(s.q.turn)});
     caApplyHead(g,s.q,app);skSetMeta(g.top,'startPose',skFrameData(g));
     if(d.marks.length){const a=skFrameData(g);skFrameSet(g,d.marks.map(frame=>{const t=skCopyData(a);t.u.faceRig=hdFrom({...frame.q,roll:0});t.u.head=clamp2(frame.q.roll,-35,35);t.details.face=hdNames(frame.q);t.hdTime=frame.len;return t}))}
     return caResult(g.top,'Голова и мимика на полной фигуре.')
   }
   const a=caBlank(s.actor,caBodyForHead(s.q.turn));
   return caCreate(app,caWithQ(a,s.q),d.marks.map(t=>({...caWithQ(a,t.q),len:t.len})))
 }
 if(e.type==='caTo'){
   const id=e.actor;caRole(id);
   return caCreate(app,caHead(id,s.q),d.marks.map(t=>caHead(id,t.q,t.len)),'Мимика перенесена. В исходнике ничего не менялось.')
 }
 if(e.type==='caSource'){
   const src=d.clip&&d.clip.src&&await node(d.clip.src);check(src,'Ключи находятся в самой сцене. Создайте копию.');
   return caResult(src,'Открыт исходник движения.')
 }
 if(e.type==='caStory'){
    const marks=caStory(s,e.key,e.text);return caCreate(app,marks[0],marks,'Для движения подготовлено ключей — '+marks.length+'.')
 }
 if(e.type==='caBuild')return caOutput(app,n,d,e.opts||{});
 check(f.kind==='actor'&&!(d.guard&&d.base===n.id)&&Math.abs(n.width-(s.u?854:320))<.1,'Сначала создайте рабочую копию.');
 let message='',paint=true;
 if(e.type==='caInitial')d.rec=skCopyData(d.start);
 else if(e.type==='caKey'){message=caListEdit(d,e);paint=e.action==='restore'}
 else if(e.type==='caBody')d.rec=caBodyParam(s,e);
 else if(e.type==='caTiming'){d.rec.len=clamp2(Math.round(e.v)||1,1,96);paint=false}
 else if(['hdEdit','hdDrag','hdAll'].includes(e.type))d.rec=caWithQ(s,caChangeQ(s.q,e));
 else throw Error('Выберите настройку персонажа.');
 if(paint)caUpdate(n,d);else caPut(n,d);
 const data=caState(f);return {data,message:message||data.warnings[0]||''}
}