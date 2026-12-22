const rows=[],motion=params[0]||'run',views=(params[1]||'1,2').split(',').map(Number),scale=+params[2]||.3;
for(const v of views)for(let i=0;i<8;i++){
 const p=select(v,motion,i),{layers,d}=sample(p);
 const [x,y]=d.sol.body.hip;
 rows.push({label:v+' '+i,layers,x:345-x,y:0})
}
render(rows,params[3]?+params[3]:8,{width:690,height:1012,scale})
