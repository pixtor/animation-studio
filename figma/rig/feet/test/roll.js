const rows=[],models=['run','court',...roles],view=+args[0]||0;
for(const m of models)for(const rock of [-100,-65,0,35,70,100]){
 const a=ctx.uniFeetFoot('an',view,'ll',{model:m,rock});
 const line={key:'wire',paths:Object.values(a.bones).map((p,i)=>({name:'Точка',fill:i===0?'#DC962A':'#15C1A1',stroke:'#272B3D',w:1.5,d:ctx.cData(ctx.hdDotV(p[0],p[1],3.7))}))};
 rows.push({label:m+' '+rock,layers:[a.layer,line],x:-3,y:168-120-a.low,floor:168})
}
render(rows,6,{width:210,height:176,scale:1})
