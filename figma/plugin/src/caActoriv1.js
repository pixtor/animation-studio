// Геометрия головы в пикселях поворотного листа. Ноль по центру макушки.
function ivFaceLayout(view,q={}) {
  const {a,sign}=ivAxis(view);
  const mouth=clamp2(Math.round(+q.mouth||0),0,17),open=[0,0,85,24,49,31,16,46,30,11,0,82,0,18,0,62,18,46];
  const jaw=q.jaw==null?open[mouth]/100:clamp2(+q.jaw/100),pitch=ivQ(q,'pitch');
  const id=[0,.5,1,1.5,2,3,4].indexOf(a);
  const m=ivTm([110,185],0,sign*.625,.625,[0,296]);
  const shift=14*pitch,cheeks=ivQ(q,'cheeks');
  const cfg=[
    // Дальний глаз, ближний глаз, нос, рот, подбородок
    [[-50,36],[60,35],7,4,0],
    [[-80,35],[27,36],-32,-27,-9],
    [[-101,32],[2,36],-62,-56,-19],
    [[-112,16],[-49,33],-102,-94,-43],
    [null,[-97,28],-145,-124,-66],
    [null,null,null,null,-28],
    [null,null,null,null,0]
  ][id];
  const eyes=[];
  for(let i=0;i<2;++i){
    if(!cfg[i])continue;
    const side=sign===1?(i?'L':'R'):(i?'R':'L');
    const [x,w]=cfg[i],y=160+shift+(i?0:-Math.min(2,a));
    const browY=113+shift-ivQ(q,'brow'+side)*22;
    const browX=x+(i?-1:0)*2+(a===1.5&&!i?8:a===2?10:a===1&&!i?6:0)+(a>=1&&(!i||a===2)?Math.max(0,113-browY)*.31:0);
    eyes.push({x,y,w,side,near:!!i,browX,browY});
  }
  const nose=[cfg[2],212+shift],lip=[cfg[3]+(a===1.5?jaw*9:0),255+shift*(1-jaw*.38)+jaw*3],chin=[cfg[4],333+6*jaw+pitch*2];
  return {a,sign,id,m,eyes,nose,lip,chin,shift,pitch,cheeks,mouth,jaw};
}
function ivPins(view,q={}) {
  const f=ivFaceLayout(view,q),map=p=>proj(f.m,p);
  const pins={root:[110,185],hinge:map([0,276]),crown:map([0,2]),jaw:map(f.chin)};
  for(const eye of f.eyes){
    pins['eye'+eye.side]=map([eye.x,eye.y]);
    pins['brow'+eye.side]=map([eye.browX,eye.browY]);
  }
  if(f.a<=2){pins.nose=map(f.nose);pins.mouth=map(f.lip)}
  return pins;
}
function ivSkull(f) {
  const {id,a,jaw,pitch,shift,cheeks}=f;
  const z=jaw*6+pitch*2,j=cheeks*4;
  const crowns=[
    'M -134 171 C -151 55 -88 0 2 0 C 84 0 146 48 132 171',
    'M -133 171 C -147 58 -83 0 4 0 C 90 0 151 52 134 172',
    'M -132 171 C -138 64 -81 0 7 0 C 96 0 162 56 139 172',
    'M -128 171 C -124 66 -83 0 15 0 C 114 0 157 55 146 172',
    'M -124 171 C -119 65 -81 0 22 0 C 128 0 169 56 157 172',
    'M -145 171 C -155 65 -99 0 -7 0 C 86 0 157 56 139 171',
    'M -136 171 C -149 64 -85 0 0 0 C 85 0 149 64 136 171'
  ];
  const lower=[
    ' C 128 196 132 213 132 236 C 130 305 88 335 0 335 C -90 335 -132 303 -132 234 C -132 213 -131 202 -134 171 Z',
    ' C 128 203 131 212 129 234 C 124 308 76 335 -10 335 C -101 335 -140 302 -138 231 C -138 205 -134 184 -133 171 Z',
    ' C 133 193 129 215 124 236 C 114 301 75 335 -19 335 C -109 335 -143 293 -141 226 C -141 198 -137 182 -132 171 Z',
    ' C 138 216 135 258 115 289 C 90 326 40 332 -42 336 C -105 337 -140 300 -140 250 C -139 219 -130 202 -128 171 Z',
    '',
    ' C 135 192 137 204 136 222 C 136 298 93 333 7 334 C -87 336 -130 309 -141 232 C -144 210 -145 190 -145 171 Z',
    ' C 133 202 136 211 135 235 C 134 316 86 332 0 332 C -86 332 -134 316 -135 235 C -136 211 -133 202 -136 171 Z'
  ];
  if(a===2) {
    lower[id]=' C 152 225 139 279 111 302 C 86 323 63 327 37 324 C 4 311 -25 337 -65 337 C -106 337 -140 315 -140 278 C -146 273 -146 266 -145 258 C -149 254 -143 239 -139 228 C -155 225 -158 207 -146 200 C -131 194 -127 199 -121 178 L -124 171 Z';
  }
  const move=([x,y])=>{
    const lip=a===2&&x<-118&&y>174;
    if(lip)return [x,y+shift*clamp2((y-174)/27)*clamp2((325-y)/34)+z*clamp2((y-248)/27)];
    return [x+Math.sign(x)*j*clamp2((y-180)/38)*clamp2((331-y)/65),y+z*clamp2((y-244)/76)];
  };
  const path=crowns[id]+ivMap(lower[id],move);
  return {crown:crowns[id],path};
}
function ivHaircut(f,crown) {
  const {id,a,shift}=f;
  const half=crown.match(/-?\d+(?:\.\d+)?/g).map(Number);
  const pts=Array.from({length:7},(_,i)=>half.slice(2*i,2*i+2));
  // Часть кривой Безье от макушки до сечения на нужной высоте.
  function temple(y,right) {
    const [a,b,c,d]=right?pts.slice(3):pts.slice(0,4).reverse();
    let lo=0,hi=1,part;
    for(let i=0;i<15;i++){
      const t=(hi+lo)/2,A=mix2(a,b,t),B=mix2(b,c,t),C=mix2(c,d,t);
      const D=mix2(A,B,t),E=mix2(B,C,t),F=mix2(D,E,t);
      if(F[1]<y)lo=t;else hi=t;
      part=[A,D,F];
    }
    return part;
  }
  const paths=[];
  for(let i=0;i<=8;i++){
    const t=i/8,y=171-68*t+Math.min(0,shift*.5);
    const yL=y-(a===2?14:4),yR=y;
    const [A,B,C]=temple(yL,false),[D,E,F]=temple(yR,true);
    const c1=[F[0]*.31,yR+11],c2=[C[0]*.45,yL-5];
    const d='M '+ivPt(C)+' C '+ivPt(B)+' '+ivPt(A)+' '+ivPt(pts[3])+
      ' C '+ivPt(D)+' '+ivPt(E)+' '+ivPt(F)+' C '+ivPt(c1)+' '+ivPt(c2)+' '+ivPt(C)+' Z';
    const color=['#674332','#5F4031','#573B2F','#4F372D','#47332B','#3E2F29','#352A26','#2E2723',ivHair][i];
    paths.push(ivFill(i===8?'Макушка':'Виски '+(i+1),d,color));
  }
  if(a<3) {
    const off=shift*.77;
    const rightX=[101,89,72,20,-22][id],templeX=[105,92,69,15,-29][id];
    const startY=[64,63,64,59,52][id]+off,lim=temple(startY,false)[2][0];
    const startX=Math.max([-95,-110,-119,-117,-92][id],lim+1);
    const topX=[[-59,55],[-74,43],[-88,24],[-86,-22],[-74,-46]][id];
    const topY=[[38,37],[40,40],[44,40],[45,44],[48,51]][id];
    const line='M '+startX+' '+startY+
      ' C '+topX[0]+' '+(topY[0]+off)+' '+topX[1]+' '+(topY[1]+off)+' '+rightX+' '+(62+off)+
      ' L '+templeX+' '+(106+off);
    const tail=' C '+(templeX+16)+' '+(121+off)+' '+(templeX+27)+' '+(137+off)+' '+(templeX+30)+' '+(180+off);
    let skin=line+tail+' L 0 202';
    if(a<=.5){
      const x=a===0?-99:-116;
      skin+=' L '+Math.max(x-21,pts[0][0]+2)+' 178 C '+(x-18)+' 137 '+(x-11)+' '+(121+off)+' '+x+' '+(110+off)+' Z';
      paths.push(ivFill('Лоб',skin,ivSkin),ivLine('Линия стрижки',line+' M '+x+' '+(110+off)+' L '+startX+' '+startY,2.7,'#19110F'));
    }else{
      const [A,B,C,D]=pts.slice(0,4).reverse();
      const p=temple(startY,false),k=(p[0][0]-A[0])/(B[0]-A[0]);
      const ctrl=mix2(C,D,k),mid=mix2(mix2(B,C,k),ctrl,k);
      skin+=' L '+ivPt(D)+' C '+ivPt(ctrl)+' '+ivPt(mid)+' '+ivPt(p[2])+' Z';
      paths.push(ivFill('Лоб',skin,ivSkin),ivLine('Линия стрижки',line,2.7,'#19110F'));
    }
  }
  return paths;
}
function ivEars(f) {
  const {a}=f,out=[];
  const ear='M -5 5 C 1 -11 22 -6 25 19 C 28 42 13 61 -1 58 C -3 56 -4 54 -5 52';
  const outer=(x,y,s,w=1)=>ivXf([ivPath('Ухо',ear,ivSkin,ivInk,3.8)],ivTm([x,y],0,s*w,1));
  if(a<=.5)out.push(...outer(a===0?-133:-131,173,-1,a===0?1:.72));
  if(a<1.5) out.push(...outer(a===1?122:131,173,1,a===1?1.12:1));
  if(a===1.5)out.push(ivPath('Ухо','M 93 181 C 99 161 124 158 135 176 C 152 207 126 245 102 230 C 100 228 98 226 97 224',ivSkin));
  if(a===2)out.push(ivPath('Ухо','M 30 180 C 37 161 60 156 75 172 C 98 198 73 247 43 229 C 41 228 39 226 38 224',ivSkin));
  if(a===3)out.push(ivPath('Ухо','M -74 178 C -91 156 -113 163 -117 186 C -123 227 -94 243 -76 223',ivSkin));
  if(a===4){
    out.push(...outer(-136,170,-1),...outer(136,170,1));
  }
  return out;
}
function ivHead(view,q={}) {
  const f=ivFaceLayout(view,q),{path,crown}=ivSkull(f);
  const out=[ivLayer('jaw','Подбородок и щёки',[ivFill('Контур лица',path,ivSkin)]),
    ivLayer('hair','Стрижка',ivHaircut(f,crown)),
    ivLayer('edge','Контур головы',[ivLine('Голова',path,3.8)]),
    ivLayer('ears','Уши',ivEars(f))];
  if(f.a<=2){
    out.push(ivLayer('nose','Нос',ivNose(f)));
    for(const eye of f.eyes)out.push(...ivEye(f,eye,q));
    out.push(ivLayer('mouth','Рот',ivMouth(f,q)));
  }
  return ivLayers(out,f.m,.625);
}