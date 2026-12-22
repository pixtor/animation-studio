const bank=JSON.parse(read(path.join(root,'..','data','emil.json')));
if(!ctx.uniEmLoad){
 Object.assign(ctx,{UNI_EM:bank,UNI_FOOT_SKINS:skin});
 vm.runInContext(read(path.join(root,'..','emil.js')),ctx,{filename:'emil.js'});
}
ctx.uniEmLoad();ctx.uniFeetLoad(skin);
ctx.caRole=id=>id==='em'?{id:'em'}:caRole(id);
ctx.caMeta=(id,view)=>id==='em'?ctx.uniEmMeta(view):caMeta(id,view);
const stats={},rows=[];
let phases=0,maxDrift=0,steps=0,maxErr=0,maxShift=0;
function dress(p){
 const meta=ctx.uniEmMeta(p.view),u=ctx.uniFeetPrepare(p,meta),sol=skKinematics(meta,u);
 const raw=ctx.uniEmDraw(p,meta,u,sol);
 return [ctx.uniFeetDress(p,raw),raw]
}
for(const motion of ['run','walk'])for(let view=0;view<8;view++){
 const seq=ctx.uniEmLoop(motion,view);assert.equal(seq.length,8);
 const list=[];
 for(const [i,p]of seq.entries()){
  if(i%2===0)delete p.opt.shoes;
  const [dress0,base]=dress(p),ms=ctx.uniFeetMeasure(p);
  list.push(r(ms.floor));
  for(const k of ['ll','rl']){
   const {feet,parts,pins,sol}=dress0;
   assert.equal(ctx.foPair(p.details.shoes[k]),feet[k].key);
   assert.equal(feet[k].model,'run');
   assert.equal(parts.filter(x=>x.shoePart===k).length,1);
   const item=parts.find(x=>x.shoePart===k);
   assert.notEqual(item,base.parts.find(x=>x.shoePart===k));
   assert(item.paths.some(q=>q.fill));
   assert(dist2(pins[k+'Shoe'],sol.limbs[k].w)<.001);
   const dx=Math.abs(ms.feet[k].low-feet[k].low);
   maxErr=Math.max(maxErr,dx);phases++
  }
  for(const model of ['court',...roles]){
   const next=ctx.uniFeetChange(p,'both',{model}),after=ctx.uniFeetMeasure(next);
   maxShift=Math.max(maxShift,Math.abs(ms.floor-after.floor));
   for(const k of ['ll','rl']){
    assert.equal(after.feet[k].key,ms.feet[k].key);assert.equal(after.feet[k].model,model);
    maxDrift=Math.max(maxDrift,after.sol.limbs[k].drift);
   }
   if(args[0]===model&&[+args[1],+args[2]].includes(view)){
    const [draw]=dress(next);rows.push({label:motion+' '+view+' '+(i+1),layers:draw.parts,x:235-427,y:326-990,floor:326})
   }
   steps++
  }
  if(args[0]==='run'&&[+args[1],+args[2]].includes(view))rows.push({label:motion+' '+view+' '+(i+1),layers:dress0.parts,x:235-427,y:326-990,floor:326})
 }
 stats[motion+view]=list.join(', ')
}
console.log({phases,steps,maxShift,maxErr,maxDrift});
assert(maxShift<.005);assert(maxErr<.005);
if(rows.length)render(rows,8,{width:470,height:362,scale:.4});else console.log(stats);
