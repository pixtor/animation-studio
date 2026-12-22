const models=['native','run','court',...roles];
const rows=[],view=+args[0]||0;
for(const actor of roles)for(const model of models){
 const p=caBlank(actor,view);p.u.feet={ll:{model},rl:{model}};
 const b=ctx.caDress(p),floor=Math.max(...Object.values(b.feet).map(t=>t.low));
 rows.push({label:actor+' '+model,layers:b.parts,x:123-427,y:151-floor,floor:151})
}
render(rows,9,{width:246,height:157,scale:.78})
