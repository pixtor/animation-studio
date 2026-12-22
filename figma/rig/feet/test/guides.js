const rows=[],view=+args[0]||0,model=args[1]||'native';
for(const actor of roles)for(const rock of [-100,-50,0,45,75,100]){
 let p=caBlank(actor,view),side=view<5?'ll':'rl';
 p=ctx.uniFeetChange(p,side,{plant:1,model,guide:true});
 p=ctx.uniFeetChange(p,side,{rock});
 const b=ctx.caDress(p),a=b.feet[side];
 const layers=b.parts.filter(v=>v.key===side+'FootRig'||v.shoePart===side||v.key.toLowerCase()===side+'anklesock'||v.key.toLowerCase()==='leg'+side||v.key.toLowerCase()===side+'leg'||v.key.toLowerCase()===side+'hem');
 rows.push({label:actor+' '+rock,layers,x:120-a.bones.A[0],y:162-a.low,floor:162})
}
render(rows,6,{width:240,height:176,scale:1})
