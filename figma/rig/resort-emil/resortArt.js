// Повороты тела соответствуют восьми исходным сборкам Эмиля.
// Для каждой детали задаём собственную точку крепления в пространстве рисунка.
const EMR={
 ink:'#150F10',skin:'#A76540',skinShade:'#905336',skinDeep:'#78432E',skinLight:'#B8734D',
 vest:'#F7F9F6',vestShade:'#DEE6E4',vestSeam:'#B6C7C4',logo:'#242426',
 green:'#3B8155',greenFar:'#336D4A',pantsShadow:'#2D6846',pantsDark:'#25583F',
 pantsEdge:'#779D72',fabric:'#F6F1DF',fabricShadow:'#D8CDB4',fabricLine:'#806F56'
};
function emrPath(name,d,fill='none',stroke=EMR.ink,w=2.35){
 return {name,d,fill,stroke,w,rule:'NONZERO',cap:'ROUND',join:'ROUND',opacity:1}
}
function emrFill(name,d,fill){return emrPath(name,d,fill,'none',0)}
function emrLine(name,d,stroke=EMR.ink,w=1.65){return emrPath(name,d,'none',stroke,w)}
function emrXY(p){return r(p[0])+' '+r(p[1])}
function emrLayer(key,name,paths,pin){
 return {key,name,paths,resortPart:true,origin:pin}
}
function emrMap(paths,m){
 return paths.map(p=>({...p,d:cData(cPath(p.d,m))}))
}
function emrCurve(paths,fn){
 return paths.map(p=>{
  const v=cPath(p.d,offset(0,0));
  return {...p,d:cData(foWarpCurve(v,fn))}
 })
}
function emrBasis(origin,x,y){
 return [[x[0],y[0],origin[0]],[x[1],y[1],origin[1]]]
}
function emrAxes(s,e,side=1){
 const v=toUnit(s,e),n=[v[1]*side,-v[0]*side];
 return {v,n,angle:ang(v)-90,frame:emrBasis(s,n,v)}
}
function emrPoint(d,i,x,y){
 const v=d.v??d.u.view;
 return proj(d.sol.m[i],[v>4?854-x:x,y])
}
function emrProfile(d){
 const v=d.v??d.u.view;
 return {v,t:v>4?8-v:v,sign:v>4?-1:1,back:v>=3&&v<=5}
}
function emrFar(d,k){
 const v=d.v??d.u.view;
 return v>0&&v<4?k[0]==='r':v>4?k[0]==='l':false
}
// Границу между рукой и открытой частью того же плеча оставляем без шва.
// Внешняя дуга и место перекрытия ткани сохраняют исходную кривую Безье.
function emrShoulderMask(chest,vest){
 const border=layer=>hdPoints(cPath(layer.paths[0].d,offset(0,0))[0],9);
 const a=border(chest),b=border(vest);
 function contains(outline,p){
  const [x,y]=p;
  let prev=outline[outline.length-1],hit=false;
  for(const z of outline){
   if((z[1]>y)!==(prev[1]>y)&&x<(prev[0]-z[0])*(y-z[1])/(prev[1]-z[1])+z[0])hit=!hit;
   prev=z
  }
  return hit
 }
 return p=>!contains(a,p)||contains(b,p)
}
function emrSliceCubic(c,lo,hi){
 if(lo===0&&hi===1)return c;
 const p=cvEval(c,lo),q=cvEval(c,hi);
 if(c.length<4)return [p,q];
 function step(t){
  const a=mix2(c[0],c[1],t),b=mix2(c[1],c[2],t),e=mix2(c[2],c[3],t);
  return mul2(sub2(mix2(b,e,t),mix2(a,b,t)),hi-lo)
 }
 return [p,add2(p,step(lo)),sub2(q,step(hi)),q]
}
function emrShoulderEdge(data,visible){
 const path=cPath(data,offset(0,0))[0],groups=[];
 let group=null;
 function append(s){
  if(!group){group={a:s[0],s:[],z:false};groups.push(group)}
  group.s.push(s)
 }
 for(const c of path.s){
  let state=visible(c[0]),start=0;
  for(let i=1;i<=8;i++){
   const next=visible(cvEval(c,i/8));if(next===state)continue;
   let a=(i-1)/8,b=i/8;
   for(let j=0;j<9;j++){
    const m=(a+b)*.5;
    if(visible(cvEval(c,m))===state)a=m;else b=m
   }
   const edge=(a+b)*.5;
   if(state){append(emrSliceCubic(c,start,edge));group=null}
   start=edge;state=next
  }
  if(state)append(emrSliceCubic(c,start,1));else group=null
 }
 return cData(groups)
}
