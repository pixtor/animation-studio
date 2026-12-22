// Андрей. Контуры и заливки в координатах рисунка, на выходе — абсолютные пути Figma.
const anColor={
 ink:'#120E10',skin:'#FAC29F',warm:'#E99F77',darkSkin:'#DFA785',cheek:'#F2AC82',
 hair:'#786C68',ash:'#ACA19D',silver:'#BDB2AD',occiput:'#837873',
 white:'#FFFDFE',teeth:'#FFFEFE',mouth:'#672624',tongue:'#D56D71',
 cotton:'#556E89',shade:'#475E76',deep:'#3B5169',cuff:'#516A85',denim:'#253552',
 fold:'#1F2D47',darkPants:'#1E2940',sole:'#FCFCFA',shoe:'#F6F5F7',lace:'#DAD9DF',
 belt:'#412D23',chrome:'#ABA5A1',dial:'#DDD9D6'
};
const anHeadScale=.68;
function anRound(n){return Math.round(n*100)/100}
function anLimit(x,a,b){return Math.max(a,Math.min(x,b))}
function anPercent(q,k){return anLimit(+q[k]||0,-100,100)/100}
function anSelect(v){v=((+v||0)%8+8)%8;return {mirror:v>4?-1:1,view:v,mode:v>4?8-v:v}}
function anCoord(p){return anRound(p[0])+' '+anRound(p[1])}
function anPath(d,f='',s='',w=0,name='Рисунок'){
 return {name,d,fill:f,stroke:s,w}
}
function anLine(d,w=2,name='Контур',s=anColor.ink){return anPath(d,'',s,w,name)}
function anPaint(d,f,name='Заливка'){return anPath(d,f,'',0,name)}
function anFill(d,f,w=3,name='Силуэт',s=anColor.ink){return anPath(d,f,s,w,name)}
function anLayer(key,name,...paths){return {key,name,paths:paths.filter(Boolean)}}
function anOval(x,y,w,h=w){
 const a=w*.552285,b=h*.552285;
 return 'M '+(x-w)+' '+y+' C '+[x-w,y-b,x-a,y-h,x,y-h].join(' ')+' C '+[x+a,y-h,x+w,y-b,x+w,y].join(' ')+' C '+[x+w,y+b,x+a,y+h,x,y+h].join(' ')+' C '+[x-a,y+h,x-w,y+b,x-w,y].join(' ')+' Z'
}
function anMapPath(d,fn){
 const t=d.trim().split(/\s+/);
 for(let i=0;i<t.length;){
  if(/^[MLCQZ]$/.test(t[i])){i++;continue}
  const p=fn(+t[i],+t[i+1]);t[i]=anRound(p[0]);t[i+1]=anRound(p[1]);i+=2;
 }
 return t.join(' ')
}
function anMapLayers(layers,fn,scale=1){
 return layers.map(g=>({key:g.key,name:g.name,paths:g.paths.map(p=>anPath(anMapPath(p.d,fn),p.fill,p.stroke,anRound(p.w*scale),p.name))}))
}
function anPlace(layers,m){
 const scale=Math.hypot(m[0][0],m[1][0]);
 return anMapLayers(layers,(x,y)=>[m[0][0]*x+m[0][1]*y+m[0][2],m[1][0]*x+m[1][1]*y+m[1][2]],scale)
}
function anAt(position,angle,pivot,scale=1,sx=1){
 const a=angle*Math.PI/180,c=Math.cos(a)*scale,s=Math.sin(a)*scale;
 return [[sx*c,-s,position[0]-sx*c*pivot[0]+s*pivot[1]],[sx*s,c,position[1]-sx*s*pivot[0]-c*pivot[1]]]
}
function anTranslatePath(d,x,y,sx=1,sy=1){return anMapPath(d,(u,v)=>[x+sx*u,y+sy*v])}
