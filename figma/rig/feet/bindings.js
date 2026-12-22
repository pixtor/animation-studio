// Сначала устанавливаем реальные опоры в u.feet для обратной кинематики.
// В рендере меняется только обувь, весь порядок перекрытия брюк и ног сохраняется.
function uniFOpt(rec){
 const opt=rec.outfit?{...rec.opt,outfit:rec.outfit}:rec.opt||{};
 return rec.details&&rec.details.shoes?{...opt,shoes:{...rec.details.shoes,...opt.shoes}}:opt
}
function uniFCopy(u){
 const next={...u,feet:{...u.feet}};
 for(const k of UNI_F_SIDE){
  next[k]={...u[k]};
  if(next[k].aim)next[k].aim=next[k].aim.slice()
 }
 return next
}
function uniFTheta(u,k){
 const c=u[k];
 return c.pin?c.roll:normalizeDeg(u.hip+c.swing+c.fold+c.roll)
}
function uniFFlat(raw){
 const q=uniFeetConfig(raw);q.rock=q.flex=q.tip=0;q.phase=0;return q
}
function uniFNeeds(rec,k){
 return !!(rec.u.feet?.[k]||rec.u[k].pin&&rec.u[k].anchor)
}
function uniFBase(rec,k,raw,angle){
 const opt=uniFOpt(rec);
 const rest={...opt,soles:undefined,step:undefined};
 return uniFeetFoot(rec.actor,rec.view,k,uniFFlat(raw),rest,angle).pts
}
function uniFeetPrepare(rec,meta){
 if(!rec?.u||!UNI_F_SIDE.some(k=>uniFNeeds(rec,k)))return rec?.u;
 const u=uniFCopy(rec.u),opt=uniFOpt(rec);
 for(const k of UNI_F_SIDE){
  if(!uniFNeeds(rec,k))continue;
  const c=u[k],theta=uniFTheta(u,k),raw=u.feet[k];
  const art=uniFeetFoot(rec.actor,rec.view,k,raw,opt,theta,c.pin?c.anchor:0);
  u.feet[k]={...art.q,key:art.code,pts:art.pts};
  if(c.pin&&c.foFollow)c.foBase=uniFBase(rec,k,art.q,theta)
 }
 uniFSettle(meta,u);
 return u
}
function uniFStroke(name,d,stroke,w){return {name,d,fill:'',stroke,w}}
function uniFWires(k,b,contacts,anchor){
 const heel=mix2(b.A,b.H,.74),fore=mix2(b.D,b.E,.85);
 const ink='#122238',line='#3FF4D4',amber='#FFB143';
 const trace=pts=>'M '+pts.map(p=>round2(p).join(' ')).join(' L ');
 const chain=trace([heel,b.A,b.B,b.D,fore]),tie=trace([heel,b.B])+' '+trace([heel,contacts[2]])+' '+trace([fore,contacts[3]]);
 const dot=(name,pts,fill,radius)=>({name,d:cData(pts.flatMap(p=>hdDotV(p[0],p[1],radius))),fill,stroke:ink,w:1.55});
 const paths=[uniFStroke('Связь с подошвой',tie,ink,3.8),uniFStroke('Свод и контакты',tie,'#FFFFFF',1.55),
  uniFStroke('Кости стопы',chain,ink,6.1),uniFStroke('Голеностоп и плюсна',chain,line,2.9),
  dot('Суставы',[heel,b.D,fore],line,3.9),dot('Основание пальцев',[b.B],amber,4.6),
  dot('Голеностоп',[b.A],'#FFFFFF',5),dot('Ось вращения',[b.A],ink,1.3),
  dot('Пятка и носок',[contacts[2],contacts[3]],amber,3)];
 if(anchor){
  const p=contacts[anchor];
  paths.push(uniFStroke('Фиксатор',trace([add2(p,[-6,1.7]),add2(p,[6,1.7])]),'#D45917',2.4))
 }
 return {key:k+'FootRig',name:(k==='ll'?'Левая':'Правая')+' стопа · оси и опоры',paths}
}
function uniFPart(layer){
 if(UNI_F_SIDE.includes(layer.shoePart))return layer.shoePart;
 const m=String(layer.key||'').toLowerCase().match(/^(?:(ll|rl)[-_]?(?:shoe|boot)|(?:shoe|boot)[-_]?(ll|rl))$/);
 return m?m[1]||m[2]:null
}
function uniFMoved(layer,m){
 return {...layer,paths:layer.paths.map(p=>({...p,d:cData(cPath(p.d,m))}))}
}
function uniFSock(leg,style,actor,outfit){
 const w=actor==='iv'?23:actor==='tm'||actor==='ak'?21:18;
 const angle=ang(sub2(leg.w,leg.e))-90,m=spinM([0,0],angle,leg.w);
 const ink=actor==='iv'?'#181418':'#292328';
 const top=actor==='tm'&&outfit==='resort'?-15:-31;
 const d='M '+(-w)+' '+top+' L '+(-w)+' 6 Q 0 17 '+w+' 6 L '+w+' '+top+' Z';
 return {name:'Носок под краем брюк',fill:style==='il'?'#514B47':'#DFDEDF',stroke:ink,w:2.1,d:cData(cPath(d,m))}
}
function uniFeetDress(rec,dressed){
 if(!rec?.u||!dressed?.sol||!dressed?.parts)return dressed;
 const {sol}=dressed,u=dressed.u||rec.u,opt=uniFOpt(rec),parts=[],pins={...dressed.pins},feet={},guides=[];
 const made={};
 for(const layer of dressed.parts){
  const k=uniFPart(layer);
  if(!k){parts.push(layer);continue}
  if(made[k])continue;
  const leg=sol.limbs[k],c=u[k],raw=u.feet?.[k],angle=leg.thetaEnd,anchor=c.pin?c.anchor:0;
  // Один локальный экранный ракурс уже включает отражение. Повторный минус матрицы компонента не нужен.
  const mat=spinM(FO_A,angle,leg.w),point=p=>proj(mat,p);
  const local=uniFeetFoot(rec.actor,rec.view,k,raw,opt,angle,anchor);
  const active=!!(raw||rec.actor!=='em'||opt.shoes?.[k]);
  const show=!!(raw?.guide||u.markers||u.contacts);
  const bones={};
  for(const key of Object.keys(local.bones))bones[key]=point(local.bones[key]);
  const contacts=local.pts.map(p=>add2(leg.w,rot2(p,angle)));
  feet[k]={model:local.model,key:local.code,contacts,bones,low:leg.w[1]+local.low,edge:leg.w[0]+local.edge,angle,anchor};
  pins[k+'Heel']=contacts[2];pins[k+'Toe']=contacts[3];pins[k+'Ball']=bones.B;
  pins[k+'Toes']=bones.D;pins[k+'Tip']=bones.E;pins[k+'Floor']=contacts[1];
  pins[k+'Ankle']=leg.w;pins['shoe'+k]=leg.w;pins[k+'Shoe']=leg.w;
  if(show&&!guides.some(z=>z.key===k+'FootRig'))guides.push(uniFWires(k,bones,contacts,anchor));
  if(!active){parts.push(layer);continue}
  const turned=uniFMoved(local.layer,mat);
  if(local.model!==rec.actor&&!(rec.actor==='tm'&&local.model==='tm-resort')&&!['run','court'].includes(local.model)&&!opt.folded?.[k]&&rec.actor!=='em'){
   const sockKey=k+'AnkleSock';
   parts.push({key:sockKey,name:'Носок под краем брюк',paths:[uniFSock(leg,local.model,rec.actor,opt.outfit)]});
   pins[sockKey]=leg.w
  }
  turned.key=layer.key||turned.key;turned.shoePart=k;
  pins[turned.key]=leg.w;parts.push(turned);made[k]=true
 }
 parts.push(...guides);
 const first=parts.findIndex(m=>m.headPart);let last=first;
 if(first>=0)while(parts[last+1]?.headPart)last++;
 return {...dressed,parts,pins,first,last,feet}
}
