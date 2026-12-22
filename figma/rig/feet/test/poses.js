const rows=[],model=args[0]||'court';
for(const id of roles){
 const poses=caRole(id).presets();
 for(const [i,w]of poses.entries()){
  const p=ctx.caFrom(id,w),t=ctx.uniFeetChange(p,'both',{model,guide:!!args[1]});
  const b=ctx.caDress(t);
  rows.push({label:id+' '+(i+1),layers:b.parts,x:242-427,y:300-990,floor:300})
 }
}
render(rows,6,{width:484,height:334,scale:.56})
