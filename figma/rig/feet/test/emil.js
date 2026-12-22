const body=JSON.parse(read(path.join(root,'..','data','emil.json'))).body;
let cases=0,maxFloor=0,maxMatch=0,maxContact=0;
for(const model of roles){
 const dirs=Object.keys(skin).filter(k=>k.startsWith('run/')).map(k=>k.slice(4));
 for(const key of dirs){
  const [dir,phase]=key.split('|');
  const q=ctx.foConfig({model,rock:0,tip:5,flex:17});
  assert.equal(q.model,model);
  const a=ctx.foEntry(q,key),cloud=ctx.foCloud(model,a.plan.source),vs=ctx.foSkin(model,a.plan.source);
  assert(vs.length>1&&cloud.length>0&&a.z.c.every(Number.isFinite));
  assert(vs.every(v=>v.paths.length&&v.visible&&v.paths.every(p=>p.s.every(a=>a.s.every(c=>c.flat().every(Number.isFinite))))));
  const b=ctx.foStageMatrix({...q,dir,phase,side:'ll',view:2,floor:true,anchor:1,angle:14,follow:true});
  assert(Math.abs(b.gap)<.01,model+key+' '+b.gap);cases++
 }
 for(let view=0;view<8;view++)for(const side of ['ll','rl'])for(const rock of [-100,-20,0,65,100]){
  const dir=ctx.foViewFor(view,side),phase='Опора';
  const q={view,side,dir,phase,rock,model,tip:3,flex:7,angle:-11,anchor:rock<0?2:rock>0?3:1,follow:true,floor:true};
  const b=ctx.foIcon(q),a=ctx.uniFeetFoot('em',view,side,q,{},q.angle,q.anchor);
  const target=b.pins[0][1]+a.low;
  const delta=Math.abs(target-245);
  if(delta>.0015&&maxFloor<=.0015)console.log('Error',model,view,side,rock,target,b.gap);
  maxFloor=Math.max(maxFloor,delta);
  assert.equal(b.q.model,model);assert(b.shapes.length>1&&b.gap===0);
  const pos=b.pins[2],pt=add2(b.pins[0],rot2(sub2(a.bones.B,[120,120]),q.angle));
  maxMatch=Math.max(maxMatch,dist2(pos,pt));cases++;
  const u=structuredClone(body[view].base.u),part=body[view].pieces.find(x=>x.k===side+'-shoe');
  Object.assign(u[side],{pin:true,anchor:q.anchor,roll:q.angle,foFollow:true});
  const g={reg:{[side+'-shoe']:{relativeTransform:part.mat}},meta:body[view].meta};
  ctx.foLegRec(g,side,u,dir+'|'+phase,q);
  for(let j=0;j<a.pts.length;j++)maxContact=Math.max(maxContact,dist2(a.pts[j],u.feet[side].pts[j]));
 }
}
console.log({cases,maxFloor,maxMatch,maxContact});
assert(maxFloor<.01);assert(maxMatch<.01);assert(maxContact<.01);
