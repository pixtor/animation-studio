function caFloor(a){let bottom=-1e4;
 for(const layer of a.parts){
  if(!/shoe|boot|sole|кеды|обувь|кроссов/i.test(layer.key+' '+layer.name))continue;
  for(const p of layer.paths){
   const b=hdBounds(cPath(p.d,offset(0,0))).b+(p.stroke&&p.w?p.w*.5:0);
   bottom=Math.max(bottom,b)
  }
 }
 return Math.round(bottom*10)/10
}
function caFloorPhases(id,mov,v){return caLoop(id,mov,v).map(p=>caFloor(caDress(p)))}
const CA_BASELINE=990;
function caCycleFloor(id,motion,v,marks){
 const levels=marks.map(z=>caFloor(caDress(z)));
 check(levels.every(y=>y>650&&y<1200),'Проверьте высоту подошвы');
 const contact=levels.filter((y,i)=>i%4<2);
 const base=contact.reduce((a,b)=>a+b)/contact.length;
 const lift=(motion==='run')?clamp2(base-(levels[3]+levels[7])*.5,19,75):0;
 for(const [i,t]of marks.entries()){
  let gap=0;
  if(motion==='run'){
   if(i%4===3)gap=lift;
   if(i%4===2&&['il','tm','kr','ak'].includes(id))gap=clamp2(base-levels[i],0,lift*.62)
  }
  const delta=r(CA_BASELINE-gap-levels[i]);
  t.u.dy+=delta;
  for(const k of skLimbs)if(t.u[k].pin&&t.u[k].aim)t.u[k].aim[1]+=delta;
 }
 return marks
}