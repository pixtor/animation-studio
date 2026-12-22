const rows=[],mode=params[0]||'base',idx=+params[1]||0,anchor=params[3]||'chest',scale=+params[4]||1;
for(const v of (params[2]||'0,1,2').split(',').map(Number)){
 const p=select(v,mode,idx),{layers,d}=sample(p);
 const [x,y]=d.pins[anchor]||d.sol.body.chest;
 rows.push({label:String(v),layers,x:201-x,y:244-y})
}
render(rows,Math.min(rows.length,4),{width:402,height:402,scale})
