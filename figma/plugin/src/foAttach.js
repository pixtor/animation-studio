// Модель определяет геометрию, а связанный экземпляр хранит вид и выбранную фазу.
function foBasis(src){
 const t=src.relativeTransform,c=t[0][0],s=t[1][0],a=t[0][1],d=t[1][1];
 return [c,a,s,d].map(r)
}
function foEntry(q,key){
 const plan=foPlan(q,key),z=foLand(plan,foCloud(q.model,plan.source));
 return {plan,z}
}
function foMemo(key,model){
 const tok=model+'/'+key;
 if(foCache.memory[tok])return foCache.memory[tok];
 const q=foConfig({model}),a=foEntry(q,key);
 return foCache.memory[tok]=a.z
}
function foLocalPoints(frame,raw,key,matrix,original){
 const {plan,z}=frame,U=foMemo(key,raw.model),V=foMemo(key,'run'),{pr}=plan;
 const f=pr.turn<0?'h':'t',w=foDeep(pr.v)?.23:1;
 // Непрерывная опора, без смены оси в момент, когда оба конца подошвы касаются пола.
 const change=(z[f][0]-U[f][0])*w;
 const delta=foProject([120+change,120+z.c[1]-V.c[1]],matrix);
 const c=original?add2(original,delta):foProject([V.c[0]+change,z.c[1]],matrix);
 return [[0,0],round2(c),round2(foProject(z.h,matrix)),round2(foProject(z.t,matrix))]
}
function foLegRec(g,k,u,key,raw){
 const q=foConfig(raw),n=g.reg[k+'-shoe'],lm=g.meta.limbs[k];
 const m=foBasis(n),entry=foEntry(q,key);
 const ref=lm.shoeAxis&&foPair(lm.shoeAxis)===key&&lm.contacts?lm.contacts[1]:null;
 q.pts=foLocalPoints(entry,q,key,m,ref);q.key=key;
 const c=u[k];
 if(c.pin&&c.anchor&&(c.foFollow||c.anchor===1&&Math.abs(c.roll)>.001)){
   const a=foClearance(q,entry,m,c.roll),prior=rot2(q.pts[c.anchor],c.roll);
   q.pts[c.anchor]=round2(rot2([prior[0],a.low],-c.roll))
 }
 if(c.foFollow&&c.pin){
   const rest=foConfig({model:q.model});
   c.foBase=foLocalPoints(foEntry(rest,key),rest,key,m,ref)
 }
 if(!u.feet)u.feet={};u.feet[k]=q;return entry
}
function foPrep(g,u){
 const entries={};
 if(!u.feet)return entries;
 for(const k of skFeet)if(u.feet[k]){
  const n=g.reg[k+'-shoe'];if(!n)continue;
  const key=foPair(comp(n));entries[k]=foLegRec(g,k,u,key,u.feet[k])
 }
 return entries
}
function foShoeModel(n){return n.getPluginData('footModel26')||'run'}
function foWear(n,model,key){
 if(foShoeModel(n)===model&&foPair(comp(n))===key)return;
 const shade=foHasShade(n),m=foMaster(model,key),pos=n.relativeTransform,vis=n.visible,name=n.name,w=n.width;
 if(foShoeModel(n)!==model){n.swapComponent(m);n.setPluginData('footModel26',model==='run'?'':model)}
 if(foPair(comp(n))!==key)n.setProperties(foProps(key));
 check(foPair(comp(n))===key,'Проверьте фазу обуви');
 if(Math.abs(w-n.width)>.001)n.rescale(w/n.width);
 n.name=name;n.relativeTransform=pos;n.visible=vis;
 if(shade){n.setPluginData('footShade26','yes');foApplyShade(n,model,key)}
}
function foPatch(n,q,entry,enabled,anchor=0){
 const par=n.parent,tag='footArt26',old=par.children.find(a=>a.getPluginData(tag)==='shoe');
 const key=foPair(comp(n)),token=[key,q.model,r(q.flex),r(q.tip),r(q.rock),q.guide?1:0,anchor].join('/');
 const show=enabled&&(q.flex||q.tip||q.rock),want=show||q.guide;
 foWear(n,q.model,key);
 if(!want){if(old)old.remove();if(!n.visible)n.visible=true;return n}
 if(old&&old.getPluginData('token')===token){
  old.relativeTransform=n.relativeTransform;if(n.visible===!!show)n.visible=!show;
  return old
 }
 const root=skMark(skRect(par,'Стопа · '+(show?'сгиб':'опоры'),0,0,240,240),'render');
 try{
  root.setPluginData(tag,'shoe');root.setPluginData('token',token);
  const a=entry||foEntry(q,key);
  if(show)foRenderVectors(root,q,a.plan,foHasShade(n));
  if(q.guide)foWires(skRect(root,'Оси стопы',0,0,240,240),a.plan,a.z,anchor);
  foBodyTag(root,q,key);
  if(Math.abs(n.width-240)>.01)root.rescale(n.width/240);
  root.relativeTransform=n.relativeTransform;
  par.insertChild(par.children.indexOf(n)+1,root);
  if(old)old.remove();n.visible=!show;
  return root
 }catch(e){if(!root.removed)root.remove();throw e}
}
function foAttach(g,u,entries,previous){
 if(!u.feet&&!previous)return;
 for(const k of skFeet){
  const q=u.feet&&u.feet[k];
  if(q||previous&&previous[k])foPatch(g.reg[k+'-shoe'],q||foConfig(),entries[k],!!q,u[k].pin?u[k].anchor:0)
 }
}
function foAimAt(c,anchor){
 const from=c.foBase[c.anchor],to=c.foBase[anchor];
 return [c.aim[0]+rot2(sub2(to,from),c.roll)[0],c.aim[1]]
}
function foChoosePin(c,value){
 if(!c.pin||!c.foFollow||!c.foBase||!c.anchor)return;
 const anchor=value>0?3:value<0?2:1;
 if(c.anchor!==anchor){c.aim=foAimAt(c,anchor);c.anchor=anchor}
}
function foMixFeet(u,A,B,t){
 const a=A.u.feet||{},b=B.u.feet||{};
 if(!A.u.feet&&!B.u.feet)return;
 const keys={};
 for(const k of skFeet){
  const l=a[k],z=b[k];if(!l&&!z)continue;
  const p=A.details?.shoes?.[k],v=B.details?.shoes?.[k];
  if(p&&v&&foPair(p)!==foPair(v)){
   const current=t<.5?l:z;
   if(current)keys[k]=foConfig(current)
  }else{
    keys[k]=foBlend(l,z,t);
    const a0=A.u[k],b0=B.u[k],c=u[k];
    if(a0.pin&&b0.pin&&a0.anchor&&b0.anchor&&a0.foFollow&&b0.foFollow&&a0.foBase&&b0.foBase&&a0.reverse===b0.reverse){
      const rock=keys[k].rock,anchor=rock>0?3:rock<0?2:1;
      c.pin=true;c.anchor=anchor;c.foFollow=true;c.pole=t<.5?a0.pole:b0.pole;
      c.aim=mix2(foAimAt(a0,anchor),foAimAt(b0,anchor),t);c.roll=keepAngle(a0.roll,b0.roll,t);
      c.projLock=!!(a0.projLock||b0.projLock);
      c.lenA=mix1(a0.lenA||1,b0.lenA||1,t);c.lenB=mix1(a0.lenB||1,b0.lenB||1,t)
    }
  }
 }
 if(keys.ll||keys.rl)u.feet=keys;else delete u.feet
}
function foTransferred(g,converted,state){
 const u=converted.u;
 if(!state.feet)return converted;
 u.feet={};
 for(const k of skFeet){
  const old=state.feet[k];if(!old)continue;
  const val=converted.details.shoes[k];
  if(old.rock&&(!foDriven(foView(val['Ракурс']))||val['Фаза']!=='Опора'))val['Фаза']='Опора';
  foLegRec(g,k,u,foPair(val),old)
 }
 return converted
}
function foResolveKey(g,rec,k){
 const m=g.meta.limbs[k];
 if(!rec.details)rec.details=skPoseDetails(g);
 if(!rec.details.shoes)rec.details.shoes={};
 if(!rec.details.shoes[k])rec.details.shoes[k]=skCopyData(m.resetBoot||m.shoeAxis||comp(g.reg[k+'-shoe']));
 return foPair(rec.details.shoes[k])
}
function foWorldLow(g,rec){
 const u=rec.u;
 if(u.pair||skHands.some(k=>u[k].pin))return null;
 const rope=typeof u.ropeDeg==='number'&&skFeet.every(k=>u[k].pin&&u[k].anchor===0&&u[k].aim);
 if(!rope&&skFeet.some(k=>u[k].pin))return null;
 const pose=skKinematics(g.meta,u);
 const soles=skFeet.map(k=>{
  const key=foResolveKey(g,rec,k),f=pose.limbs[k],m=foBasis(g.reg[k+'-shoe']);
  const q=foConfig(u.feet&&u.feet[k]);
  return f.w[1]+foClearance(q,foEntry(q,key),m,f.thetaEnd).low
 });
 return Math.max(...soles)
}
function foPickModel(g,list,model,both){
 for(const rec of list){
  const before=foWorldLow(g,rec);
  for(const k of both){
   const q=foConfig(rec.u.feet&&rec.u.feet[k]);q.model=model;
   const key=foResolveKey(g,rec,k);
   foLegRec(g,k,rec.u,key,q)
  }
  const floor=Math.min(...skFeet.map(k=>g.meta.limbs[k].points[2][1]+(g.meta.limbs[k].contacts?.[1]?.[1]||44)));
  if(before!==null&&(before>=floor-24||typeof rec.u.ropeDeg==='number'||rec.u.actionPhase!==undefined)){
    const shift=before-foWorldLow(g,rec);
    if(Math.abs(shift)<=7){
      rec.u.dy+=shift;
      for(const k of skFeet)if(rec.u[k].pin&&rec.u[k].aim&&rec.u[k].anchor===0)rec.u[k].aim[1]+=shift
    }
  }
  foSettle(g.meta,rec.u,18)
 }
}
function foSettle(meta,u,limit=8){
 // Если тонкая подошва чуть ниже, чем позволяет выпрямленная нога, опускаем таз в пределах разницы.
 const sol=skKinematics(meta,u);let min=-1e6,max=1e6,wanted=false;
 for(const k of skFeet){
   const c=u[k],s=sol.limbs[k],lm=meta.limbs[k];
   if(!c.pin||!c.aim||!s.aim)continue;
   const [S,E,W]=lm.points,l=dist2(S,E)*(c.projLock?c.lenA||1:1)+dist2(E,W)*(c.projLock?c.lenB||1:1);
   const v=sub2(s.aim,s.s);
   if(Math.abs(v[0])>l||v[1]<=0||s.drift>limit+1)return 0;
   const h=Math.sqrt(Math.max(0,l*l-v[0]*v[0]));min=Math.max(min,v[1]-h);max=Math.min(max,v[1]+h);
   if(s.drift>.02)wanted=true
 }
 if(wanted&&min>0&&min<limit&&min<max&&!u.pair){u.dy+=min+.001;return min}
 return 0
}
function foRebase(g,k,u){
 const q=foConfig(u.feet&&u.feet[k]),c=u[k];
 if(!c.pin||!c.anchor)return;
 const before=skKinematics(g.meta,u).limbs[k],n=g.reg[k+'-shoe'],key=foPair(comp(n));
 foLegRec(g,k,u,key,q);
 c.aim=add2(before.w,rot2(u.feet[k].pts[c.anchor],before.thetaEnd))
}
function foManual(g,k,u){
 if(!u.feet||!u.feet[k])return;
 u.feet[k].rock=0;delete u[k].foFollow;delete u[k].foBase
}
function foChange(g,e,app){
 const k=e.k;check(skFeet.includes(k),'Выберите ногу Эмиля');
 const u=skCopyData(g.state),s=foConfig(u.feet&&u.feet[k]),n=g.reg[k+'-shoe'];
 const type=e.key;const m=FO_SHOES.find(t=>t.id===e.v);
 if(type==='reset'){
  if(u[k].foFollow){foChoosePin(u[k],0);delete u[k].foFollow;delete u[k].foBase}
  if(u.feet){delete u.feet[k];if(!u.feet.ll&&!u.feet.rl)delete u.feet}
  skRunState(g,u,app);return 'Исходная форма обуви восстановлена.'
 }
 if(type==='model'||type==='pairModel'||type==='allModel'){
   check(m&&foCache.sets[m.id],'Эта модель не загружена.');
   const list=type==='allModel'?skKeyStrip(g):[],both=type==='model'?[k]:skFeet;
   foPickModel(g,[{u,details:skPoseDetails(g)},...list],m.id,both);
   skRunState(g,u,app);if(list.length)skFrameSet(g,list);
   return type==='model'?m.name:m.name+' на обеих ногах.'+(list.length?' Ключей обновлено — '+list.length+'.':'')
 }
 if(!(u.feet&&u.feet[k]))foRebase(g,k,u);
 if(type==='guide')s.guide=!!e.v;
 else if(type==='neutral'){s.flex=0;s.rock=0;s.tip=0}
 else if(['rock','flex','tip'].includes(type)){
  check(typeof e.v==='number'&&isFinite(e.v),'Нужен угол или положение переката');s[type]=e.v;
 }else if(type==='plant'){
   check([1,2,3].includes(e.v),'Выберите точку опоры');
   const anchor=e.v;
   const props=comp(n),base=foDriven(foView(props['Ракурс']))&&props['Ракурс']!=='К пятке'?props['Ракурс']:foViewFor(g.meta.view,k);
   const target={'Ракурс':base,'Фаза':'Опора'};
   if(skFitBoot(g,k,target))skSetMeta(g.top,'body',g.meta);
   s.rock=0;s.flex=0;s.tip=0;
   foLegRec(g,k,u,foPair(target),s);
   const kin=skKinematics(g.meta,u).limbs[k],c=u[k];
   const floor=c.pin&&c.anchor?c.aim[1]:add2(kin.w,u.feet[k].pts[1])[1];
   const oldX=kin.w[0];skPinTo(g.meta,u,k,anchor);c.roll=0;
   c.aim=[oldX+u.feet[k].pts[anchor][0],floor];c.foFollow=true;
   s.rock=anchor===1?0:anchor===2?-74:82
 }else throw Error('Нет такой настройки стопы');
 if(type==='rock'){
   const v=comp(n)['Ракурс'];
   const p={'Ракурс':foDriven(foView(v))&&v!=='К пятке'?v:foViewFor(g.meta.view,k),'Фаза':'Опора'};
   if(skFitBoot(g,k,p))skSetMeta(g.top,'body',g.meta)
 }
 if(type==='rock'||type==='neutral')foChoosePin(u[k],s.rock);
 foLegRec(g,k,u,foPair(comp(n)),s);
 const down=foSettle(g.meta,u,18);
 const sol=skRunState(g,u,app);
 return sol.alerts.length?sol.alerts[0]:down>.01?'Для опоры таз опущен на '+r(down)+' px.':''
}

function foClearance(q,entry,m,deg=0){
  const cloud=foCloud(q.model,entry.plan.source);let low=-1e5,high=1e5,x=0;
  for(const [a,tag] of cloud){
   const pt=rot2(foProject(entry.plan.fn(a,tag),m),deg);
   if(pt[1]>low){low=pt[1];x=pt[0]}if(pt[1]<high)high=pt[1]
  }
  return {x,low,high}
}