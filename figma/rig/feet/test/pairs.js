const rows=[];
const models=['run','court',...roles];
for(const m of models){
 for(const view of [0,1,2,3,4,5,6,7]){
  const a=ctx.uniFeetFoot('an',view,'ll',{model:m});
  rows.push({label:m+' '+view,layers:[a.layer],x:-7,y:-65,floor:a.low+55})
 }
}
render(rows,8,{width:208,height:122,scale:.91})
