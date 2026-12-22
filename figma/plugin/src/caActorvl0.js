// Влад · общая шкала персонажа и графические примитивы
const vlInk = '#171312', vlSkin = '#FABB98', vlHair = '#857468',
      vlBlue = '#D8E6F0', vlBlack = '#2C3245', vlWhite = '#FAF9F9';
function vlPath(name,d,fill='',stroke=vlInk,w=2.15) {
  return {name,d,fill,stroke,w:stroke?w:0};
}
function vlFill(name,d,fill=vlInk) {return vlPath(name,d,fill,'',0)}
function vlLine(name,d,w=1.85,stroke=vlInk) {return vlPath(name,d,'',stroke,w)}
function vlLayer(key,name,paths) {return {key,name,paths:paths.filter(Boolean)}}
function vlNum(n){return Math.round(n*100)/100}
function vlPt(p){return vlNum(p[0])+' '+vlNum(p[1])}
function vlOval(x,y,rx,ry=rx) {
  const h=rx*.552285,v=ry*.552285;
  return 'M '+(x-rx)+' '+y+
    ' C '+(x-rx)+' '+(y-v)+' '+(x-h)+' '+(y-ry)+' '+x+' '+(y-ry)+
    ' C '+(x+h)+' '+(y-ry)+' '+(x+rx)+' '+(y-v)+' '+(x+rx)+' '+y+
    ' C '+(x+rx)+' '+(y+v)+' '+(x+h)+' '+(y+ry)+' '+x+' '+(y+ry)+
    ' C '+(x-h)+' '+(y+ry)+' '+(x-rx)+' '+(y+v)+' '+(x-rx)+' '+y+' Z';
}
function vlMap(d,fn) {
  return d.replace(/(-?(?:\d*\.)?\d+(?:e[+-]?\d+)?)\s+(-?(?:\d*\.)?\d+(?:e[+-]?\d+)?)/gi,
    (_,x,y)=>vlPt(fn([+x,+y])));
}
function vlTm(p=[0,0],angle=0,sx=1,sy=sx,pivot=[0,0]) {
  const a=rot2([sx,0],angle),b=rot2([0,sy],angle);
  return [[a[0],b[0],p[0]-a[0]*pivot[0]-b[0]*pivot[1]],[a[1],b[1],p[1]-a[1]*pivot[0]-b[1]*pivot[1]]];
}
function vlXf(paths,m,weight=1) {
  return paths.filter(Boolean).map(p=>Object.assign({},p,{d:vlMap(p.d,v=>proj(m,v)),w:vlNum(p.w*weight)}));
}
function vlLayers(layers,m,weight=1) {
  return layers.map(l=>vlLayer(l.key,l.name,vlXf(l.paths,m,weight)));
}
function vlQ(q,key){return clamp2((+q[key]||0)/100,-1,1)}
function vlAxis(view) {
  const v=((view%8)+8)%8;
  return {v,a:v>4?8-v:v,sign:v>4?-1:1,depth:Math.sin(v*Math.PI/4),face:Math.cos(v*Math.PI/4)};
}
function vlBasis(view,k) {
  const {a,sign}=vlAxis(view),right=k[0]==='r',leg=k[1]==='l';
  const near=right===(sign<0),side=near?1:-1,back=a>2;
  const dir=sign*side*(back?-1:1);
  let points;
  if(leg){
    if(a===2)points=[[sign*side*6,566],[sign*(side*3-5),763],[sign*side*4,939]];
    else if(a%2)points=[[dir*47,566],[dir*55-2*sign,766+side*2],[dir*65+2*sign,939+side*4]];
    else points=[[dir*53,566],[dir*59,765],[dir*65,939]];
  }else{
    if(a===2)points=[[sign*side*24,329],[sign*side*17,453],[sign*(side*18-19),583]];
    else if(a%2)points=[[dir*(102+side*7),334],[dir*121+3*sign,454+side*3],[dir*(127+side*3)+5*sign,578+side*3]];
    else points=[[dir*111,331],[dir*147,454],[dir*160,575]];
  }
  return points.map(p=>[427+p[0],p[1]]);
}
function vlMeta(view) {
  const {a,sign}=vlAxis(view),limbs={};
  const body={hip:[427,566],waist:[427,477],chest:[427,346],neck:[427,255],head:[427,220]};
  for(const k of ['ra','la','rl','ll']) {
    const points=vlBasis(view,k),[s,e,w]=points,leg=k[1]==='l';
    const turnAngle=normalizeDeg(ang(sub2(w,e))-ang(sub2(e,s)));
    const side=leg?(a===0||a===4?(k==='ll'?1:-1)*(a===4?-1:1):-sign):sign;
    const contacts=leg?vlSupports(view,k):[[0,0],[0,30.24],[0,36.12],[0,67.2]];
    limbs[k]={points,leg,turnAngle,side,contacts,reflection:sign,
      role:{'Ракурс':['Анфас','Три четверти','Профиль','Сзади ¾','Сзади'][a],'Сгиб':'Прямая'}};
  }
  return {view,size:[854,1012],body,limbs};
}
function vlAttachments(view,solution,opt={}) {
  const out={face:relMatrix(solution.m[4],vlTm([427,220],0,1/.925,1/.925,[110,185]))};
  for(const k of ['ra','la','rl','ll']){
    const t=solution.limbs[k],leg=k[1]==='l';
    out[k]=leg?vlTm(t.w,t.thetaEnd,1,1,[120,120]):vlTm(t.w,t.thetaEnd,.84,.84,[74,22]);
  }
  return out;
}