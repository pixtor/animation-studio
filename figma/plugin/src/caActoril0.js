// Илья. Геометрия в координатах макета. Векторы содержат абсолютные M L C Z.
const ilColor={
 ink:'#120E0C',line:'#1B110E',skin:'#F2AC8B',skinFar:'#D89879',skinLit:'#F9BB9B',
 skinDim:'#CC7D5B',cheek:'#D88D6A',hair:'#44241A',hairLight:'#663727',hairDim:'#392018',
 brow:'#48271C',beard:'#AA421C',beardDim:'#8E3215',beardLit:'#BC4B1E',
 white:'#FFFEFD',black:'#0C0908',throat:'#351E16',tongue:'#CE6E69',
 cotton:'#292421',collar:'#1D1917',cottonHi:'#3C3530',cottonFar:'#211D1B',
 print:'#F6F4F2',denim:'#AE7C4F',denimHi:'#BE895A',denimDim:'#92623E',denimFar:'#885E3D',
 trouserLine:'#603D28',shoe:'#4C4542',shoeHi:'#665D56',sole:'#D0C2B9',laces:'#8D8480',
 watch:'#262222',watchFace:'#383332'
}
const ilRad=Math.PI/180
function ilNum(n){return Math.round(n*1000)/1000}
function ilClip(n,min=0,max=1){return Math.max(min,Math.min(max,n))}
function ilMix(a,b,t){return a+(b-a)*t}
function ilPerc(x,lo=-1,hi=1){return ilClip(Number.isFinite(x)?x*.01:0,lo,hi)}
function ilSmooth(v,a=0,b=1){const k=ilClip((v-a)/(b-a));return k*k*(3-2*k)}
function ilAdd(a,b){return [a[0]+b[0],a[1]+b[1]]}
function ilSub(a,b){return [a[0]-b[0],a[1]-b[1]]}
function ilScale(a,k){return [a[0]*k,a[1]*k]}
function ilStep(a,b,k){return [a[0]+b[0]*k,a[1]+b[1]*k]}
function ilPoint(a,b,t){return [ilMix(a[0],b[0],t),ilMix(a[1],b[1],t)]}
function ilNorm(a){return Math.hypot(a[0],a[1])}
function ilUnit(a,b){const d=ilSub(b,a),n=ilNorm(d);return n>.00001?ilScale(d,1/n):[0,1]}
function ilNormal(a){return [-a[1],a[0]]}
function ilAngle(a,b){return Math.atan2(b[1]-a[1],b[0]-a[0])/ilRad}
function ilDelta(deg){return (deg%360+540)%360-180}
function ilRot(p,deg){const t=deg*ilRad,c=Math.cos(t),s=Math.sin(t);return [c*p[0]-s*p[1],s*p[0]+c*p[1]]}
function ilM(pivot,angle,origin,sx=1,sy=sx){
 const u=ilRot([sx,0],angle),v=ilRot([0,sy],angle),d=ilStep(ilStep(origin,u,-pivot[0]),v,-pivot[1])
 return [[u[0],v[0],d[0]],[u[1],v[1],d[1]]]
}
function ilProj(m,t){return [m[0][0]*t[0]+m[0][1]*t[1]+m[0][2],m[1][0]*t[0]+m[1][1]*t[1]+m[1][2]]}
function ilAt(t){return ilNum(t[0])+' '+ilNum(t[1])}
function ilD(...args){
 let d=''
 for(const x of args)d+=(d?' ':'')+(Array.isArray(x)?ilAt(x):typeof x==='number'?ilNum(x):x)
 return d
}
function ilOval(x,y,w,h=w){
 const a=w*.552285,b=h*.552285
 return ilD('M',x-w,y,'C',x-w,y-b,x-a,y-h,x,y-h,'C',x+a,y-h,x+w,y-b,x+w,y,'C',x+w,y+b,x+a,y+h,x,y+h,'C',x-a,y+h,x-w,y+b,x-w,y,'Z')
}
function ilWarp(d,fn){
 return d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g,(_,x,y)=>ilAt(fn([+x,+y])))
}
function ilBetween(a,b,k){
 if(k<=0)return a;if(k>=1)return b
 const vals=b.match(/-?\d+(?:\.\d+)?/g);let i=0
 const d=a.replace(/-?\d+(?:\.\d+)?/g,num=>ilNum(ilMix(+num,+vals[i++],k)))
 if(vals.length!==i)throw Error('Илья. Разная топология кривых')
 return d
}
function ilLayer(key,name){return {key,name,paths:[]}}
function ilP(group,name,d,fill='',stroke=ilColor.ink,w=2){
 if(d)group.paths.push({name,d,fill:fill||'',stroke:stroke||'',w:stroke?ilNum(w):0})
 return group
}
function ilSolid(g,name,d,fill){return ilP(g,name,d,fill,'',0)}
function ilLine(g,name,d,w=1.6,s=ilColor.ink){return ilP(g,name,d,'',s,w)}
function ilMapLayer(g,fn,size=1){
 return {key:g.key,name:g.name,paths:g.paths.map(a=>({...a,d:ilWarp(a.d,fn),w:ilNum(a.w*size)}))}
}
function ilOn(layers,fn,size=1){return layers.filter(t=>t&&t.paths&&t.paths.length).map(g=>ilMapLayer(g,fn,size))}
function ilPlane(v){
 const view=((Number.isFinite(v)?v:0)%8+8)%8,dir=view>4?-1:1,depth=Math.min(view,8-view)
 return {view,dir,depth,back:depth>2.49}
}
function ilWorldAxis(a,b,x=1,y=1){const v=ilUnit(a,b),u=[v[1],-v[0]];return p=>ilStep(ilStep(a,u,p[0]*x),v,p[1]*y)}
