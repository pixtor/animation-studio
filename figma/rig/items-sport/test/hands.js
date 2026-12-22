const rows=[],codes=(params[0]||'20,21,22,23,28,29').split(',').map(Number),vs=(params[1]||'2').split(',').map(Number);
const ball=codes.every(c=>c>=24&&c<=27);
for(const v of vs)for(const code of codes){
 const z=uniSportItem(code,v),t=ball?hfBasePose(z.gesture,v,'Левая'):hfHeldChoice(1,v,'Левая');
 const pt=hfSocket(t),theta=hfNormal(t),mat=spinM(pt,theta,[0,code===27?24:ball?12:0]),model=uniHandShapes(t);
 const st={k:'la',t,id:'em',size:1,c:uniHandPalette('em',[]),mat,m:mat,model};
 const layers=[];
 let used=false;
 for(const p of model.stack){
  if(p.plate){
   if(!used&&p.plate!=='near'){layers.push({paths:z.back});used=true}
   continue
  }
  const q=uniHandInk(st,p);if(q)layers.push({paths:[q]})
 }
 if(!used)layers.unshift({paths:z.back});
 layers.push({paths:z.front});
 rows.push({label:!ball&&!params[3]?undefined:z.name+' · '+v,layers,x:111,y:ball?188:params[3]?462:138})
}
render(rows,codes.length,{width:224,height:ball?262:params[3]?565:246,scale:+params[2]||1})
