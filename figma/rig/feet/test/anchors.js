let frames=0,worst=0,floorDiff=0,maxDrift=0,problems=0,bad=[];
function note(id,model,v,k,type,b,extra){
 const f=b.feet[k],z=b.sol.limbs[k];
 const expected=b.u[k].aim,actual=f.contacts[b.u[k].anchor];
 const err=dist2(expected,actual),delta=Math.abs(expected[1]-f.low);
 let fail=false;
 if(err>.11||delta>.11||z.drift>.11){problems++;fail=true}
 if(fail&&bad.length<7)bad.push([id,model,v,k,type,r(err),r(delta),r(z.drift),extra,b.u[k].anchor]);
 maxDrift=Math.max(maxDrift,z.drift);worst=Math.max(worst,err);floorDiff=Math.max(floorDiff,delta);frames++
}
for(const id of roles)for(const model of ['run','court',...roles])for(const v of [0,1,2,3,4,5,6,7])for(const k of ['ll','rl']){
 const raw=caBlank(id,v),start=JSON.stringify(raw);
 const p=ctx.uniFeetChange(raw,'both',{model});
 assert.equal(start,JSON.stringify(raw));
 const floor=ctx.uniFeetMeasure(raw).floor;
 assert(Math.abs(floor-ctx.uniFeetMeasure(p).floor)<.05,id+model+v);
 const pinned=ctx.uniFeetChange(p,k,{plant:1});
 let q=pinned;
 for(const rock of [-100,-73,0,45,82,100,0]){
  const t=ctx.uniFeetChange(q,k,{rock});
  assert.equal(q.u.feet[k==='ll'?'rl':'ll'].rock,0);
  assert.equal(t.u[k].anchor,rock<0?2:rock>0?3:1);
  const a=ctx.uniFeetMeasure(t);
  note(id,model,v,k,'rock',a,rock);
  q=t
 }
 for(const i of [1,2,3]){
  const t=ctx.uniFeetChange(p,k,{plant:i,guide:true}),m=ctx.uniFeetMeasure(t);
  note(id,model,v,k,'plant',m,i);
  if(i===2){
   const b=ctx.uniFeetChange(t,k,{release:true});assert(!b.u[k].pin);
   assert(dist2(ctx.uniFeetMeasure(b).sol.limbs[k].w,m.sol.limbs[k].w)<.001)
  }
 }
}
console.log({frames,worst,floorDiff,maxDrift,problems,bad});assert.equal(problems,0);
