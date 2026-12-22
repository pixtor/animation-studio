function hdMap(segments,fn){
 return segments.map(a=>({a:fn(a.a),s:a.s.map(c=>c.map(pt=>fn(pt))),z:a.z}))
}
function hdPoints(v,sub=12){
 const pts=[];for(const c of v.s){
  if(c.length===2)pts.push(c[0]);
  else for(let j=0;j<sub;j++)pts.push(cvEval(c,j/sub))
 }return pts
}
function hdBounds(v){
 let l=1e5,t=1e5,r=-1e5,b=-1e5;
 for(const path of v)for(const p of hdPoints(path,10)){l=Math.min(p[0],l);r=Math.max(p[0],r);t=Math.min(p[1],t);b=Math.max(p[1],b)}
 return {l,r,t,b,x:(l+r)*.5,y:(t+b)*.5,w:r-l,h:b-t}
}
function hdDotV(x,y,r,ry=r){
 const a=[x+r,y],b=[x,y+ry],c=[x-r,y],d=[x,y-ry],k=r*.55228474983,g=ry*.55228474983;
 return [{a,z:true,s:[[a,[x+r,y+g],[x+k,y+ry],b],[b,[x-k,y+ry],[x-r,y+g],c],[c,[x-r,y-g],[x-k,y-ry],d],[d,[x+k,y-ry],[x+r,y-g],a]]}]
}
function hdPack(){
 const layers=[],points={};let last=null;
 function push(key,title,path){
   if(!path.d||path.opacity===0)return;
   if(!last||last.key!==key){last={key,name:title,paths:[]};layers.push(last)}
   last.paths.push(path)
 }
 function add(key,title,it,v=it.v,scale=1){
   if(!v||!v.length||scale<.008)return;
   push(key,title,{name:it.name,d:cData(v),fill:it.fill,stroke:it.stroke,w:it.w,cap:it.cap,join:it.join,opacity:r(it.opacity*scale),mask:it.name==='Контур на шее',rule:it.rule})
 }
 return {layers,points,push,add}
}
function hdMaskDots(dot,white,edge=.58){
 const outline=hdPoints(white[0],16);if(outline.length<3)return [];
 const center=outline.reduce((v,p)=>add2(v,mul2(p,1/outline.length)),[0,0]),planes=[];
 for(let i=0;i<outline.length;i++){
  const p=outline[i],next=outline[(i+1)%outline.length];
  if(near2(p,next,.01))continue;
  const u=left2(toUnit(p,next)),normal=dp(sub2(center,p),u)<0?u:mul2(u,-1);
  planes.push({u:normal,k:dp(p,normal)-edge})
 }
 return cClip(dot,planes,true)
}
function hdReflectPoint(z,flip){return flip?[220-z[0],z[1]]:z}
function hdPlane(q,j,flip){
 const pitch=q.pitch*.01,jaw=q.jaw*.01,cheek=q.cheeks*.01;
 const cen=[[110,168],[90,168],[71,168],[48,167],[29,168],[36,172],[110,174]][j];
 const width=[72,74,79,91,94,44,68][j],deep=j<5;
 function shape(v,part=''){
   const [x,y]=v;
   if(!deep){
     const cm=(j===5?hdStep(92-x,0,45):0)*hdStep(y,152,196);
     return hdReflectPoint([x+pitch*cm*3,y+pitch*4*hdStep(200-y,0,183)+jaw*cm*4],flip)
   }
   const w=clamp2(1-Math.pow(Math.abs(x-cen[0])/width,2)*.98);
   const frontal=hdStep(y,9,83)*(1-hdStep(y,174,230)*.8)*w;
   const nearNeck=hdStep(y,141,203)*w;
   const amt=hdStep(y,150,197)*clamp2((j===0?1:j===1?.93:1)-(1-w)*.72);
   const ear=['Ухо','Ближнее ухо','Край уха'].includes(part);
   const lift=cheek*hdStep(y,101,132)*(1-hdStep(y,145,182))*w;
   const dx=ear?0:(j===0?(x-110)*-.015*nearNeck*pitch:(.4+j*.56)*frontal*pitch+(j*.94)*jaw*amt+Math.max(0,j-1)*nearNeck*pitch);
   const dy=ear?0:((pitch>0?12:14)*pitch*frontal-3.4*Math.abs(pitch)*nearNeck+13.8*jaw*amt-3.3*lift);
   return hdReflectPoint([x+dx,y+dy],flip)
 }
 return {fn:shape,j,q,flip,cen}
}
function hdFoundation(pack,space){
 const {j,fn}=space;
 for(const v of hdGet(j,0)){
   const n=v.name;let key='shell',name='Череп и уши';
   if(/Шея и скула|Затылок/.test(n)){name='Затылок и шея';key='nape'}
   if(/стрижка/.test(n)){name='Волосы';key='hair'}
   if(/Щетина|Подбородок/.test(n)){name='Челюсть и подбородок';key='jaw'}
   if(/Силуэт|Скулы|скулы|уха|Ухо|ухо$/.test(n)&&!n.startsWith('Лицо')){name='Контур и скулы';key='contour'}
   if(/Нос|нос|Ноздря/.test(n)){name='Нос и переносица';key='nose'}
   if(n==='Контур на шее'){name='Маска затылка';key='mask'}
   const pose=p=>fn(p,n);pack.add(key,name,v,space.q.pitch||space.q.jaw||space.q.cheeks?foWarpCurve(v.v,pose):hdMap(v.v,pose))
 }
}
