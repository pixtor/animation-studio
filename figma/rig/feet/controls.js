// Публичные операции возвращают новую запись. Длины костей и исходная поза не правятся.
function uniFSettle(meta,u,limit=28){
 if(!meta||u.pair||u.la?.pin||u.ra?.pin||!UNI_F_SIDE.some(k=>u[k].pin&&u[k].anchor))return;
 const sol=skKinematics(meta,u);
 let rise=0,stop=1e6;
 for(const k of UNI_F_SIDE){
  const c=u[k],s=sol.limbs[k];
  if(!c.pin||!s.aim)continue;
  const [a,b,d]=meta.limbs[k].points;
  const upper=dist2(a,b)*(c.projLock?c.lenA||1:1),lower=dist2(b,d)*(c.projLock?c.lenB||1:1);
  const reach=upper+lower,[dx,dy]=sub2(s.aim,s.s);
  if(dy<=0||Math.abs(dx)>=reach)return;
  const h=Math.sqrt(Math.max(0,reach*reach-dx*dx));
  const inner=Math.sqrt(Math.max(0,upper*upper+lower*lower+2*upper*lower*Math.cos(151*DEG)-dx*dx));
  rise=Math.max(rise,dy-h);stop=Math.min(stop,dy-inner)
 }
 if(rise>.001&&rise<=limit&&rise+.002<stop)u.dy+=rise+.001
}
function uniFeetMeasure(rec,meta=caMeta(rec.actor,rec.view)){
 const u=uniFeetPrepare(rec,meta),sol=skKinematics(meta,u),opt=uniFOpt(rec),feet={};
 let floor=-1e6;
 for(const k of UNI_F_SIDE){
  const z=sol.limbs[k],c=u[k];
  const art=uniFeetFoot(rec.actor,rec.view,k,u.feet?.[k],opt,z.thetaEnd,c.pin?c.anchor:0);
  const low=z.w[1]+art.low,contacts=art.pts.map(p=>add2(z.w,rot2(p,z.thetaEnd)));
  feet[k]={contacts,low,model:art.model,key:art.code,edge:z.w[0]+art.edge};floor=Math.max(floor,low)
 }
 return {floor,feet,sol,u}
}
function uniFRepoint(c,anchor){
 if(!c.foFollow||!c.aim||!c.anchor||!c.foBase||c.anchor===anchor)return;
 const dx=rot2(sub2(c.foBase[anchor],c.foBase[c.anchor]),c.roll)[0];
 c.aim=[c.aim[0]+dx,c.aim[1]];c.anchor=anchor
}
function uniFeetChange(rec,side,patch,meta=caMeta(rec.actor,rec.view)){
 if(!rec?.u||!meta)throw Error('Для стопы нужна фигура со скелетом.');
 const sides=side==='both'?UNI_F_SIDE:Array.isArray(side)?side:[side];
 if(!sides.length||!sides.every(k=>UNI_F_SIDE.includes(k)))throw Error('Нужны rl, ll или both.');
 const edit=typeof patch==='string'?{model:patch}:patch||{};
 if(edit.model!=null&&!UNI_F_STYLES.some(v=>v.id===edit.model&&uniFAvailable(v)))throw Error('Неизвестная модель обуви.');
 const before=uniFeetMeasure(rec,meta),u=uniFCopy(before.u),next={...rec,u};
 const position=edit.plant;
 if(position!=null&&![0,1,2,3].includes(position))throw Error('Точка опоры — число от 0 до 3.');
 for(const k of sides){
  const c=u[k],old=u.feet[k]||{},raw=edit.reset?{}:{...old,...edit};
  if(edit.neutral||position!=null){raw.rock=raw.flex=raw.tip=0;raw.phase=0}
  if(edit.rock!=null){raw.phase=0;if(raw.dir&&!foDriven(foView(raw.dir)))delete raw.dir}
  if(edit.phase!=null&&position==null&&edit.rock==null)raw.rock=0;
  if(edit.follow!=null)c.foFollow=!!edit.follow;
  if(edit.pin===false||edit.release){
   if(c.pin)skUnpin(meta,u,k);
   delete c.foBase;delete c.foFollow
  }
  if(edit.angle!=null){
   const delta=normalizeDeg(uniFNum(edit.angle,-180,180)-uniFTheta(u,k));
   c.roll=normalizeDeg(c.roll+delta)
  }
  if(position!=null){
   const z=before.sol.limbs[k];
   if(position===0){
    skPinTo(meta,u,k,0,z.w.slice());delete c.foBase;delete c.foFollow
   }else{
    const base=uniFBase(rec,k,raw,0);
    const y=Number.isFinite(edit.floor)?edit.floor:c.pin&&c.anchor&&c.aim?c.aim[1]:before.floor;
    const goal=[z.w[0]+base[position][0],y];
    skPinTo(meta,u,k,position,goal);
    c.roll=0;c.foBase=base;c.foFollow=edit.follow!==false;
    raw.rock=edit.rock??(position===2?-74:position===3?82:0)
   }
  }else if(c.pin&&c.anchor&&c.foFollow&&(edit.rock!=null||edit.neutral||edit.reset)){
   uniFRepoint(c,raw.rock>0?3:raw.rock<0?2:1)
  }
  if(edit.reset){
   delete c.foBase;delete c.foFollow;delete u.feet[k]
  }else u.feet[k]=uniFeetConfig(raw)
 }
 if(!u.feet.ll&&!u.feet.rl)delete u.feet;
 next.u=uniFeetPrepare(next,meta);
 if((edit.model!=null||edit.reset)&&position==null&&edit.keepFloor!==false&&!u.pair&&!u.ra?.pin&&!u.la?.pin){
  const after=uniFeetMeasure(next,meta);
  const delta=before.floor-after.floor;
  if(Math.abs(delta)>.001&&!UNI_F_SIDE.some(k=>u[k].pin))next.u={...next.u,dy:next.u.dy+delta};
  else if(Math.abs(delta)>.001&&UNI_F_SIDE.some(k=>u[k].pin&&u[k].anchor)){
   // При смене пары на шаге одна нога уже на полу. Возвращаем свободную
   // щиколотку на её прежнюю высоту через обратную кинематику колена.
   const k=UNI_F_SIDE.find(s=>!u[s].pin);
   if(k){
    const pose=next.u,dy=before.feet[k].low-after.feet[k].low;
    const target=add2(after.sol.limbs[k].w,[0,dy]);
    skPinTo(meta,pose,k,0,target);uniFSettle(meta,pose);skUnpin(meta,pose,k)
   }
  }
 }
 return next
}
function uniFeetBlend(left,right,f){
 if(!left&&!right)return undefined;
 const out={};
 for(const k of UNI_F_SIDE){
  if(!left?.[k]&&!right?.[k])continue;
  const a=uniFeetConfig(left?.[k]),b=uniFeetConfig(right?.[k]);
  const q={...(f<.5?a:b)};
  if((a.phase||0)===(b.phase||0)&&a.dir===b.dir&&a.view===b.view){
   for(const name of ['rock','flex','tip'])q[name]=mix1(a[name],b[name],f)
  }
  out[k]=q
 }
 return out
}
