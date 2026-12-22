const rows=[],view=+args[0]||0,model=args[1]||'run',motion=args[2]||'run';
for(const id of roles){
 const poses=caLoop(id,motion,view);
 for(const [i,p]of poses.entries()){
  const t=ctx.uniFeetChange(p,'both',{model,guide:!!args[3]});
  const b=ctx.caDress(t);
  rows.push({label:id+' '+(i+1),layers:b.parts,x:266-427,y:340-990,floor:340})
 }
}
render(rows,8,{width:532,height:365,scale:.34})
