const models=args.length>0?args:['native'];
let count=0,maxFloor=0,maxDiff=0,maxDrift=0,air=0;
let wrong=0;
for(const id of roles){
 const gait=caRole(id).cycle;
 for(const model of models){
  let misses=0,height=0,drift=0;
  for(const name of ['walk','run'])for(let view=0;view<8;view++){
   const unscaled=gait(name,view).map(w=>ctx.caFrom(id,w));
   if(model!=='native')for(const x of unscaled)x.u.feet={ll:{model},rl:{model}};
   const seq=ctx.caCycleFloor(id,name,view,unscaled);
   const report=[];
   for(const [i,p]of seq.entries()){
    const b=ctx.caDress(p),f=caFloor(b),floor=Math.max(...Object.values(b.feet).map(t=>t.low));
    const err=Math.abs(f-floor);maxDiff=Math.max(maxDiff,err);
    const isAir=name==='run'&&i%4===3;
    if(isAir){if(f>972)wrong++;air++}
    else if(name==='walk'||i%4<2||!['il','tm','kr','ak'].includes(id)){
      const d=Math.abs(990-f);maxFloor=Math.max(maxFloor,d);height=Math.max(height,d);if(d>.3)misses++;
    }
    for(const k of ['ll','rl']){
     const j=b.sol.limbs[k];
     drift=Math.max(drift,j.drift);maxDrift=Math.max(maxDrift,j.drift);
     if(!b.feet[k]||err>.07)throw new Error(JSON.stringify({err,id,view,i,k,f,floor}));
    }
    count++;report.push(f)
   }
  }
  console.log(id,model,'drift',r(drift),'err',r(height),'miss',misses)
 }
}
console.log({count,maxFloor,maxDrift,maxDiff,air,wrong})
assert(maxFloor<=.11);assert(maxDrift<.01);assert.equal(wrong,0);
