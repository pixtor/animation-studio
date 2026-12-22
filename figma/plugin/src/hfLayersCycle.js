function skActorOrder(g){
 let order=skGetMeta(g.top,'order');if(order)return order;
 order={};
 for(const k of skLimbs){
  const n=g.reg[k+'-support']||g.reg[k],p=n.parent;
  order[k]={host:skId(p),idx:p.children.indexOf(n),before:p.children.slice(p.children.indexOf(n)+1).map(a=>skId(a)).filter(a=>a&&a!=='render')};
 }
 skSetMeta(g.top,'order',order);return order
}
function skMakeFar(g){
 const r=g.reg,body=g.meta.body;
 if(r['far-chest'])return r['far-chest'];
 const a=skJoin(g.top,r.hip,body.waist,'far-waist','Поясница · дальняя сторона',386);
 const b=skJoin(g.top,a,body.chest,'far-chest','Грудь · дальняя сторона',532);
 r.hip.insertChild(0,a);
 skSetMeta(a,'zero',skGetMeta(r.waist,'zero'));skSetMeta(b,'zero',skGetMeta(r.chest,'zero'));
 a.relativeTransform=r.waist.relativeTransform;b.relativeTransform=r.chest.relativeTransform;
 r['far-waist']=a;r['far-chest']=b;return b
}
function skRehome(g,k,mode){
 const r=g.reg,order=skActorOrder(g),n=r[k+'-support']||r[k],home=order[k];check(home,'Нет слоя '+k);
 if(k.endsWith('l')){
   const p=r.hip,s=p.children,a=s.indexOf(r.rl),b=s.indexOf(r.ll);
   const prefer=mode==='auto'?order.rl.idx>order.ll.idx:(k==='rl')===(mode==='near');
   for(const z of skFeet)g.state[z].layer=mode==='auto'?'auto':(z==='rl')===prefer?'near':'far';
   return
 }
 const dst=mode==='auto'?r[home.host]:mode==='far'?skMakeFar(g):r.chest;
 check(dst,'Не найден план '+mode);const m=n.relativeTransform;
 dst.appendChild(n);
 let target;
 if(mode==='auto')target=home.before.map(k=>r[k]).find(x=>x&&x.parent&&x.parent.id===dst.id);
 if(mode==='near')target=r.nod;
 if(target&&target.parent.id===dst.id)dst.insertChild(dst.children.indexOf(target),n);
 n.relativeTransform=m;g.state[k].layer=mode
}
function skActorDepth(g,u){
 for(const k of ['ra','la','rl']){
 const cur=g.state[k].layer||'auto',aim=u[k].layer||'auto';
 const back=k.endsWith('a')&&g.meta.view===4&&g.meta.limbs[k].role['Сгиб']==='Опущена'&&!g.reg[k+'-support']&&!skLightMask(g);
 if(back&&aim==='auto'){
  if(skId(g.reg[k].parent)!=='far-chest'){skRehome(g,k,'far');g.state[k].layer=cur;u[k].layer=aim}
 }else if(aim!==cur)skRehome(g,k,aim)
 }
}
function skCopyData(obj){return JSON.parse(JSON.stringify(obj))}
function skArmValue(cur,k,d,axis=0){const c=cur[k];return c[d]||axis}
function skLightMask(g){
 const h=skGetMeta(g.top,'prop');
 return h&&h.id==='rope'?h:null
}
function skActState(g,sol){
 const pairs={};
 for(const k of skLimbs){const c=g.state[k],q=sol.limbs[k];
  pairs[k]={line:[q.s,q.e,q.w].map(round2),end:round2(c.pin?q.support:q.w),error:r(q.drift),swing:r(q.swing),fold:r(q.fold),roll:r(q.roll),locked:c.pin,flip:!!c.reverse}
 }
 return {id:g.top.id,view:g.meta.view,p:g.state,role:g.meta.poseMatch,name:g.top.name,bones:pairs,body:sol.body,warnings:sol.alerts}
}
function skViewRig(g){
 const sol=skKinematics(g.meta,g.state);
 if(g.reg.pins)g.state.contacts=g.reg.pins.visible;if(g.reg.wires)g.state.markers=g.reg.wires.visible;
 return skActState(g,sol)
}
function skLevels(g,k){
 const part=g.reg[k+'-hand'],q=skGetHand(part),idx=Number(comp(q)['Ракурс'].slice(0,2));
 const data=g.meta.limbs[k];
 const center=skHandleCenter(g,k);
 const M=skKinematics(g.meta,g.state).limbs[k];
 if(comp(q)['Жест']==='Гриф'){data.contacts[2]=round2(rot2(sub2(center,M.w),-M.thetaEnd))}
}
function skRunState(g,u,payload={}){
 const init=g.state,prev=init.feet,feet=foPrep(g,u);
 if(u.foMix){foSettle(g.meta,u,18);delete u.foMix}
 skActorDepth(g,u);
 const sol=skRotateParts(g,u);foAttach(g,u,feet,prev);hdBodyImage(g,u,init.faceRig);
 for(const k of skFeet){skDepthFold(g,k,sol);gtRaised(g,k,sol)}
 const h=skLightMask(g);
 if(h&&payload.rope){
  const angle=u.ropeDeg===undefined?h.turn:u.ropeDeg;
  const ends=skAnchorKnobs(g,payload.rope,angle);skCordRender(g,ends,angle);
  const phase=((Math.round((angle-14)/20)%18)+18)%18;
  if(h.turn!==angle||h.phase!==phase)skSetMeta(g.top,'prop',Object.assign({},h,{phase,turn:angle,initial:h.initial===undefined?h.turn:h.initial}))
 }
 if(u.markers||u.contacts||payload.refit||init.markers||init.contacts||!g.reg.wires)skGuideUpdate(g,sol);
 else if(g.reg.wires){if(g.reg.wires.visible)g.reg.wires.visible=false;if(g.reg.pins.visible)g.reg.pins.visible=false}
 hfSync(g,u);hfDualBind(g,u,sol);hfArmTailor(g,u,sol);return sol
}
function skSetGripTarget(g,u,k,anchor){
 const c=u[k],q=skKinematics(g.meta,u).limbs[k],lm=g.meta.limbs[k];const vec=hfContactVector(lm,u,k,anchor);
 if(c.pin){c.aim=add2(q.w,rot2(vec,c.roll));c.anchor=anchor}
 else skPinTo(g.meta,u,k,anchor);
}
function skEditRig(g,x,payload={}){
 const meta=g.meta,prev=g.state;let u=skCopyData(prev);const k=x.k,c=k&&u[k],key=x.key;
 const num=(v,d=-180,t=180)=>{check(typeof v==='number'&&isFinite(v),'Ожидается число');return clamp2(v,d,t)};
 if(x.type==='reset'){const keep={markers:u.markers,contacts:u.contacts};u=Object.assign(skNeutral(meta.view),keep);if(skLightMask(g)){const prop=skLightMask(g);u.ropeDeg=prop.initial===undefined?prop.turn:prop.initial}}
 else if(x.type==='reset-limb'&&c){
  u[k]=skNeutral(meta.view)[k];if(u.feet&&u.feet[k])delete u.feet[k];if(k.endsWith('l'))for(const t of skFeet)u[t].layer='auto'
 }
 else if(x.type==='axis'){
  if(!k){
   check(['hip','waist','chest','neck','head','dx','dy','ropeDeg'].includes(key),'Нет оси корпуса');
   const lim={waist:39,hip:105,chest:24,neck:23,head:35,dx:460,dy:400,ropeDeg:360}[key];u[key]=num(x.v,-lim,lim)
  }else if(key==='x'||key==='y'){
   if(!c.pin)skPinTo(meta,u,k,0);
   c.aim[key==='x'?0:1]=num(x.v,-850,1900)
  }else if(key==='lenA'||key==='lenB'){
   if(c.pin)skUnpin(meta,u,k);c[key]=num(x.v,key==='lenB'&&k.endsWith('l')&&meta.view===0&&Math.abs(c.fold)>105?.25:.35,1)
  }else{
   check(['swing','fold','roll'].includes(key),'Нет направления сустава');
   if(c.pin&&key!=='roll')skUnpin(meta,u,k);
   const angle=num(x.v);c[key]=key==='fold'?clamp2(angle+meta.limbs[k].turnAngle,-155,155)-meta.limbs[k].turnAngle:angle;
  }
 }else if(x.type==='pin'){
  if(c&&c.foFollow){delete c.foFollow;delete c.foBase}
  const pos=x.a===undefined?0:Math.floor(num(x.a,0,3));
  if(x.on&&skFeet.includes(k)&&!(u.feet&&u.feet[k]))foLegRec(g,k,u,foPair(comp(g.reg[k+"-shoe"])),{});
  if(x.on)skSetGripTarget(g,u,k,pos);else if(c.pin)skUnpin(meta,u,k)
 }else if(x.type==='both'){
  for(const z of skFeet){if(x.on&&!u[z].pin)skSetGripTarget(g,u,z,1);if(!x.on&&u[z].pin)skUnpin(meta,u,z)}
 }else if(x.type==='point'){
  if(!c.pin)skPinTo(meta,u,k,0);c.aim=[num(x.x,-850,1800),num(x.y,-850,1900)];
 }else if(x.type==='pole')c.reverse=!!x.on;
 else if(x.type==='layer'){
  check(['auto','near','far','over'].includes(x.v),'Нет слоя');
  c.layer=x.v;
  if(k.endsWith('l'))u[k==='rl'?'ll':'rl'].layer=x.v==='auto'?'auto':x.v==='far'?'near':'far';
 }else if(x.type==='flag'){
  check(['markers','contacts'].includes(key),'Нет переключателя');u[key]=!!x.on
 }else throw Error('Выберите элемент управления');
 const sol=skRunState(g,u,payload);
 return skActState(g,sol)
}