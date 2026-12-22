function skFrontLeg(v,k){return (v===0||v===4)&&k.endsWith('l')}
function skFrontShape(a){
 const m=Math.abs(a);
 return m<15?'Прямая':m<36?'Полусогнута':m<69?'Сгиб 45°':'Сгиб 90°'
}
function skFrontScale(v,k,depth,a){
 if(skFrontLeg(v,k)){
  if(depth==='root')return skViewFactor(v,k,depth)*a*(a<0 ? .067:.093);
  if(depth==='mid')return 0;
  return skViewFactor(v,k,depth)*a*.31
 }
 return skViewFactor(v,k,depth)*a
}
function skKneeDepth(c,a,v){
 const deep=Math.abs(a),q=deep*DEG*.5;
 let len=0;
 if(deep<15)len=-.5*deep*deep*.011;
 else if(deep<36)len=(v===0?4:14)-.5*deep*deep*.013;
 else if(deep<69)len=(v===0?27:41)-(Math.pow(Math.sin(q),2)*188);
 else len=(v===0?125:118)-(Math.pow(Math.sin(q),2)*(v===0?250:236));
 const ratio=deep<69?390:290;
 if(Math.abs(len)>.25){c.lenA=1+len/ratio;c.lenB=1+len/ratio}
 return c
}
async function skBuildDialRig(p,app,v,d){
 const source=app.z.poses.children[skFacePose[v]];
 const direct=d&&(v===0||v===4)&&skFeet.some(k=>Math.abs(d.limbs[k][1])>=15);
 if(!direct)return await skBuildFree(p,source,app.spine,v);
 const temp=skAt(p,source,'Сгиб · проекция',0,0);
 try{
  for(const k of skFeet){const a=d.limbs[k][1];if(Math.abs(a)>=15){
   const f=child(child(temp,'Брюки'),skWords[k]);f.setProperties({'Сгиб':skFrontShape(a)});
   check(comp(f)['Сгиб']===skFrontShape(a),'Неверный сгиб колена')
  }}
  const g=await skBuildFree(p,temp,app.spine,v);
  g.meta.pose=source.id;g.meta.poseMatch=source.name;skSetMeta(g.top,'body',g.meta);return g
 }finally{temp.remove()}
}
function skProjectAngles(d){
 const v=d.view,u=skNativeToBones(d);
 for(const k of skFeet)if(skFrontLeg(v,k)){
  const angles=d.limbs[k],c=u[k];
  c.swing=skFrontScale(v,k,'root',angles[0]);c.fold=angles[1]>=69?skViewFactor(v,k,'end')*(v?4.7:5.7):0;c.roll=skFrontScale(v,k,'end',angles[2])-c.fold;
  skKneeDepth(c,angles[1],v);
 }
 return u
}