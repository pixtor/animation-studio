const caBank={sets:{},refs:{},phases:{}};
function caPure(rec){
 const q=rec.q;
 const def=hdPreset(q.turn,0);
 return hdPivot(q.turn)>4?Math.abs(q.pitch)<.001:HD_VECS.every(k=>q[k]===def[k])&&['mouth','look','brow','emo','sweat'].every(k=>q[k]===def[k])
}
function caSignature(rec){
 const kind=rec.u?'body':'head',idx=rec.u?rec.view:rec.q.turn;return rec.actor+'/'+kind+'/'+idx+(rec.u&&rec.outfit==='resort'?'/resort':'')
}
async function caInit(pg,app){
 const root=skGetMeta(pg,'castHome')||{},ext=skGetMeta(pg,'unifiedRig')||{};
 const room={nav:{...root.nav,...ext.nav},refs:{...root.refs,...ext.refs}};
 if(room.nav)Object.assign(PAGES,room.nav);
 app.info.hd=hdConfig();app.info.hd.links=room.nav||{};
 caBank.controls={};caBank.refs=room.refs||{};
 await uniLoadItemBank(ext.items);
 for(const [id,root] of Object.entries(caBank.refs)){
  const s=await node(root);if(!s||!s.children)continue;
  const set=skGetMeta(s,'caSet');if(set?.ctrl)caBank.controls[set.ctrl]=set;
  for(const n of s.children){
   const rec=caSavedActor(skGetMeta(n,'caRecord'));if(rec)caBank.sets[caSignature(rec)]=n
  }
 }
}
function caNormalizeMatrix(n,t){
 const a=Math.hypot(t[0][0],t[1][0]),b=Math.hypot(t[0][1],t[1][1]);
 check(a>.02&&Math.abs(a-b)<.005,'Масштаб крепления должен быть одинаков по осям.');
 if(Math.abs(a-1)>.0001)n.rescale(a);
 n.relativeTransform=[[t[0][0]/a,t[0][1]/a,t[0][2]],[t[1][0]/a,t[1][1]/a,t[1][2]]];
 return n
}
function caLimbPoints(sol){
 const pins={...sol.body};
 for(const k of skLimbs){
  const q=sol.limbs[k];
  pins[k]=q.s;pins[k+'End']=q.w;pins[k+'Bend']=q.e;
  for(const s of ['hand','shoe'])pins[s+k]=q.w
 }
 return pins
}
function caDress(rec){
 rec=uniPrepare(rec);
 if(rec.actor==='em'){
   const meta=caMeta('em',rec.view),sol=skKinematics(meta,rec.u)
   return uniAssemble(rec,uniEmDraw(rec,meta,rec.u,sol))
 }
 const a=caRole(rec.actor),v=rec.view,u=rec.u,q=hdFrom(rec.q),opt={...rec.opt,u,face:caExpression(q),headView:HD_V[q.turn]};
 const meta=caMeta(rec.actor,v),sol=skKinematics(meta,u);
 const parts=caPlaceThigh(a.body(v,sol,opt),opt,rec.actor),mat=a.attachments(v,sol,opt),pins=caLimbPoints(sol);
 const first=parts.findIndex(m=>m.headPart);let last=first;
 if(first>=0)while(parts[last+1]?.headPart)last++;
 return uniAssemble(rec,{a,v,u,sol,meta,opt,q,mat,parts,pins,first,last})
}
function caGuides(p,sol){
 const root=skRect(p,'Скелет · опоры и суставы',0,0,...CA_FORM),b=sol.body;
 const main=[b.hip,b.waist,b.chest,b.neck,b.head],lines=[main],joints=main.slice(),ends=[];
 for(const k of skLimbs){
   const x=sol.limbs[k];lines.push([k.endsWith('l')?b.hip:b.chest,x.s,x.e,x.w]);ends.push(x.w);joints.push(x.s,x.e);
 }
 const w=lines.map(skWire).join(' ');
 skJointCurve(root,'Граница',w,'#102038',7.4,.75);
 skJointCurve(root,'Кости',w,'#57E8D0',3.3);
 skDots(root,'Суставы',joints,'#6CF6E6','#11223E',6.5,2.1);
 skDots(root,'Опоры',ends,'#FFB24A','#11223E',8.4,2.4);
 root.locked=true;return root
}
function caLinkedFace(p,id,q,clean=false,master=false){
 const key=id+'/head/'+q.turn,a=caBank.sets[key];
 if(!master&&a&&!a.removed&&caPure({actor:id,q})&&!q.guide){
   const n=skAt(p,a,'Голова · '+HD_D[q.turn],0,0);hdMark(n,'nested');
   try{n.isExposedInstance=true}catch(e){}
   return n
 }
 const wrap=hdBuildFace(p,q,!clean,clean,id);
 if(!clean&&id!=='em'&&a&&!a.removed&&!master){
  const t=skAt(wrap,a,'Основной ракурс',0,0);t.visible=false;hdMark(t,'reference');wrap.insertChild(0,t)
 }
 return wrap
}
function caPaintBody(p,rec,clean=false){
 const w=caDress(rec),{parts,pins,first,last,mat,q,sol}=w;
 const stage=hdMark(skRect(p,'Сборка · '+skDirs8[rec.view],0,0,...CA_FORM),'ink');
 try{
  if(first>=0){
    hdDrawLayers(stage,parts.slice(0,first),pins,!clean);
    const parent=caLinkedFace(stage,rec.actor,q,clean);
    caNormalizeMatrix(parent,mat.face);
    check(dist2(inSpace(stage,parent,mul2(HD_P,parent.width/220)),sol.body.head)<.35,'Проверьте точку шеи');
    hdDrawLayers(stage,parts.slice(last+1),pins,!clean);
  }else hdDrawLayers(stage,parts,pins,!clean);
  if(!clean)skSetMeta(stage,'pins',{...pins,links:mat});
  if(rec.u.markers)caGuides(stage,sol);
  return stage
 }catch(err){if(!stage.removed)stage.remove();throw err}
}
function caPaint(root,rec,clean=false,isMaster=false){
 if(rec.u)return caPaintBody(root,rec,clean);
 const n=caLinkedFace(root,rec.actor,rec.q,clean,isMaster);
 n.relativeTransform=spinM(HD_P,rec.q.roll,CA_ROOT);
 return n
}
function caWidget(p,rec,marks=[],guard=false){
 const size=rec.u?CA_FORM:CA_FRAME;
 const n=hdMark(skRect(p,caRole(rec.actor).title+' · '+(rec.u?rec.label:'Голова'),0,0,...size),'widget');
 try{
   caPaint(n,rec);caPut(n,{start:skCopyData(rec),rec,marks,guard,base:n.id});
   return n
 }catch(err){if(!n.removed)n.remove();throw err}
}
function caUpdate(n,d){
 const all=n.children.slice(),was=all.filter(t=>['ink','skull','nested'].includes(hdTag(t)));
 check(was.length===1,'Не вижу исходный слой. Выберите полную копию.');
 const fresh=caPaint(n,d.rec);
 try{caPut(n,d);n.insertChild(all.indexOf(was[0]),fresh);was[0].remove()}
 catch(err){if(!fresh.removed)fresh.remove();throw err}
}
function caPut(n,d){
 const {marks,...small}=d;
 check(marks.length<=48,'До 48 ключей за один дубль.');
 const chunks=Math.ceil(marks.length/8),prev=skGetMeta(n,'caData')?.chunks||0;
 for(let k=0;k<chunks;k++)skSetMeta(n,'caKeys'+k,marks.slice(k*8,k*8+8));
 skSetMeta(n,'caData',{...small,chunks});
 for(let k=chunks;k<prev;k++)n.setPluginData('skel26-caKeys'+k,'')
}
function caGet(n){
 const d=skGetMeta(n,'caData');
 check(d&&d.rec&&d.rec.actor,'Для этой позы нет настроек.');
 d.rec=caSavedActor(d.rec)
 if(d.start)d.start=caSavedActor(d.start)
 d.marks=[];for(let i=0;i<d.chunks;i++)d.marks.push(...(skGetMeta(n,'caKeys'+i)||[]).map(caSavedActor));
 return d
}