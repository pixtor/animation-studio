function gtRaised(g,k,sol){
 const root=g.reg[k],q=sol.limbs[k],limb=g.meta.limbs[k];
 if(limb.role['Ракурс']!=='Анфас'||limb.role['Сгиб']!=='Прямая'||limb.split)return;
 const m=k+'-',reg=g.reg,lower=reg[m+'bend'];
 let layer=skOn(root,'raised-'+k);
 const active=Math.abs(q.fold)>105&&q.deltaB< -90;
 if(!active&&!layer)return;
 const mount=(t,vis)=>{
   if(!t)return;
   const overlay=t.parent.children.find(a=>skId(a)==='render'&&a.name===t.name+' · посадка');
   if(t.visible!==(vis&&!overlay))t.visible=vis&&!overlay;
   if(overlay&&overlay.visible!==vis)overlay.visible=vis
 };
 for(const name of ['cap','upper','seam','lower','band','sock'])mount(reg[m+name],!active);
 const mark=skOn(root,'relief-'+k);if(mark&&mark.visible===active)mark.visible=!active;
 if(!active){layer.remove();return}
 if(!layer){
  layer=skMark(skRect(root,'Сгиб в глубину · колено перед стопой',0,0,root.width,root.height),'raised-'+k);
  for(const name of ['cap','upper','seam']){
   const n=skClone(layer,reg[m+name]);n.setProperties({'Сгиб':'Сгиб 90°'});n.visible=true;
   skMark(n,'raised-'+name);n.name=reg[m+name].name
  }
 }
 const dir=limb.reflection;
 const start=[root.width/2,root.height/2],end=inLocal(g.top,root,q.e);
 const length=dist2(start,end),factor=length/Math.hypot(7,166);
 const turn=ang(sub2(end,start))-ang([dir*7,166]);
 for(const t of layer.children){
   const dest=skId(t)==='raised-seam'?end:start;
   const a=turn*DEG,C=Math.cos(a),S=Math.sin(a),w=t.width*.5,h=t.height*.5;
   t.relativeTransform=[[dir*C,-S,dest[0]-dir*C*w+S*h],[dir*S,C,dest[1]-dir*S*w-C*h]];
 }
 {
    const was=skOn(layer,'raised-upper'),mx=dir*7,my=166,axis=unit([7,166]),o=[was.width*.5,was.height*.5];
    const cf={reg:{alt:was}};skShapeFollow(cf,'alt','length/'+r(length),Math.abs(factor-1)<.0005?null:p=>skStretchMap(p,axis,o,length-Math.hypot(7,166),43,126));
 }
}