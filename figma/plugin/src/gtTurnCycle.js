async function gtRotations(before,after){
 const source=skGetMeta(before.top,'clipSource')||skGetMeta(before.top,'loop');if(!source)return null;
 const n=await node(source.set);if(!n||n.type!=='COMPONENT_SET')return null;
 const loop=skGetMeta(before.top,'loop');
 skSetMeta(after.top,'clipSource',source);
 if(loop)skSetMeta(after.top,'loop',loop);
 const memo={};
 function read(view,ix){
  const k=source.rope?'rope-'+view+'-'+ix:'gait-'+source.j+'-'+view+'-'+ix;
  const t=memo[k];if(t)return t;
  const m=skFind(n,k);if(!m)return null;
  const saved=gtCopyTake(m,source);memo[k]=saved;return saved
 }
 return function restore(state,art,basic){
  const ix=state.actionPhase;if(!Number.isInteger(ix)||ix<0||ix>=source.n)return basic;
  const A=read(before.meta.view,ix),B=read(after.meta.view,ix);if(!A||!B)return basic;
  const u=basic.u,details=basic.details;
  for(const key of ['hip','waist','chest','dx','dy','head','neck','ropeDeg'])if(A.u[key]!==undefined&&Math.abs(A.u[key]-state[key])<.0005)u[key]=B.u[key];
  for(const k of skLimbs){
   const old=state[k],start=A.u[k],goal=B.u[k];
   if(!old||!start||!goal)continue;
   if(['swing','fold','roll','lenA','lenB','pin','reverse','anchor','aim','projLock'].every(q=>JSON.stringify(start[q])===JSON.stringify(old[q]))){
    u[k]=skCopyData(goal);if(old.layer!==start.layer)u[k].layer=old.layer
   }
   if(k.endsWith('l')){
    const cur=art.shoes&&art.shoes[k],base=A.details.shoes&&A.details.shoes[k];
    if(cur&&base&&cur['Ракурс']===base['Ракурс']&&cur['Фаза']===base['Фаза'])details.shoes[k]=skCopyData(B.details.shoes[k]);
   }else{
    const cur=art.hands[k],base=A.details.hands[k],next=B.details.hands[k];
    if(cur&&base&&next){
      if(cur['Ракурс']===base['Ракурс'])details.hands[k]=skCopyData(next);
      if(cur['Жест']!==base['Жест'])details.hands[k]['Жест']=cur['Жест']
    }
   }
  }
  if(details.face&&art.face&&A.details.face&&B.details.face){
   for(const k of ['Поворот','Эмоция'])if(art.face[k]===A.details.face[k])details.face[k]=B.details.face[k]
  }
  if(art.watch===A.details.watch&&B.details.watch)details.watch=B.details.watch;
  u.actionPhase=ix;
  return {u,details}
 }
}