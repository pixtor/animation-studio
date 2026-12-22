const CA_KINDS=['actorSource','actor','actorMotion'];
function caPick(n){
 let candidate,face,copy=false,maybeMaster=null;
 for(let p=n;p&&p.type!=='PAGE';p=p.parent){
   const t=hdTag(p);
   if(t==='movie')return {kind:'actorMotion',node:p};
   if(t==='widget')return {kind:'actor',node:p,head:copy};
   if(t==='master'||t==='sample'||t==='propVariant'&&p.type==='COMPONENT')candidate=p;
   if(t==='propSet'){if(!candidate&&p.children.length)candidate=p.children[0];break}
   if(t==='skull'||t==='nested')copy=true;
   if(t==='skeletonSet'||t==='headSet'){if(!candidate&&p.children.length)candidate=p.children[0];break}
   const k=skId(p);
   if(k==='figure'||k==='handFigure'||k==='own-clip'||k.startsWith('gait-motion')||k.startsWith('gait-diag')||k.startsWith('working-')||k.startsWith('learn-test-')||k==='rope-close'||k==='rope-even'||k==='exercise-play')return null;
   if((p.type==='INSTANCE'||p.type==='COMPONENT')&&!p.id.startsWith('I')){
     const v=p.variantProperties;
     if(v&&v['Поворот']&&v['Эмоция']&&HD_D.includes(v['Поворот'])&&HD_MOODS.includes(v['Эмоция']))face=p;
     else if(v&&p.type==='INSTANCE'&&(v['Поворот']||v['Ракурс'])){
       const props=p.componentProperties||{};
       for(const key of Object.keys(props)){
         if(caBank.controls&&caBank.controls[key]){candidate=p;maybeMaster=caBank.controls[key]}
       }
     }
   }
 }
 if(candidate)return {kind:'actorSource',node:candidate,main:maybeMaster,head:copy};
 if(face&&(!face.parent||face.parent.type!=='INSTANCE')&&face===n)return {kind:'actorSource',node:face,em:true};
 return null
}
function caSource(f){
 const n=f.node,v=n.variantProperties||{};
 if(f.em)return caHead('em',hdFrom({},v));
 let a=caSavedActor(skGetMeta(n,'caRecord'));
 if(!a&&hdTag(n)==='propVariant')a=uniPropMasterPose(n);
 if(!a&&f.main){a=f.main.body?caBlank(f.main.actor,0):caHead(f.main.actor,hdPreset(0));if(f.main.outfit)a.outfit=f.main.outfit}
 check(a,'Выберите персонажа целиком.');
 if(a.u&&skDirs8.includes(v['Ракурс'])){
  const view=skDirs8.indexOf(v['Ракурс']);
  if(a.view!==view)a=uniStyleCopy(a,caBlank(a.actor,view));
  const inner=n.children?.[0]?.children?.find(t=>t.type==='INSTANCE'&&t.variantProperties?.['Поворот']);
  if(inner)a.q.turn=hdDir(inner.variantProperties['Поворот'])
 }else if(!a.u&&HD_D.includes(v['Поворот']))a.q.turn=hdDir(v['Поворот']);
 if(n.type==='INSTANCE'){
   const props=n.componentProperties||{};
   for(const [k,q] of Object.entries(props)){
     if(k.startsWith('Оси лица#'))a.q.guide=!!q.value;
     if(a.u&&k.startsWith('Скелет#'))a.u.markers=!!q.value
   }
 }
 return a
}
function caHeadLive(id,q){
 const art=caHeadArt(id,q);
 return {actor:id,q:art.q,points:art.points,links:hdConnections(art.points),paths:art.layers.flatMap(layer=>layer.paths.filter(p=>p.d).map(t=>[t.d,t.fill||'',t.stroke||'',t.w||0,t.opacity??1,!!t.mask,t.rule||'NONZERO',t.cap||t.lineCap||'ROUND',t.join||t.lineJoin||'ROUND',t.grad||null]))}
}
function caFreeHead(g,f){
 const q=hdFromFigure(g);let clicked=false;
 for(let n=f.inner;n&&n!==g.top&&n.type!=='PAGE';n=n.parent)if(n.id===g.reg.face.id||hdTag(n)==='skull'||skId(n)==='head')clicked=true;
 return {headLive:caHeadLive('em',q),headFocus:clicked,hdOn:!!g.state.faceRig}
}
function caBrief(rec){return {len:rec.len||4,dir:HD_D[rec.q.turn],mouth:HD_MOUTH[rec.q.mouth],title:rec.label||HD_MOODS[rec.q.emo],view:rec.view,actor:rec.actor}}
function caReadData(f){
 if(f.kind==='actorSource')return {rec:caSource(f),marks:[],guard:true,base:f.node.id};
 return caGet(f.node)
}
function caState(f){
 const n=f.node,base={id:n.id,kind:f.kind,title:n.name,view:1};
 const d=caReadData(f),rec=d.rec,meta=d.clip;
 const [w,h]=rec.u?CA_FORM:CA_FRAME;
 const guard=f.kind!=='actor'||(d.guard&&d.base===n.id)||Math.abs(n.width-w)>.1||Math.abs(n.height-h)>.1;
 let sk={};
 if(rec.u){
   const m=caMeta(rec.actor,rec.view),sol=skKinematics(m,rec.u);
   sk=skActState({meta:m,top:n,state:rec.u},sol);
 }
 const clip=meta?{src:meta.src,seconds:r(meta.seq.end/meta.seq.hz),hz:meta.seq.hz,n:meta.seq.order.length,mode:meta.seq.mode}:null;
 return {...base,...sk,actor:rec.actor,unified:uniPanelData(rec),headLive:caHeadLive(rec.actor,rec.q),headFocus:!!f.head,hasBody:!!rec.u,label:rec.label||'',opt:caOptionsFor(rec),time:rec.len||4,shield:!!guard,warnings:sk.warnings||[],keys:d.marks.map(caBrief),clip}
}