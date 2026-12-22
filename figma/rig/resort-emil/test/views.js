const rows=[],mode=params[0]||'base',idx=+params[1]||0;
for(const v of params[2]?params[2].split(',').map(Number):[0,1,2,3,4,5,6,7]){
 const p=select(v,mode,idx),{layers}=sample(p,mode==='original');
 rows.push({label:String(v),layers,x:218-427,y:0})
}
render(rows,Math.min(rows.length,4),{width:436,height:1012,scale:+params[3]||.55})
