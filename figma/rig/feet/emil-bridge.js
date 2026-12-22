// Существующий конструктор Эмиля работает в каноническом, ещё не отражённом виде.
// Здесь готовим те же три структуры, что и у исходной библиотеки стоп.
function uniFEModel(model){
 return model!=='run'&&model!=='court'&&model!=='native'&&UNI_F_STYLES.some(v=>v.id===model&&uniFAvailable(v))
}
function uniFEStyles(){
 return UNI_F_STYLES.filter(z=>uniFEModel(z.id)).map(z=>({...z,sole:0}))
}
function uniFEPaint(color){
 if(!color||color==='none')return [];
 const n=parseInt(color.slice(1),16);
 return [{type:'SOLID',visible:true,opacity:1,color:{r:(n>>16&255)/255,g:(n>>8&255)/255,b:(n&255)/255}}]
}
function uniFEEntry(q,key){
 const props=foProps(key),dir=props['Ракурс'],phase=uniFPhase(props['Фаза']);
 const slot=FO_V.indexOf(dir),v=slot<0?2:slot>4?8-slot:slot,k=slot>=4?'rl':'ll';
 const raw={model:q.model,flex:q.flex||0,tip:q.tip||0,rock:phase?0:q.rock||0,dir,phase};
 const t=uniFRoute('em',v,k,raw,{footShade:{[k]:false}});
 const form=uniFDraw(t,0),contact=uniFSole(form,0),pts=contact.pts;
 const vectors=form.layer.paths.map(p=>({
  name:p.name,visible:true,paths:[{s:cPath(p.d,offset(0,0)),rule:p.rule||'NONZERO'}],
  f:uniFEPaint(p.fill),s:uniFEPaint(p.stroke),w:p.w||1,o:p.opacity??1,cap:p.cap||'ROUND',join:p.join||'ROUND',rim:p.stroke?(p.w||1)/2:0
 }));
 const cloud=form.probes.map(([x,y,w])=>[[x+120,y+120],'Контур',w]);
 const source={uniFoot:true,model:q.model,key,vectors,cloud};
 const pr={v:t.mode,i:t.phase,depth:t.depth,p:raw.rock,...uniFValues(t,0)};
 const plan={...form.bones,source,pr,fn:p=>p,o:foBones(t.mode,t.phase)};
 const z={h:add2(FO_A,pts[2]),t:add2(FO_A,pts[3]),c:add2(FO_A,pts[1]),peak:120+contact.low};
 return {plan,z}
}
function uniFESource(model,key){
 if(key?.uniFoot)return key;
 return uniFEEntry({model},key).plan.source
}
function uniFEClear(entry,m,deg){
 const unitScale=Math.hypot(m[0],m[2]);
 let x=0,low=-1e6,high=1e6;
 for(const [p,tag,radius] of entry.plan.source.cloud){
  const pt=rot2(foProject(p,m),deg),rim=radius*unitScale;
  if(pt[1]+rim>low){low=pt[1]+rim;x=pt[0]}
  high=Math.min(high,pt[1]-rim)
 }
 return {x,low,high}
}
function uniFEContacts(frame,matrix){
 const {c,h,t}=frame.z;
 return [[0,0],...[c,h,t].map(p=>round2(foProject(p,matrix)))]
}
function uniFEPlant(q,entry,m,c){
 const {low}=uniFEClear(entry,m,c.roll);
 const ground=p=>round2(rot2([rot2(p,c.roll)[0],low],-c.roll));
 q.pts[1]=ground(mix2(q.pts[2],q.pts[3],.47));
 if(c.anchor===2||c.anchor===3)q.pts[c.anchor]=ground(q.pts[c.anchor])
}
