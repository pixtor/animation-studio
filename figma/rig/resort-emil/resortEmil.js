// После расчёта позы, до универсальных кистей и стоп. Подмена локальна для
// выбранного образа и сохраняет исходные матрицы жестов, головы и обуви.
function uniEmilResort(rec,d){
 if(rec?.actor!=='em'||rec.outfit!=='resort'||!d?.sol||d.emilResort)return d;
 const parts=[],pins={...d.pins},arms={},wrap={};
 const add=p=>{
  if(!p||!p.paths?.length&&!p.headPart)return;
  if(p.origin)pins[p.key]=p.origin;
  parts.push(p)
 };
 const chest=emrChest(d),shirt=emrJersey(d),exposed=emrShoulderMask(chest,shirt);
 if(d.v===4)add(chest);
 for(const layer of d.parts){
  const k=layer.key,side=k.slice(0,2),component=k.slice(3);
  if(layer.headPart||layer.shoePart||layer.handPart){add(layer);continue}
  if(k==='belt'){add(emrTrouser(layer,d,'belt','belt'));continue}
  if(side==='ll'||side==='rl'){
   add(emrTrouser(layer,d,side,component));
   if(side==='ll'&&component==='seam')wrap[side]=emrBandage(layer,d);
   if(component==='lower')add(wrap[side]);
   continue
  }
  if(side==='ra'||side==='la'){
   if(!arms[side]){
    arms[side]=emrArm(d,side,parts.includes(chest)?exposed:null);arms[side].layers.forEach(add)
   }
   if(component==='cuff')add(arms[side].joining);
   if(component==='watch')add({...layer,key:'laWatch',name:'Часы на левой руке',origin:d.sol.limbs.la.w});
   continue
  }
  if(k==='low'){
   if(d.v!==4)add(chest);
   add(shirt);
   if(d.u.emblem!==false)add(emrPrint(d));
   emrChain(d).forEach(add)
  }
 }
 const first=parts.findIndex(m=>m.headPart);let last=first;
 if(first>=0)while(parts[last+1]?.headPart)last++;
 return {...d,parts,pins,first,last,emilResort:true}
}
