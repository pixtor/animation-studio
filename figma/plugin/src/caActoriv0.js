// Иван · общая шкала персонажа и графические примитивы
const ivInk = '#100B09', ivSkin = '#6C4533', ivHair = '#292421',
      ivBlue = '#9BC8E9', ivBlack = '#262525', ivWhite = '#FAF9F9';
function ivPath(name,d,fill='',stroke=ivInk,w=3.6) {
  return {name,d,fill,stroke,w:stroke?w:0};
}
function ivFill(name,d,fill=ivInk) {return ivPath(name,d,fill,'',0)}
function ivLine(name,d,w=3.1,stroke=ivInk) {return ivPath(name,d,'',stroke,w)}
function ivLayer(key,name,paths) {return {key,name,paths:paths.filter(Boolean)}}
function ivNum(n){return Math.round(n*100)/100}
function ivPt(p){return ivNum(p[0])+' '+ivNum(p[1])}
function ivOval(x,y,rx,ry=rx) {
  const h=rx*.552285,v=ry*.552285;
  return 'M '+(x-rx)+' '+y+
    ' C '+(x-rx)+' '+(y-v)+' '+(x-h)+' '+(y-ry)+' '+x+' '+(y-ry)+
    ' C '+(x+h)+' '+(y-ry)+' '+(x+rx)+' '+(y-v)+' '+(x+rx)+' '+y+
    ' C '+(x+rx)+' '+(y+v)+' '+(x+h)+' '+(y+ry)+' '+x+' '+(y+ry)+
    ' C '+(x-h)+' '+(y+ry)+' '+(x-rx)+' '+(y+v)+' '+(x-rx)+' '+y+' Z';
}
function ivMap(d,fn) {
  return d.replace(/(-?(?:\d*\.)?\d+(?:e[+-]?\d+)?)\s+(-?(?:\d*\.)?\d+(?:e[+-]?\d+)?)/gi,
    (_,x,y)=>ivPt(fn([+x,+y])));
}
function ivTm(p=[0,0],angle=0,sx=1,sy=sx,pivot=[0,0]) {
  const a=rot2([sx,0],angle),b=rot2([0,sy],angle);
  return [[a[0],b[0],p[0]-a[0]*pivot[0]-b[0]*pivot[1]],[a[1],b[1],p[1]-a[1]*pivot[0]-b[1]*pivot[1]]];
}
function ivXf(paths,m,weight=1) {
  return paths.filter(Boolean).map(p=>Object.assign({},p,{d:ivMap(p.d,v=>proj(m,v)),w:ivNum(p.w*weight)}));
}
function ivLayers(layers,m,weight=1) {
  return layers.map(l=>ivLayer(l.key,l.name,ivXf(l.paths,m,weight)));
}
function ivQ(q,key){return clamp2((+q[key]||0)/100,-1,1)}
function ivAxis(view) {
  const v=((view%8)+8)%8;
  return {v,a:v>4?8-v:v,sign:v>4?-1:1,depth:Math.sin(v*Math.PI/4),face:Math.cos(v*Math.PI/4)};
}
function ivBasis(view,k) {
  const {a,sign}=ivAxis(view),right=k[0]==='r',leg=k[1]==='l';
  const near=right===(sign<0),side=near?1:-1,back=a>2;
  const dir=sign*side*(back?-1:1),off=a===2?0:a%2?7:0;
  let points;
  if(leg){
    if(a===2)points=[[sign*side*4,610],[sign*(side*3-5),776],[sign*side*5,944]];
    else if(a%2)points=[[dir*43,611],[dir*48-3*sign,775+side*2],[dir*62+sign,944+side*4]];
    else points=[[dir*49,610],[dir*53,778],[dir*61,944]];
  }else{
    if(a===2)points=[[sign*side*15,386],[sign*side*17,510],[sign*(side*18-1),610]];
    else if(a%2)points=[[dir*(89+side*7),386],[dir*(115+side*5)+6*sign,504+side*3],[dir*(119+side*4)+7*sign,609+side*off]];
    else points=[[dir*94,386],[dir*130,505],[dir*133,610]];
  }
  return points.map(p=>[427+p[0],p[1]]);
}
function ivMeta(view) {
  const {a,sign}=ivAxis(view),limbs={};
  const body={hip:[427,610],waist:[427,540],chest:[427,411],neck:[427,345],head:[427,320]};
  for(const k of ['ra','la','rl','ll']) {
    const points=ivBasis(view,k),[s,e,w]=points,leg=k[1]==='l';
    const turnAngle=normalizeDeg(ang(sub2(w,e))-ang(sub2(e,s)));
    const side=leg?(a===0||a===4?(k==='ll'?1:-1)*(a===4?-1:1):-sign):sign;
    const contacts=leg?ivSupports(view,k):[[0,0],[0,30.24],[0,36.12],[0,67.2]];
    limbs[k]={points,leg,turnAngle,side,contacts,reflection:sign,
      role:{'Ракурс':['Анфас','Три четверти','Профиль','Сзади ¾','Сзади'][a],'Сгиб':'Прямая'}};
  }
  return {view,size:[854,1012],body,limbs};
}
function ivAttachments(view,solution,opt={}) {
  const out={face:relMatrix(solution.m[4],ivTm([427,320],0,1.6,1.6,[110,185]))};
  for(const k of ['ra','la','rl','ll']){
    const t=solution.limbs[k],leg=k[1]==='l';
    out[k]=leg?ivTm(t.w,t.thetaEnd,1,1,[120,120]):ivTm(t.w,t.thetaEnd,.84,.84,[74,22]);
  }
  return out;
}