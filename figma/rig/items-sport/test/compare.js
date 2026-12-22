const rows=[],mode=params[0],actors=(params[1]||'em-r').split(','),codes=(params[2]||'20,21,22,23,28,29').split(',').map(Number);
const views=(params[3]||'0').split(',').map(Number);
const sides=(params[4]||'la,ra').split(','),offsetV=0;
let worst=0,under=0,over=0,count=0,details=[];
for(const actor of actors)for(const view of views)for(const k of sides)for(const code of codes){
 const z=sportCheck(actor,k,code,view);count++;
 worst=Math.max(worst,z.err);
 const [l,t,r1,b]=z.rect;
 if(l<0||t<0||r1>854||b>1012){over++;if(details.length<8)details.push(z.code+' outside '+z.rect.map(r))}
 if(z.err>.05){under++;if(details.length<8)details.push(z.code+' grip '+r(z.err))}
 if(mode==='hands'){
  const yy=z.ball?203:135;
  rows.push({label:z.ball?z.code:'',layers:z.layers,x:123-z.x,y:yy-z.y+offsetV})
 }
 if(mode==='views')rows.push({label:z.code,layers:z.layers,x:0,y:0});
}
console.log(JSON.stringify({worst,under,over,count,details}));
if(mode==='hands')render(rows,codes.length,{width:246,height:286,scale:.91});
if(mode==='views')render(rows,codes.length,{width:854,height:1012,scale:.281});
if(mode==='test')assert(worst<.06,JSON.stringify(details));
