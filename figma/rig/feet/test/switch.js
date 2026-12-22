let count=0,maxFloor=0,maxDrift=0,problems=0,bad=[];
for(const id of roles)for(const motion of ['walk','run'])for(let view=0;view<8;view++){
 const seq=caLoop(id,motion,view);
 for(const [i,p]of seq.entries()){
  const b=ctx.uniFeetMeasure(p);
  for(const model of ['run','court',...roles])for(const side of ['ll','both']){
   const next=ctx.uniFeetChange(p,side,{model}),t=ctx.uniFeetMeasure(next);
   const err=Math.abs(b.floor-t.floor),d=Math.max(t.sol.limbs.ll.drift,t.sol.limbs.rl.drift);
   if(err>.11||d>.06){
    problems++;
    if(err>maxFloor&&bad.length<12)bad.push([id,motion,view,i+1,model,side,r(err),r(d),r(b.floor),r(t.floor),p.u.ll.anchor,p.u.rl.anchor]);
   }
   maxFloor=Math.max(maxFloor,err);maxDrift=Math.max(maxDrift,d);count++
  }
 }
}
console.log({count,maxFloor,maxDrift,problems,bad});assert.equal(problems,0);
