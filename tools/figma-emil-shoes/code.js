'use strict';
// Кроссовок Эмиля. Координаты поз заданы в масштабе исходного листа.
// X идёт от мыска к пятке, H означает высоту над полом, Z идёт поперёк.
// Начало вращения — щиколотка, 44 px над точкой опоры.
const inks={line:"0C1020",seam:"122442",blue:"347AC4",heel:"306CB1",panel:"285893",lace:"375988",rubber:"3D5985",shadow:"23324E",light:"4388CD",deep:"172840"};
const shade=(hex,far=false)=>{const a=[0,2,4].map(k=>parseInt(hex.slice(k,k+2),16)/255);return {r:a[0]*(far ? .9 : 1),g:a[1]*(far ? .9 : 1),b:a[2]*(far ? .92 : 1)}};
const paint=(key,far)=>({type:"SOLID",color:shade(inks[key]||key,far)});

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
const blend=(a,b,t)=>a+(b-a)*t;
const rnd=t=>Math.round(t*1000)/1000;

const SIDE=240, A=SIDE/2, R=Math.PI/180;
const VIEWS=['Профиль','Три четверти','Спереди','Сзади','Сзади ¾',
  'Ближе к профилю','Ближе к анфасу','Сзади сбоку','К пятке','Изнутри','Сверху','Снизу','На носке'];
const SLUG=['side','quarter','front','back','back-quarter','turn-067_5','turn-022_5','turn-112_5','turn-157_5','inner','top','sole','tiptoe'];
const PHASES=['Опора','Перекат','Подъём','Отрыв','Мах','Захлёст','Вынос','Касание'];
const PHASE_ID=['stance','roll','lift','push','swing','fold','reach','land'];
const PITCH=[0,-16.37,-35,-58.29,-68,-78.1,26,8.65];
const YAW=[0,45,90,-90,-45,22.5,67.5,-22.5,-67.5,0,90,-90,0];
const PROJECTIONS=[];
for(let v=0;v<VIEWS.length;v++){
  for(let p=0;p<(v<5?8:1);p++){
    PROJECTIONS.push({v,p,angle:YAW[v],pitch:v===12?-51:PITCH[p],id:SLUG[v]+(v<5?'-'+PHASE_ID[p]:'')});
  }
}
function variant(i) {
 const {v,p}=PROJECTIONS[i];
 return 'Ракурс='+VIEWS[v]+', Фаза='+PHASES[p];
}
function assert(ok,m){if(!ok)throw Error(m);}
const xy=([x,y])=>rnd(x)+' '+rnd(y);
const move=p=>'M '+xy(p),to=p=>' L '+xy(p),curve=(a,b,c)=>' C '+xy(a)+' '+xy(b)+' '+xy(c);
const pt=(p,q,t)=>[blend(p[0],q[0],t),blend(p[1],q[1],t)];
const offset=(p,q,k=1)=>[p[0]+q[0]*k,p[1]+q[1]*k];
function rotate(p,degree){
  const t=degree*R,a=Math.cos(t),b=Math.sin(t);
  return [a*p[0]-b*p[1],b*p[0]+a*p[1]];
}
// У всех проекций одна и та же ортографическая камера. Сначала поворот
// вокруг щиколотки, затем азимут и вертикальный угол наблюдения.
function camera(def){
 const top=def.v===10,sole=def.v===11;
 const yaw=def.angle*R,theta=(top||sole?-90:def.pitch)*R;
 const tilt=(Math.abs(def.angle)>0&&!top&&!sole)?Math.atan(.145):0;
 const a=Math.cos(theta),b=Math.sin(theta),s=Math.sin(yaw),c=Math.cos(yaw);
 const k=Math.cos(tilt),h=Math.sin(tilt);
 const ux=[a*c,b*k-a*s*h],uy=[-b*c,a*k+b*s*h],uz=[s,c*h];
 const project=(x,height,z=0)=>[ux[0]*x+uy[0]*(44-height)+uz[0]*z,ux[1]*x+uy[1]*(44-height)+uz[1]*z];
 const elev=uy[1]*ux[0]-ux[1]*uy[0];
 const up=uz[0]*ux[1]-ux[0]*uz[1];
 const nose=uz[0]*uy[1]-uz[1]*uy[0];
 return {project,ux,uy,uz,up:-up,side:elev,nose};
}
// Проход через опорные точки, с общей касательной на стыках.
function linePath(points,closed=false,tension=1){
 const last=points.length-1, at=i=>closed?points[(i+points.length)%points.length]:points[clamp(i,0,last)];
 let d=move(points[0]);
 for(let i=0;i<last+(closed?1:0);i++){
   const a=at(i-1),b=at(i),c=at(i+1),f=at(i+2);
   const length=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
   const len=length(b,c),t=tension/3;
   const u=t*len/(.0001+len+length(a,b)),v=t*len/(.0001+len+length(c,f));
   d+=curve([b[0]+(c[0]-a[0])*u,b[1]+(c[1]-a[1])*u],[c[0]+(b[0]-f[0])*v,c[1]+(b[1]-f[1])*v],c);
 }
 return closed?d+' Z':d;
}
function mappedPath(s,translate){
 return s.replace(/(-?(?:\d+(?:\.\d*)?|\.\d+))[ ,]+(-?(?:\d+(?:\.\d*)?|\.\d+))/g,(m,x,y)=>xy(translate(+x,+y)));
}
function backEdge(i,n){
 const v=PROJECTIONS[i];
 if(v.v===1&&v.p>=2&&v.p<=5)return n==='Дальний край'||n==='Подкладка';
 return v.v===2&&v.p>=3&&v.p<=5&&['Дальний край','Подкладка','Кант у щиколотки'].indexOf(n)>=0;
}
function shoe(i,pen,worn=false) {
 const spec=PROJECTIONS[i];
 assert(spec,'Не найден ракурс '+i);
 const add=(name,d,fill,stroke='line',weight=2.4,map=null)=>{
   if(worn&&backEdge(i,name))return;
   if(map)d=mappedPath(d,map);
   assert(d&& !/undefined|NaN|Infinity/.test(d),'Контур '+name);
   pen(name,d,fill,stroke,stroke?weight:0);
 };
 switch(spec.v){
 case 0:case 9:case 12:return sideView(spec,add);
 default:return drawAngle(spec,add);
 }
}

function sideView(spec,add){
 // Наклон задаётся самой стопой. Мягкий кант проходит от мыса до пятки.
 if(spec.v===12)return tiptoe(add);
 const inner=spec.v===9;
 const map=(x,y)=>rotate([x-89.69,y+44],spec.pitch);
 const U=(name,data,fill,stroke="line",weight=2.45)=>add(name,data,fill,stroke,weight,map);
 U("Верх","M -11.2 -20 C -10.6 -31 -5 -36 6 -39 C 22 -43 34 -46 47 -57 C 52 -62 54 -68 61 -69 C 72 -71 81 -67 87 -62 C 94 -56 102 -57 109 -60 C 114 -63 120 -67 126 -66 C 134 -64 135 -49 135.5 -36 C 136 -29 137 -24 136 -17 C 134 -10 123 -7 110 -7 L 11 -7 C -4 -7 -12 -11 -11.2 -20 Z","blue");
 U("Язычок","M 49 -62 C 52 -68 48 -77 55 -84 C 60 -90 70 -88 73 -82 C 77 -75 75 -66 71 -59 L 66 -54 C 61 -58 55 -60 49 -62 Z","blue","line",2.3);
 U("Сгиб язычка","M 64 -85 C 69 -85 73 -82 73.8 -76 L 73 -65 L 67 -60 C 69 -71 70 -81 64 -85 Z","3069AD",null);
 U("Вырез у щиколотки","M 76 -64 C 80 -67 83 -65 87 -62 C 95 -55 101 -56 109 -60 C 114 -63 118 -66 122 -66 C 113 -60 111 -52 101 -51 C 91 -49 82 -54 76 -64 Z","2B64A6",null);
 U("Кант у щиколотки","M 77 -64 C 83 -67 85 -62 89 -60 C 96 -55 102 -57 109 -60 C 114 -63 118 -66 123 -66",null,"line",2.3);
 U("Задник","M 101 -22 C 110 -39 123 -52 134 -54 C 135 -46 136 -39 136 -34 L 136 -24 C 130 -17 116 -17 101 -22 Z","heel","seam",1.82);
 if(inner){
  U("Внутренний свод","M 56 -15 C 70 -19 78 -33 90 -34 C 97 -34 102 -30 105 -23 L 94 -20 C 83 -25 77 -17 69 -13 Z","panel","seam",1.82);
  U("Шов у подъёма","M 76 -63 C 80 -58 81 -53 80 -46 C 79 -39 73 -34 66 -32",null,"seam",1.6);
 }else U("Боковая вставка","M 59 -16 C 66 -26 74 -36 85 -40 C 90 -42 94 -41 96 -39 C 89 -33 84 -28 81 -22 L 68 -14 Z","panel","seam",1.82);
 U("Накладка на мыске","M -9 -27 C 4 -29 11 -29 23 -29 C 38 -29 51 -34 59 -14 L 30 -9 L -7 -13 Z","387DC6",null);
 U("Шов мыска","M -7.5 -29 C 5 -25 17 -29 29 -29 C 44 -30 51 -27 57 -15",null,"seam",1.8);
 U("Рант","M -11 -23 C 3 -13 26 -15 51 -15 C 66 -15 73 -24 91 -24.5 C 106 -25 120 -17 135.7 -25 C 139 -20 139 -9 136 -5 C 133 -1 126 -1.6 116 -1.6 C 104 -1.6 95 -5.7 86 -5.7 C 76 -5.7 74 -1 64 -0.5 C 44 0.6 23 0 7 -1.2 C -6 -2.2 -13 -6 -11 -23 Z","rubber");
 U("Подошва под пяткой","M 69 -2.1 C 78 -7 81 -13 92 -13 C 107 -13 117 -5 136 -11 C 136 -6 133 -3.2 126 -3 C 104 -2.5 98 -8 86 -7 C 79 -7 75 -4 69 -2.1 Z","shadow",null);
 U("Край протектора","M 3.5 -16 C 4.7 -10 3 -6.5 6 -2",null,"seam",1.7);
 const laceData=[
 "M 22 -43 C 24 -46 30 -45.6 35 -42 C 40 -39 43 -36 41 -34 C 39 -31.5 34 -33 29 -35 C 23 -37 20 -40 22 -43 Z",
 "M 30 -49 C 32 -52 38 -52 44 -49 C 50 -46 54 -42 52 -39 C 50 -36 44 -38 39 -40 C 33 -43 28 -46 30 -49 Z",
 "M 39 -55.5 C 42 -60 49 -59 55 -56 C 61 -53 65 -48 63 -45 C 61 -42 56 -44 50 -47 C 44 -49 37 -52 39 -55.5 Z",
 "M 48 -63 C 51 -67 58 -66 64 -62.5 C 69 -59 73 -54 71 -51.5 C 69 -48.5 64 -50.5 58 -53.7 C 52 -57 46 -59 48 -63 Z"
 ];
 laceData.forEach((v,i)=>U("Шнуровка · "+(4-i),v,"lace","seam",1.87));
}



// Передняя часть опирается на пол. Подъём и пятка разворачиваются вместе.
function tiptoe(add){
 const B=(name,d,f,s='line',w=2.4)=>add(name,d,f,s,w);
 B('Верх','M -53 56 C -55 46 -49 41 -41 37 C -32 32 -33 17 -31 8 C -29 1 -24 -3 -17 -7 C -7 -12 2 -21 3 -33 C 4 -46 10 -49 19 -43 C 29 -37 39 -26 45 -16 L 40 4 C 28 25 18 47 -1 61 C -12 67 -49 71 -53 56 Z','blue');
 B('Язычок','M -31 15 C -39 12 -51 5 -51 -4 C -52 -13 -44 -18 -36 -17 C -26 -15 -19 -9 -12 -3 L -23 16 Z','blue');
 B('Сгиб язычка','M -48 -7 C -43 -19 -31 -15 -19 -4 L -24 -2 C -31 -7 -41 -12 -48 -7 Z','2B67A8',null);
 B('Кант у щиколотки','M -16 -6 C -6 -11 2 -19 4 -34 C 7 -39 10 -43 13 -43 C 7 -37 10 -28 6 -19 C 2 -10 -4 -6 -16 -6 Z','2B64A6',null);
 B('Задник','M 15 -35 C 24 -37 37 -25 44 -16 L 35 5 C 25 -9 16 -19 15 -35 Z','heel','seam',1.8);
 B('Боковая вставка','M -7 49 C -5 39 -7 23 0 15 C 4 11 8 11 8 17 C 7 28 12 30 10 39 Z','panel','seam',1.8);
 B('Шов мыска','M -50 46 C -42 49 -36 43 -26 45 C -18 47 -12 51 -13 59',null,'seam',1.84);
 B('Рант','M -53 54 C -42 63 -18 62 -8 56 C 2 50 6 36 13 22 C 19 9 35 -1 43 -20 C 51 -18 63 -13 63 -7 C 63 -1 49 14 43 23 C 38 32 30 41 23 53 C 16 67 7 74 -8 76 C -20 77 -42 77 -48 73 C -54 70 -55 61 -53 54 Z','rubber');
 B('Тень под пяткой','M 16 61 C 25 45 21 41 28 30 C 37 15 52 6 57 -11 C 65 -9 59 -3 55 4 C 49 13 39 22 36 30 L 16 61 Z','shadow',null);
 B('Край протектора','M -38 60 C -38 65 -39 72 -36 75',null,'seam',1.72);
 for(let i=3;i>=0;i--){
  const x=-25-i*2.35,y=7+i*8.6;
  add('Шнуровка · '+(i+1),'M -12 0 C -13 -4 -6 -7 3 -7 C 9 -7 14 -5 14 -2 C 14 2 9 2 0 3 C -9 5 -12 4 -12 0 Z','lace','seam',1.83,(a,b)=>[x+a,y+b]);
 }
}

function soleView(c,add){
 const sole=(name,d,f,s=null,w=1.8)=>add(name,d,f,s,w,(x,z)=>c.project(x,0,z));
 // Эти детали лежат в одной плоскости во всех видах снизу.
 sole('Протектор','M -96 0 C -96 -28 -83 -35 -61 -35 C -39 -35 -22 -23 -5 -23 C 18 -23 43 -33 43 0 C 43 34 19 24 -5 24 C -26 24 -37 36 -59 36 C -84 36 -96 21 -96 0 Z','shadow','seam',1.8);
 sole('Опора под пяткой','M 2 -17 C 11 -16 21 -23 31 -16 C 39 -10 39 12 30 17 C 22 22 12 18 2 17 C 6 5 6 -4 2 -17 Z','3C5379');
 sole('Опора под мыском','M -68 -30 C -61 -30 -48 -30 -38 -24 C -36 -11 -37 14 -41 26 C -51 30 -62 31 -70 30 C -65 12 -64 -10 -68 -30 Z','3C5379');
 sole('Поперечная канавка','M -58 -29 C -55 -8 -55 11 -59 30',null,'1A2944',3.3);
 sole('Подушечка мыска','M -78 -25 C -94 -17 -95 14 -79 24 C -75 14 -74 -14 -78 -25 Z','384D71');
}

function drawAngle(def,add){
 const c=camera(def);
 if(def.v===6)return toeTurn(add);
 if(def.v===1||def.v===5)return diagonal(def,c,add);
 if(def.v===2||def.v===10)return faceOn(def,c,add);
 if(def.v===3||def.v===11)return fromHeel(def,c,add);
 return rearDiagonal(def,c,add);
}
// Вид со стороны мыска. Ширина передней части остаётся одинаковой.
// На подъёме увеличивается видимая часть верха, уходит за край задник.
function faceOn(def,c,add){
 const top=def.v===10, j=top?8:def.p, k=clamp(c.up,0,1);
 const b=top?101.1:c.project(-(89.69+11*smooth((k-.45)/.55)),0)[1],heel=c.project(41.15,0)[1];
 const t=[-37,-33,-27,-12,-10,-3,-46,-41,11][j];
 const x=[12,10,7,5,4,3,9,12,0][j];
 const F=(n,d,f,s='line',w=2.4)=>add(n,d,f,s,w);
 const T=(n,d,f,s='line',w=2.35)=>add(n,d,f,s,w,(a,y)=>[x+a,y+b]);
 const C=(n,points,f,s='line',w=2.35)=>F(n,linePath(points,!!f,.93),f,s,w);
 const roll=j===6;
 if(j===0||j===7){
   const h=Math.min(b-3,heel+1);
   C('Пятка',[[-16,-12],[-30,-14],[-35,-2],[-36,h-17],[-31,h-6],[-8,h-7]],'heel');
   C('Рант на пятке',[[-36,h-15],[-26,h-13],[-12,h-17],[-12,h-2],[-31,h-1],[-36,h-4]],'shadow','line',2.2);
 }
 if(roll)frontTread(c,x,b,heel,add);
 const l=x-40,r=x+40;
 const peak=[-17,-18,-16,-35,-39,-44,-14,-15,-48.5][j];
 const m=(j>=3&&j<=5?-15:peak+17),u=blend(m,b,.38),deep=smooth((k-.52)/.48),lipY=b-15-16*deep;
 const hole=top||j>=3&&j<=5;
 let upper=move([l,lipY])+curve([l-2,lipY-24],[-30,u],[-30,m]);
 if(hole){
  const arc=curve([-30,peak+1],[-15,peak],[0,peak])+curve([18,peak],[29,peak+3],[30,m]);
  if(top)upper+=arc;
  else{
   F('Дальний край',move([-30,m])+arc+to([26,23])+to([-26,23])+' Z','blue');
   upper+=curve([-28,m-3],[-25,-8],[-16,-6])+curve([-4,-3],[9,-4],[17,-7])+curve([25,-10],[24,m-5],[30,m]);
  }
 }else{
  upper+=curve([-30,peak-7],[-24,peak],[-13,peak+3])+curve([-1,peak+6],[8,peak+7],[19,peak+2])+curve([29,peak-2],[30,peak+6],[30,m]);
 }
 upper+=curve([32,u],[r+3,lipY-24],[r,lipY])+curve([r-1,b-6-deep*2],[x+24,b-4+4*deep],[x,b-4+4*deep])+curve([x-25,b-4+4*deep],[l,b-5],[l,lipY])+' Z';
 if(roll)upper='M -31 2 C -36 -14 -31 -29 -23 -29 C -13 -27 -1 -26 13 -25 C 31 -24 47 -16 49 -6 C 52 4 41 9 23 10 L -25 9 Z';
 F('Верх',upper,'blue');
 if(hole){
   const end=top?t+10:8;
   C('Кант у щиколотки',[[0,peak+5],[-19,peak+9],[-24,peak+22],[-22,end-10],[-13,end],[14,end],[23,end-10],[24,peak+22],[19,peak+10]],'245993','seam',2.1);
   C('Подкладка',[[0,peak+10],[-17,peak+13],[-20,end-15],[-13,end-4],[13,end-4],[20,end-15],[16,peak+14]],'1E3560',null);
 }
 if(!top&&k<.72){
   const sideX=j===0||j===7||roll?-26:-29;
   const near=[[l+1,b-20],[sideX,b-37],[sideX+4,b-45-k*8],[sideX+8,b-43-k*7],[l+12,b-22],[l+14,b-14]];
   if(!roll)C('Боковая вставка',near,'panel','seam',1.72);
   else C('Боковая вставка',[[-25,-9],[-24,-24],[-20,-28],[-16,-24],[-12,-11]],'panel','seam',1.8);
 }
 if(k>.82||top){
   const z=top?0:x;
   C('Накладка снаружи',[[z-31,40],[z-29,23],[z-25,17],[z-24,28],[z-26,45],[z-29,52]],'306CB1','seam',1.55);
   C('Накладка изнутри',[[z+28,44],[z+24,22],[z+27,15],[z+30,27],[z+33,51]],'306CB1','seam',1.55);
 }
 const first=[-18,-10,-6,9,10,14,-32,-22,27][j],last=[10,27,42,55,59,62,-12,2,62][j];
 const ex=x*.88,start=t;
 const cap=linePath([[-17,first+1],[-14,start+5],[-2,start],[13,start+4],[17,first+1],[ex+17,last+4],[ex,last+8],[ex-17,last+4]],true,.95);
 F('Язычок',cap,'blue','line',2.22);
 if(!roll&&j!==8)C('Сгиб язычка',[[6,start+3],[14,start+9],[15,first+5],[11,first+4],[11,start+10]],'2B67A8',null);
 const seam=roll?-11:top?70:b-[34,36,38,38,37,35,29,30][j];
 if(k>.82||top){
   const width=top?37:36;
   C('Мысок сверху',[[x-width,seam-7],[x-24,seam+4],[x,seam+9],[x+24,seam+4],[x+width,seam-7]],null,'seam',1.86);
 }else{
   const rightH=roll?seam+9:seam+11;
   const capPath=move([l,seam+11])+curve([l+3,seam-3],[x-28,seam-1],[x-17,seam+2])+
      curve([x+2,seam+6],[x+8,seam+4],[x+22,seam])+curve([x+31,seam-2],[r-4,seam],[r,rightH]);
   F('Накладка на мыске',capPath+to([r-1,b-8])+to([l+1,b-8])+' Z','397DC5',null);
   F('Шов мыска',capPath,null,'seam',1.84);
 }
 const thickness=clamp(1.11-k*.73,.24,1.04);
 if(k>.82&&!top&&k<.99){
   T('Рант','M -40 -32 C -36 -19 -28 -9 0 -8 C 24 -8 35 -17 40 -32 C 40 -9 24 0 0 0 C -26 0 -40 -10 -40 -32 Z','rubber');
 }else if(!top&&k<.82){
   const lip='M -40.5 -19 C -35 -14 -28 -14 -18 -14 C -14 -14 -14 -18 -9 -18.5 C -3 -19.3 6 -19.5 10 -18 C 14 -17 13 -14 17 -14 C 27 -13 36 -14.5 40.5 -19 C 43 -12 42 -5 37 -2.6 C 27 1 -19 0 -30 -1.6 C -40 -2.7 -43 -8 -40.5 -19 Z';
   const f=(a,y)=>[x+a,b+y*thickness+Math.pow(a/41,4)*(-16*k*k)];
   add('Рант',lip,'rubber','line',2.38,f);
   if(thickness>.52)add('Защита мыска','M -16 -2.1 C -14 -7 -12 -9 -6 -9.1 L 5 -9.1 C 10 -9 14 -7 16 -1.9 C 6 -.9 -7 -1.1 -16 -2.1 Z','shadow',null,0,f);
 }
 const lace='M -18 -1.7 C -15 -6 -6 -7.5 3 -6.9 C 11 -6.4 18 -4.1 18.5 -.2 C 19 3.1 16 4.7 12.6 3.6 C 3.5 .8 -4 1 -12.5 3.5 C -17.7 5 -20 1.8 -18 -1.7 Z';
 for(let i=3;i>=0;i--){
  const z=i/3,y=blend(first,last,z),dx=ex*(.1+.9*z);
  add('Шнуровка · '+(i+1),lace,'lace','seam',1.84,(p,q)=>[p*(1.02-.09*z)+dx,y+q*(.8+.30*k)+p*(.067-.071*z)]);
 }
}
function frontTread(c,x,b,h,add){
 const p=(n,pts,f,s='line',w=2.4)=>add(n,linePath(pts,true),f,s,w);
 p('Край протектора',[[x-40,b-8],[x-35,b+10],[-28,h-11],[-20,h-2],[0,h],[22,h-3],[32,h-13],[x+39,b+7],[x+39,b-9]],'heel');
 p('Протектор',[[x-35,b-4],[x-27,b+8],[-22,h-12],[-17,h-5],[1,h-3],[22,h-8],[28,h-17],[x+34,b+6],[x+35,b-8]],'shadow','seam',1.7);
 p('Опора под пяткой',[[-15,h-12],[-5,h-8],[13,h-10],[18,h-16],[3,h-14]],'3C5379',null);
 p('Опора под мыском',[[x-29,b+2],[x-20,b+10],[x+19,b+10],[x+28,b+3]],'3C5379',null);
}

// Поворот на 22,5° от анфаса. Носок идёт перед пяткой, центр язычка
// смещён к подъёму и остаётся у внутреннего края манжеты.
function toeTurn(add){
 const B=(name,d,f,s='line',w=2.4)=>add(name,d,f,s,w);
 B('Верх','M -64 33 C -64 18 -59 10 -46 3 C -39 -1 -37 -13 -24 -20 C -15 -25 -5 -23 2 -17 C 11 -10 17 -13 21 -18 C 27 -23 33 -21 35 -13 C 38 -3 35 6 37 19 C 39 32 32 37 20 38 C 6 40 4 50 -11 51 L -46 50 C -56 49 -65 44 -64 33 Z','blue');
 B('Кант у щиколотки','M 1 -16 C 7 -10 16 -11 20 -15 C 24 -19 27 -21 30 -19 C 24 -17 22 -6 15 -5 C 7 -4 5 -11 1 -16 Z','24548F',null);
 B('Язычок','M -29 -16 C -26 -27 -28 -37 -14 -39 C 1 -42 10 -36 7 -23 L 0 -7 C -7 -8 -22 -12 -29 -16 Z','blue');
 B('Сгиб язычка','M -2 -38 C 11 -35 6 -23 3 -17 L -2 -18 C 2 -24 3 -33 -2 -38 Z','2B67A8',null);
 B('Задник','M 18 27 C 21 9 26 -1 34 -3 C 36 4 34 8 36 18 L 34 24 L 26 31 Z','heel','seam',1.8);
 B('Боковая вставка','M -7 38 C -1 16 6 5 11 3 C 16 1 17 5 14 9 C 10 14 8 24 6 31 Z','panel','seam',1.8);
 B('Накладка на мыске','M -63 24 C -58 13 -46 18 -34 19 C -18 20 -13 12 -7 14 C 2 17 3 30 4 35 L -52 47 L -62 36 Z','397DC5',null);
 B('Шов мыска','M -62 23 C -56 11 -46 19 -34 19 C -22 20 -15 13 -8 14 C -1 15 2 22 4 34',null,'seam',1.82);
 B('Рант','M -64 32 C -59 39 -56 39 -48 40 C -45 39 -45 36 -39 36 C -29 36 -25 36 -23 39 C -19 42 -10 42 -1 38 C 6 35 9 27 15 25 C 21 22 31 25 37 19 C 40 29 40 36 35 39 C 31 42 21 40 16 42 C 8 45 4 53 -8 55 C -21 57 -50 58 -59 52 C -65 48 -66 43 -64 32 Z','rubber');
 B('Протектор под пяткой','M 0 49 C 7 37 14 34 23 34 C 28 34 33 33 37 29 C 38 39 28 38 18 40 C 8 42 6 46 0 49 Z','shadow',null);
 B('Защита мыска','M -48 54 C -46 47 -42 47 -36 47 C -29 47 -24 49 -22 55 C -32 56 -43 55 -48 54 Z','shadow',null);
 for(let i=3;i>=0;i--){
  const x=-14-5.8*i,y=-19+8.94*i;
  add('Шнуровка · '+(i+1),'M -18 -1 C -17 -7 3 -8 14 -3 C 22 1 18 6 11 4 C 2 1 -8 3 -13 4 C -17 5 -20 2 -18 -1 Z','lace','seam',1.84,(p,q)=>[x+p*(1-i*.03),y+q+p*(.19-.03*i)]);
 }
}

// Пятка и раскрытие подошвы. Обводка передней опоры лежит на том же
// контуре, что и на виде строго снизу. Протектор перекрывает задник.
function fromHeel(def,c,add){
 const j=def.p;
 if(def.v===11){add('Ободок протектора',OUTSOLE,'heel','line',2.4,(x,z)=>c.project(x,0,z));soleView(c,add);return;}
 const flat=j===0||j===7||j===6;
 const h=flat?c.project(41.15,0)[1]:c.project(47,0)[1];
 const t=flat?(j===6?-10:-16):[-16,-24,-35,-42,-45,-45][j];
 const C=(n,pts,f,s='line',w=2.4)=>add(n,linePath(pts,!!f,.93),f,s,w);
 if(flat){
   const b=j===0?41:j===7?38:29;
   C('Внешний рант',[[17,b-16],[46,b-17],[50,b-9],[47,b],[21,b+1]],'shadow');
   C('Боковая часть',[[13,0],[26,-4],[35,b-32],[46,b-21],[49,b-14],[37,b-11],[16,b-11]],'blue');
   C('Боковая вставка',[[23,b-13],[30,b-24],[36,b-28],[36,b-24],[34,b-18],[34,b-12]],'panel','seam',1.72);
 }
 if(j<=2||flat){
  let base=h-(flat?15:0),peak=base-(flat?28:j===1?34:27);
  const a=move([-29,base])+curve([-30,base-17],[-31,t+8],[-28,t+3])+
    curve([-24,t-4],[-20,t+5],[-15,t+5])+curve([-10,t+5],[-9,t],[0,t])+
    curve([10,t],[10,t+5],[16,t+5])+curve([21,t+5],[25,t-4],[28,t+3])+
    curve([31,t+8],[29,base-20],[30,base])+curve([24,base+8],[-23,base+8],[-29,base])+' Z';
  add('Задник',a,'blue');
  const edge='M -28 4 C -24 11 -23 14 -19 13 C -15 12 -14 9 -12 5 C -18 9 -21 5 -24 2 C -26 0 -28 0 -28 4 Z M 13 5 C 17 10 18 14 22 13 C 25 12 27 7 28 3 C 25 -2 23 5 19 6 Z';
  add('Кант у щиколотки',edge,'24548F','seam',1.55,(x,y)=>[x,y+t]);
  const m=move([-27,base-2])+curve([-27,peak+9],[-14,peak],[-2,peak])+
    curve([14,peak],[26,peak+12],[26,base-3])+curve([25,base+4],[-26,base+5],[-27,base-2])+' Z';
  add('Накладка на пятке',m,'3377BC','seam',1.89);
 }else{
   const low=h+4;
   if(low>t+4)C('Задник в махе',[[-29,low+11],[-28,t+11],[-19,t+2],[0,t],[21,t+4],[28,t+13],[29,low+11]],'blue');
 }
 if(flat){
  const m=(x,y)=>[x,h+y];
  add('Рант на пятке','M -30 -19 C -24 -15 -14 -16 -2 -16 C 12 -16 20 -15 28 -19 C 32 -17 33 -5 28 -2 C 23 1 -19 0 -26 -1 C -32 -3 -33 -14 -30 -19 Z','rubber','line',2.4,m);
  add('Край протектора','M -20 -2 C -15 -8 12 -9 18 -2 C 9 -1 -12 -1 -20 -2 Z','shadow',null,0,m);
  return;
 }
 if(j===1){
   const b=c.project(-89.69,0)[1];
   const p=(n,path,f,s='line',w=2.4)=>add(n,path,f,s,w,(x,y)=>[x,y+b]);
   p('Рант на перекате','M -30 -24 C -30 -35 -20 -36 -1 -36 C 14 -36 28 -36 30 -28 C 31 -21 38 -18 41 -10 C 44 0 25 0 4 0 C -17 0 -33 -1 -33 -10 C -33 -15 -30 -19 -30 -24 Z','rubber');
   p('Открытый край протектора','M -28 -14 C -24 -22 -12 -24 0 -24 C 17 -24 28 -23 34 -15 C 37 -9 36 -6 33 -5 C 25 -2 -18 -2 -26 -7 C -29 -9 -29 -11 -28 -14 Z','shadow','seam',1.8);
   p('Опора под пяткой','M -19 -15 C -13 -20 11 -21 20 -16 L 22 -13 C 10 -15 -7 -15 -19 -12 Z','3C5379',null);
   p('Опора под мыском','M -21 -9 C -15 -12 23 -12 29 -9 L 27 -7 C 12 -8 0 -8 -20 -7 Z','3C5379',null);
   return;
 }
 const x0=def.p===2?10:12;
 const P=(x,height,z)=>{const a=c.project(x,height,z);return [a[0]+x0*smooth((30-x)/111),a[1]];};
 const depth=-c.up;
 const band=16*Math.sqrt(1-depth*depth);
 const bottom=P(-100,0,0)[1];
 const upper=h-band;
 const bandSide=move([-30,h+6])+curve([-32,upper+6],[-24,upper],[0,upper])+
   curve([24,upper],[31,upper+7],[30,h+5])+curve([14,h+17],[-13,h+18],[-30,h+6])+' Z';
 add('Рант на пятке',bandSide,'rubber');
 const ring=OUTSOLE;
 add('Ободок протектора',ring,'heel','line',2.38,(x,z)=>P(x,0,z));
 soleView({project:P},add);
}

// Листы по порядку. В каждой паре правая стопа, затем левая.
const JOINTS=[
  [
    [[570.791,700.812,-78.097],[268.355,893.037,7.448]],
    [[466.183,717.964,-58.289],[414.704,898,0]],
    [[370.473,767.468,-36.096],[500.266,874.504,-16.371]],
    [[228.059,844.565,10.85],[576.003,797.041,-68.004]],
    [[268.355,893.037,7.448],[570.791,700.812,-78.097]],
    [[414.704,898,0],[466.183,717.964,-58.289]],
    [[500.266,874.504,-16.371],[370.473,767.468,-36.096]],
    [[576.003,797.041,-68.004],[228.059,844.565,10.85]]
  ],
  [
    [[468.847,673.971,-78.097],[328.532,907.867,7.448]],
    [[394.918,701.854,-58.289],[432.016,897.825,0]],
    [[331.158,761.738,-36.096],[492.518,865.557,-16.371]],
    [[234.495,854.023,10.85],[550.686,780.997,-68.004]],
    [[267.721,899.049,7.448],[555.114,686.479,-78.097]],
    [[371.205,889.008,0],[481.105,714.351,-58.289]],
    [[431.706,856.739,-16.371],[409.511,773.1,-36.096]],
    [[480.646,770.841,-68.004],[304.771,864.213,10.85]]
  ],
  [
    [[309,671.698,-78.097],[413,907.775,7.448]],
    [[309.056,704.018,-58.289],[413,891.518,0]],
    [[314.596,767.399,-36.096],[413,855.616,-16.371]],
    [[320.308,865.146,10.85],[419.526,767.17,-68.004]],
    [[327,907.775,7.448],[431,671.698,-78.097]],
    [[327,891.518,0],[430.944,704.018,-58.289]],
    [[327,855.616,-16.371],[425.404,767.399,-36.096]],
    [[320.474,767.17,-68.004],[419.692,865.146,10.85]]
  ],
  [
    [[431,729.927,-78.097],[327,878.298,7.448]],
    [[430.944,731.911,-58.289],[327,904.482,0]],
    [[425.404,767.536,-36.096],[327,893.393,-16.371]],
    [[419.692,823.984,10.85],[320.474,826.911,-68.004]],
    [[413,878.298,7.448],[309,729.927,-78.097]],
    [[413,904.482,0],[309.056,731.911,-58.289]],
    [[413,893.393,-16.371],[314.596,767.536,-36.096]],
    [[419.526,826.911,-68.004],[320.308,823.984,10.85]]
  ],
  [
    [[395.847,874.927,-16.043],[153.042,891.344,10.313]],
    [[433.247,854.825,-33.232],[206.115,898,0]],
    [[338.165,816.761,-17.124],[288.269,898,0]],
    [[196.965,857.818,5.013],[349.885,898,0]],
    [[153.042,891.344,10.313],[395.847,874.927,-16.043]],
    [[206.115,898,0],[433.247,854.825,-33.232]],
    [[288.269,898,0],[338.165,816.761,-17.124]],
    [[349.885,898,0],[196.965,857.818,5.013]]
  ],
  [
    [[323.854,857.41,-16.043],[227.118,909.59,10.313]],
    [[350.237,833.465,-33.232],[264.647,910.804,0]],
    [[280.175,804.739,-17.124],[322.738,902.381,0]],
    [[181.352,860.421,5.013],[366.307,896.064,0]],
    [[152.165,898.721,10.313],[398.807,868.278,-16.043]],
    [[189.693,899.936,0],[425.315,844.351,-33.232]],
    [[247.785,891.513,0],[360.91,816.446,-17.124]],
    [[291.353,885.196,0],[260.047,871.832,5.013]]
  ],
  [
    [[225,857.839,-16.043],[331,909.462,10.313]],
    [[224.912,832.315,-33.232],[331,908.423,0]],
    [[220.912,808.037,-17.124],[331,896.511,0]],
    [[222.354,869.568,5.013],[331,887.577,0]],
    [[225,909.462,10.313],[331,857.839,-16.043]],
    [[225,908.423,0],[331.088,832.315,-33.232]],
    [[225,896.511,0],[335.088,808.037,-17.124]],
    [[225,887.577,0],[333.646,869.568,5.013]]
  ],
  [
    [[331,892.015,-16.043],[225,873.225,10.313]],
    [[331.088,877.336,-33.232],[225,887.577,0]],
    [[335.088,825.485,-17.124],[225,899.489,0]],
    [[333.646,846.068,5.013],[225,908.423,0]],
    [[331,873.225,10.313],[225,892.015,-16.043]],
    [[331,887.577,0],[224.912,877.336,-33.232]],
    [[331,899.489,0],[220.912,825.485,-17.124]],
    [[331,908.423,0],[222.354,846.068,5.013]]
  ]
];
const SHEETS=[["run","5:3337"],["run-quarter","5:2"],["run-front","5:7799"],["run-back","5:6289"],["walk","5:4934"],["walk-quarter","5:1801"],["walk-front","3:2"],["walk-back","5:9625"]];
// Положение конкретного рисунка в ячейке. Единичное преобразование
// разрешает отражение и вращение. Независимого растяжения по осям нет.
function geometry(s,f,k) {
 const [x,y,a]=JOINTS[s][f][k];
 const v=s%4;
 const phase=PITCH.reduce((best,n,j)=>Math.abs(a-n)<Math.abs(a-PITCH[best])?j:best,0);
 // По другую сторону от Эмиля в профиль виден внутренний свод.
 const index=v===0&&!k?44:v*8+phase,def=PROJECTIONS[index],mirror=v===2?(k?1:-1):v===3?(k?-1:1):1;
 const slope=u=>Math.atan2(u[1],u[0]);
 const delta=v===0?(a-def.pitch)*R:v===1?slope(camera({v,pitch:a,angle:45}).ux)-slope(camera(def).ux):0;
 const co=Math.cos(delta),si=Math.sin(delta),t=[[co*mirror,-si,x],[si*mirror,co,y]];
 const transform=t.map(row=>[row[0],row[1],row[2]-A*(row[0]+row[1])]);
 const far=v<2?!k:phase>=2&&phase<=5;
 // В глубоком сгибе обувь находится за коленом. В проходящей позе
 // дальний край закрывает штанина, язычок остаётся перед манжетой.
 const worn=v!==2||phase===4;
 return {index,far,t,transform,x,y,worn};
}

// Во фронтальной диагонали углы шнурков и размер видимого подъёма
// рисуются по сечениям колодки. Локальная ось проходит от мыска к пятке.
// Край мыска, край пятки, низ ранта в обеих опорах, излом у свода,
// дуга воротника, макушка язычка, первый и четвёртый шнурок, наклон.
const DIAGONAL=[
 [-86,43,45,45,-12,-12,-17,-42,-20,-16,-46,3, .31],
 [-93,46,44,46,-14,-10,-15,-40,-21,-16,-50,1,.40],
 [-99,48,53,51,-19,-11,-16,-35,-23,-12,-54,5,.59],
 [-101,48,57,51,-22,-10,-22,-32,-29,-7,-60,7,.81],
 [-101,48,58,51,-24,-10,-25,-31,-31,-5,-62,8,.92],
 [-101,48,58,51,-27,-10,-29,-31,-34,-4,-65,8,1.01],
 [-81,40,38,35,-14,-16,-25,-43,-24,-17,-46,-1,.31],
 [-84,41,46,43,-11,-13,-19,-43,-21,-17,-45,1,.29],
 [-97,47,47,45,-23,-12,-24,-43,-27,-16,-55,2,.37]
];
function diagonal(def,c,add){
 const j=def.v===5?8:def.p;
 const a=Math.atan2(c.ux[1],c.ux[0])/R;
 const [l,h,b,g,m,d,t,u,x1,y1,x4,y4,slant]=DIAGONAL[j];
 const tilt=clamp((c.up-.14)/.57,0,1),reach=j===6;
 const ink=(name,path,f,s='line',w=2.4)=>add(name,path,f,s,w,(x,y)=>rotate([x,y],a));
 const line=(n,pts,f,s='seam',w=1.84,r=.97)=>ink(n,linePath(pts,!!f,r),f,s,w);
 const top=g-22+5*tilt,front=b-15+3*tilt,arch=g-25+2*tilt;
 const pl=b-23-3*tilt,pr=g-25;
 const crest=-22-2*tilt,tip=pt([l,pl],[x4,y4],.45);
 const back=h-13,cut=h*.26;
 const neckY=y1-10-12*tilt;
 const start=move([l,pl])+curve([l,pl-14-13*tilt],[l+6,tip[1]-2-21*tilt],[x4-13,y4-1-18*tilt])+
    curve([x4+5,y4-6-15*tilt],[x1-13,neckY-2],[x1-2,neckY]);
 const heel=curve([back+12,crest+2],[h-3,pr-17],[h-1,pr])+curve([h-1,pr+15],[back+3,g-5],[m,g-6])+curve([l+24,b-4],[l-1,b-5],[l,pl])+' Z';
 if(j>=2&&j<=5){
   const lip=move([x1-1,y1-9])+curve([x1+8,-35],[back-9,-34],[back,crest])+curve([h-5,-16],[back,9],[cut,12])+to([x1-4,y1+12])+' Z';
   ink('Дальний край',lip,'blue');
   line('Подкладка',[[x1+2,y1-8],[cut-13,-26],[back-6,-21],[back-3,-8],[cut+2,1],[x1+9,4]],'1E3560');
 }
 const collar=curve([x1+6,neckY],[x1+6,d],[cut-5,d])+curve([cut+10,d],[back-11,crest-5],[back,crest]);
 ink('Верх',start+collar+heel,'blue');
 line('Кант у щиколотки',[[x1+3,neckY+3],[cut-5,d+1],[cut+9,d-4],[back-4,crest+1],[cut+10,d+1],[cut,d+5],[x1+9,d+2]],'2B64A6',null,0,.7);
 const heelLine=move([h-29,top+1])+curve([h-23,top-16],[h-13,crest+13],[h-5,crest+12])+curve([h-3,crest+16],[h-3,pr-4],[h-2,pr+3])+to([h-17,top+7])+to([h-29,top+1])+' Z';
 ink('Задник',heelLine,'heel','seam',1.8);
 const end=m+24;
 const sw=move([m-13,front])+curve([m-7,front-14],[end-13,arch-17],[end-3,arch-17])+curve([end,arch-17],[end+4,arch-14],[end,arch-12])+curve([end-9,arch-8],[end-13,arch-2],[m,front+4])+' Z';
 ink('Боковая вставка',sw,'panel','seam',1.85);
 const cap=move([l+5+6*tilt,pl-11-18*tilt])+curve([l+15,pl-3],[x4-12,pl-7],[x4+3,pl-8])+curve([x4+16,pl-9],[m-17,pl-5],[m-14,front+2]);
 ink('Накладка на мыске',cap+to([m-34,b-7])+to([l+6,front])+to([l+2,pl])+' Z','397DC5',null);
 ink('Круглый шов мыска',cap,null,'seam',1.8);
 const tw=14.9-1.6*tilt,base=y1-3-7*tilt;
 const tonguePath=move([x1-tw,base+3])+curve([x1-tw,base-7],[t-tw,u+1],[t-3,u])+
   curve([t+11,u-2],[t+tw+2,u+6],[t+tw,u+15])+curve([t+tw-2,u+23],[x1+tw,base+4],[x1+11,base+7])+
   curve([x1+1,base+3],[x1-5,base+4],[x1-tw,base+3])+' Z';
 ink('Язычок',tonguePath,'blue','line',2.24);
 const crease=move([t+4,u+2])+curve([t+13,u+3],[t+tw,u+8],[t+tw-1,u+14])+to([x1+11,base+1])+to([x1+7,base])+curve([t+11,u+11],[t+9,u+6],[t+4,u+2])+' Z';
 ink('Сгиб язычка',crease,'2B67A8',null);
 const sole=move([l,pl])+curve([l+7,front],[x4-23,front+1],[m-22,front])+curve([m-5,front],[m,arch],[m+13,arch])+curve([m+25,arch],[h-13,top+5],[h-1,pr])+curve([h+2,pr+3],[h+3,g-4],[h-3,g-2])+curve([h-18,g+2],[m+21,g-5],[m+9,g-5])+curve([m-1,g-5],[m-5,b-1],[m-17,b-1])+curve([x4-20,b+2],[l-4,b],[l,pl])+' Z';
 if(reach){
   const tiltSole=move([l+1,pl+2])+curve([l-2,45],[l+23,54],[m-17,52])+curve([m+7,50],[h-11,48],[h-4,g-4])+to([m+3,17])+' Z';
   ink('Подошва при выносе',tiltSole,'shadow');
   line('Передняя опора',[[l+12,b-3],[l+23,b+8],[m-12,b+12],[m-6,b+4]],'384E74',null,0);
 }
 ink('Рант',sole,'rubber');
 const shadow=move([m-5,g-3])+curve([m+4,g-16],[h-25,g-10],[h-15,g-10])+curve([h-10,g-10],[h-5,g-11],[h-2,g-13])+curve([h-1,g-9],[h-2,g-5],[h-6,g-4])+curve([h-17,g-1],[m+22,g-7],[m+10,g-7])+curve([m+3,g-7],[m,g-3],[m-5,g-3])+' Z';
 ink('Тень под пяткой',shadow,'shadow',null);
 if(!reach)ink('Край протектора',move([l+14,front-1])+curve([l+16,front+5],[l+13,b-7],[l+18,b-4]),null,'seam',1.72);
 for(let i=3;i>=0;i--){
  const z=i/3,X=blend(x1,x4,z),Y=blend(y1,y4,z);
  const a=slant*(1-.12*z),width=16-2.85*z+1.25*tilt;
  const lace=move([-width,0])+curve([-width,-5.7],[width-1,-6.8],[width,-1])+curve([width+2,6],[9,3.8],[2,3.8])+curve([-6,3.8],[-width+1,6],[-width,0])+' Z';
  ink('Шнуровка · '+(i+1),mappedPath(lace,(x,y)=>[X+x*Math.cos(a)-y*Math.sin(a),Y+x*Math.sin(a)+y*Math.cos(a)]),'lace','seam',1.86);
 }
}

// В задней диагонали пятка закрывает часть верха. Граница протектора
// совпадает с видом снизу, её положение рассчитано до проведения ранта.
const REAR_DIAGONAL=[
 [-81,50,51,48,-12,-12,-25,-40,-18,28],
 [-86,43,47,45,-15,-13,-20,-42,-23,27],
 [-96,43,42,42,-19,-16,-15,-39,-27,22],
 [-103,46,34,37,-22,-17,-17,-34,-31,17],
 [-105,48,31,35,-23,-17,-19,-33,-32,15],
 [-105,49,29,33,-26,-17,-22,-32,-33,13],
 [-81,54,57,51,-12,-5,-34,-36,-12,34],
 [-80,52,54,50,-13,-9,-29,-39,-14,31],
 [-96,49,50,47,-21,-14,-27,-41,-26,23],
 [-57,44,55,49, -7,-10,-18,-38,-14,35]
];
const OUTSOLE='M 48.1 0 C 48.1 -22 38 -30 20 -30 C -6 -30 -9 -27 -36 -36 C -78 -49 -101.5 -34 -101.5 0 C -101.5 34 -81 48 -38 37 C -11 29 -6 29 18 30 C 41 31 48.1 20 48.1 0 Z';
function rearDiagonal(def,c,add){
 const j=def.v===7?8:def.v===8?9:def.p,ang=Math.atan2(c.ux[1],c.ux[0])/R;
 const [l,h,b,g,m,d,t,u,throat,spread]=REAR_DIAGONAL[j];
 const ink=(name,path,f,s='line',w=2.4)=>add(name,path,f,s,w,(x,y)=>rotate([x,y],ang));
 const line=(n,pts,f,s='seam',w=1.84,r=.97)=>ink(n,linePath(pts,!!f,r),f,s,w);
 if(j>=2&&j<=5)return backLift(j,c,ink,add);
 if(j===9)return heelTurn(add);
 const show=0,occlude=false;
 const tip=b-23-show*7,lip=g-22-show*6,neck=t+5;
 const collar=occlude?-15:-21;
 const front=occlude?-35:(j===8?-62:j===6?-63:j===7?-56:j===1?-55:-52);
 const foot=move([l,tip])+curve([l,tip-15],[l+5,3-15*show],[front,0-12*show])+
   curve([front+7,-7],[t-17,collar-5],[t-6,collar-4])+curve([t+2,collar-6],[neck+1,d],[m+10,d])+
   curve([13,d],[16,collar-4],[h-13,collar])+curve([h-3,collar+1],[h-2,collar+9],[h-2,lip])+
   curve([h-2,lip+13],[1,g-7],[m,g-8])+curve([l+22,b-4],[l-3,b-4],[l,tip])+' Z';
 if(j!==9){
   const tongue=move([t-12,-13])+curve([t-13,u+5],[t-10,u],[t-2,u])+curve([t+9,u-1],[t+10,u+6],[t+11,-12])+to([t,-7])+' Z';
   ink('Язычок за кантом',tongue,'blue');
   ink('Сгиб язычка',move([t+2,u+2])+curve([t+10,u+3],[t+10,u+13],[t+8,-21])+to([t+3,-21])+curve([t+6,-30],[t+6,u+6],[t+2,u+2])+' Z','2B67A8',null);
 }
 ink('Верх',foot,'blue');
 const outer=move([neck-5,collar-1])+curve([neck,d+2],[m+6,d+5],[m+12,d+5])+
   curve([18,d+5],[h-25,collar],[h-13,collar+1])+curve([h-23,collar-3],[10,d],[m+9,d])+curve([m+3,d],[neck,d-3],[neck-5,collar-1])+' Z';
 ink('Кант у щиколотки',outer,'2B64A6',null);
 const curveTop=lip-27+show*6,mid=h-spread;
 const counter=move([h-spread*2,lip+2])+curve([h-spread*2,curveTop+16],[mid-18,curveTop],[mid-1,curveTop])+
   curve([mid+18,curveTop],[h-3,curveTop+8],[h-2,lip+1])+curve([h-9,lip+9],[h-spread*2+9,lip+7],[h-spread*2,lip+2])+' Z';
 ink('Накладка на пятке',counter,'3377BC','seam',1.8);
 const bx=Math.min(m+8,h-spread*2-5),Y=lip-22+show*4;
 if(!occlude){
   ink('Боковая вставка',move([bx-29,lip+10])+curve([bx-25,lip-5],[bx-13,Y+4],[bx-2,Y])+curve([bx+1,Y-1],[bx+3,Y+3],[bx,Y+6])+curve([bx-8,Y+12],[bx-13,lip-4],[bx-16,lip+8])+' Z','panel','seam',1.83);
   ink('Шов мыска',move([l+5,tip-10])+curve([l+13,tip-9],[l+28,tip-10],[bx-27,lip+8]),null,'seam',1.75);
   for(let q=3;q>=0;q--){
     const z=q/3,X=blend(t-4,front+6,z),Y=blend(collar-4,-2,z);
     const span=8+1.6*z+2.5*(j===8?1:0);
     const lace=move([X-span,Y-3])+curve([X-span+2,Y-9],[X+7,Y],[X+span,Y+5])+
       curve([X+span,Y+11],[X+span-4,Y+10],[X,Y+5])+curve([X-6,Y+2],[X-span-2,Y],[X-span,Y-3])+' Z';
     ink('Шнуровка · '+(q+1),lace,'lace','seam',1.7);
   }
 }
 const top=b-16-9*show,bridge=g-23-8*show;
 const rear=move([l,tip])+curve([l+5,top],[m-31,top+3],[m-17,top-2])+
    curve([m-1,top-6],[m-3,bridge],[m+11,bridge])+curve([m+26,bridge],[h-16,lip+5],[h-2,lip-3])+
    curve([h+1,lip+2],[h+3,g-4],[h-5,g-2])+curve([h-20,g+1],[m+23,g-2],[m+9,g-5])+
    curve([m-2,g-8],[m-8,b],[m-24,b])+curve([l+12,b],[l-3,b+1],[l,tip])+' Z';
 ink('Рант',rear,'rubber');
 {
   line('Тень под пяткой',[[m+1,g-7],[m+12,g-12],[h-18,g-11],[h-2,g-13],[h-6,g-4],[h-23,g-4],[m+12,g-7]],'shadow',null);
   ink('Край протектора',move([l+10,top-1])+curve([l+13,top+6],[l+10,b-11],[l+14,b-4]),null,'seam',1.8);
 }
}
function backLift(j,c,ink,add){
 // Границы боковины в системе подошвы. Левый и правый края
 // встречаются с передним и задним скруглением протектора.
 const [toe,heel,edge,sole,belt,cap,high]=[
  [-97,34,29,50,12,-16,-41],
  [-105,33,24,44,-2,-18,-35],
  [-106,35,24,42,-5,-22,-33],
  [-106,39,24,39,-7,-24,-31]
 ][j-2];
 const start=toe+5,end=heel+8,ty=belt-18,neck=cap+6;
 const tongue=move([cap-16,-20])+curve([cap-13,high+3],[cap-8,high],[cap,high])+curve([cap+11,high],[cap+11,-27],[cap+14,-17])+to([cap-16,-13])+' Z';
 ink('Язычок',tongue,'blue');
 const upper=move([start,belt+6])+curve([start,ty+3],[toe+13,ty],[toe+30,ty-1])+
    curve([toe+44,ty-2],[cap-25,-32],[cap-9,-28])+curve([cap+2,-25],[cap+9,-17],[5,-17])+
    curve([17,-17],[22,-25],[end-9,-20])+curve([end+2,-15],[end,4],[end-1,belt+17])+
    to([heel-8,sole-1])+to([toe+14,edge+3])+to([start,belt+6])+' Z';
 ink('Верх',upper,'blue');
 const trim=move([cap-7,-27])+curve([cap+7,-23],[cap+6,-17],[5,-17])+curve([16,-17],[20,-24],[end-10,-20])+
   curve([end-23,-20],[17,-12],[4,-12])+curve([cap+9,-12],[cap+2,-23],[cap-7,-27])+' Z';
 ink('Кант у щиколотки',trim,'2B64A6',null);
 const patch=move([end-34,belt+9])+curve([end-31,-7],[end-13,-15],[end-3,-8])+curve([end,1],[end-1,9],[end-2,belt+16])+to([end-24,belt+21])+' Z';
 ink('Накладка на пятке',patch,'heel','seam',1.8);
 const inlay=move([-49,belt+3])+curve([-39,belt-10],[-24,belt-13],[-15,belt-12])+curve([-11,belt-12],[-12,belt-9],[-15,belt-8])+curve([-23,belt-5],[-31,belt-2],[-38,belt+6])+' Z';
 ink('Боковая вставка',inlay,'panel','seam',1.79);
 ink('Шов мыска',move([start+4,belt-9])+curve([start+13,belt-5],[-64,belt-12],[-55,belt+3]),null,'seam',1.74);
 const y1=-25,y2=ty;
 for(let q=3;q>=0;q--){
   const z=q/3,X=blend(cap-10,toe+38,z),Y=blend(y1,y2,z)-2*Math.sin(Math.PI*z);
   ink('Шнуровка · '+(q+1),move([X-4,Y])+curve([X-7,Y-6],[X,Y-8],[X+6,Y-1])+curve([X+13,Y+7],[X+7,Y+10],[X+2,Y+6])+to([X-4,Y])+' Z','lace','seam',1.75);
 }
 const rim=move([start,belt-3])+curve([start+13,belt+3],[-59,belt-2],[-42,belt+2])+
   curve([-22,belt+6],[5,belt],[end-1,belt+14])+curve([end+2,belt+27],[heel+3,sole-5],[heel-2,sole])+
   curve([heel-20,sole-5],[-57,edge+9],[toe,edge+1])+curve([toe,edge-11],[start-4,belt+3],[start,belt-3])+' Z';
 ink('Рант',rim,'rubber');
 add('Ободок протектора',OUTSOLE,'heel','line',2.4,(x,z)=>c.project(x,0,z));
 soleView(c,add);
}

function heelTurn(add){
 const B=(name,d,f,s='line',w=2.4)=>add(name,d,f,s,w);
 B('Язычок за кантом','M -28 -14 C -24 -20 -21 -34 -13 -34 C -3 -34 0 -29 1 -21 L 0 -9 Z','heel');
 B('Верх','M -61 14 C -61 3 -55 -2 -43 -5 C -34 -8 -33 -14 -24 -18 C -16 -22 -12 -16 -7 -12 C 3 -5 11 -15 19 -12 C 27 -10 28 -21 33 -14 C 37 -9 36 11 36 32 C 33 40 14 42 3 39 L -29 31 C -49 29 -61 27 -61 14 Z','blue');
 B('Кант у щиколотки','M -23 -17 C -17 -19 -12 -14 -6 -11 C 8 -5 9 -15 18 -12 C 27 -9 29 -20 32 -14 C 30 -9 23 -4 17 -6 C 7 -9 4 -2 -7 -6 C -14 -8 -16 -14 -23 -17 Z','24548F',null);
 B('Дуга мыска','M -57 4 C -52 5 -40 6 -37 18',null,'seam',1.8);
 B('Боковая вставка','M -41 21 C -38 11 -29 1 -21 0 C -18 0 -16 3 -20 6 C -26 10 -30 16 -30 23 Z','panel','seam',1.8);
 B('Накладка на пятке','M -19 29 C -13 8 2 -1 19 3 C 31 6 36 17 35 33 C 27 42 -3 39 -19 29 Z','3377BC','seam',1.82);
 B('Рант','M -61 13 C -54 19 -40 16 -29 20 C -22 22 -21 26 -13 29 C -3 33 26 35 36 29 C 38 38 39 48 32 50 C 26 52 4 51 -11 48 C -20 46 -20 41 -27 39 C -43 34 -65 41 -61 13 Z','rubber');
 B('Тень под пяткой','M -15 44 C -5 36 22 40 27 49 C 18 50 -3 49 -15 44 Z','shadow',null);
 B('Край протектора','M -52 17 C -53 24 -52 30 -49 34',null,'seam',1.7);
}

// Работа с документом
const TITLE='Эмиль · Кроссовки',SET_NAME='Эмиль / Кроссовки',GUIDE='Эмиль · Поворот кроссовка';
const RELAUNCH={sneakers:'Выбрать кроссовки Эмиля'};
const REG={family:'Inter',style:'Regular'},BOLD={family:'Inter',style:'Semi Bold'};
const W=2320,H=1900,GW=1440,GH=1170;
const X0=224,Y0=192,DX=256,DY=261;
const ROW=[0,1,2,4,3];
const COL=[6,7,0,1,2,3,4,5];
const EXTRA=[41,40,44,42,43,45,46,47];
const EXTRATEXT=['22,5°','67,5°','Изнутри','112,5°','157,5°','Сверху','Снизу','На носке'];
const SHOE_NAMES=['Правый кроссовок','Левый кроссовок'];
const LEG_NAMES=['Правая нога','Левая нога'];
const SHEET_ID='shoeKey';
const NEAR='1C2743',SLATE='425C7C',RULE='DFE5ED',DARK='22344F';
const key=n=>n.getPluginData(SHEET_ID);
function tag(n,value){n.setPluginData(SHEET_ID,value);return n;}
function pos(n,x,y){n.x=Math.round(x);n.y=Math.round(y);return n;}
function readyFonts(){return Promise.all([figma.loadFontAsync(REG),figma.loadFontAsync(BOLD)]);}
function rect(owner,x,y,w,h=1,color=RULE,title='Разделитель'){
 const n=figma.createRectangle();owner.appendChild(n);n.name=title;n.fills=[paint(color)];n.resize(w,h);pos(n,x,y);n.locked=true;return n;
}
function textAt(owner,s,x,y,size,bold=false,color=NEAR,align='left'){
 const n=figma.createText();owner.appendChild(n);n.name=s;n.fontName=bold?BOLD:REG;n.fontSize=size;n.fills=[paint(color)];
 n.characters=s;pos(n,align==='center'?x-n.width/2:align==='right'?x-n.width:x,y);
 n.locked=true;return n;
}
function title(owner,name,note){
 rect(owner,42,38,8,42,'FF8116','Акцент');
 textAt(owner,'Эмиль  /  '+name,68,34,35,true);
 textAt(owner,note,owner.width-44,48,18,false,SLATE,'right');
 rect(owner,42,112,owner.width-84);
}
function board(name,x,y,w,h){
 const frame=figma.createFrame();frame.name=name;frame.resize(w,h);
 frame.fills=[paint('FFFFFF')];pos(frame,x,y);frame.clipsContent=false;
 frame.setRelaunchData(RELAUNCH);return frame;
}
function layout(i){
 const p=PROJECTIONS[i];
 const row=p.v<5?ROW.indexOf(p.v):5,col=p.v<5?COL.indexOf(p.p):EXTRA.indexOf(i);
 return [col*DX+8,row*DY+4];
}
function drawPiece(owner,i){
 shoe(i,(name,d,f,s,w)=>{
  const v=figma.createVector();
  owner.appendChild(v);v.name=name;v.x=0;v.y=0;
  try{v.vectorPaths=[{windingRule:'NONZERO',data:mappedPath(d,(x,y)=>[A+x,A+y])}];}
  catch(e){throw Error(variant(i)+' / '+name+' / '+String(e));}
  v.fills=f?[paint(f)]:[];v.strokes=s?[paint(s)]:[];
  if(s){v.strokeWeight=w;v.strokeAlign='CENTER';v.strokeJoin='ROUND';v.strokeCap='ROUND';}
  v.constraints={horizontal:'SCALE',vertical:'SCALE'};
  assert(v.x>=1&&v.y>=1&&v.x+v.width<=SIDE-1&&v.y+v.height<=SIDE-1,'Край рисунка '+i+' / '+name);
 });
}
function prepare(n,i){
 const def=PROJECTIONS[i];tag(n,'angle:'+i);
 n.name=variant(i);n.resizeWithoutConstraints(SIDE,SIDE);
 n.fills=[];n.strokes=[];n.clipsContent=false;
 n.description=VIEWS[def.v]+(def.v<5?' · '+PHASES[def.p]:'')+'. Центр рамки совпадает с щиколоткой. Размер 240 × 240.'+
   (backEdge(i,'Дальний край')?' Отключи «Дальний край», если штанина уходит за язычок.':'');
}
function placeSet(lib){
 const {main,set,items}=lib;
 set.name=SET_NAME;set.layoutMode='NONE';set.fills=[];set.strokes=[];set.clipsContent=false;
 set.resizeWithoutConstraints(DX*8,DY*6);pos(set,X0,Y0);tag(set,'set');
 for(const [i,n] of items.entries())pos(n,...layout(i));
 lib.edge=set.addComponentProperty('Дальний край','BOOLEAN',true);
 set.setPluginData('edge',lib.edge);
 for(const [i,n] of items.entries()){
   for(const v of n.children)if(backEdge(i,v.name))v.componentPropertyReferences={visible:lib.edge};
 }
 title(main,'Кроссовки','48 вариантов     •     Щиколотка в центре     •     240 × 240 px');
 textAt(main,'Ракурс',44,141,20,true,SLATE);
 for(let c=0;c<8;c++){
  const x=X0+(c+.5)*DX;
  textAt(main,PHASES[COL[c]],x,141,20,true,SLATE,'center');
  textAt(main,EXTRATEXT[c],x,Y0+5*DY+240,18,true,SLATE,'center');
 }
 for(let r=0;r<6;r++){
  const y=Y0+r*DY;
  if(r)rect(main,42,y-8,W-84);
  textAt(main,r===5?'Ещё ракурсы':VIEWS[ROW[r]],44,y+105,22,true);
 }
 rect(main,42,H-113,W-84);
 textAt(main,'Как поменять позу',44,H-75,20,true);
 textAt(main,'Выбери экземпляр на листе поворота и смени ракурс или фазу. Если видна подкладка под манжетой, отключи «Дальний край».',300,H-74,18,false,SLATE);
 tag(main,'main');main.setRelaunchData(RELAUNCH);
}

// Сначала показываем поворот у пола в одном масштабе, затем три
// прямоугольные проекции по общему размеру. Все рисунки — экземпляры.
const EXAMPLES=[
 [16,'Спереди',-1],[41,'22,5°'],[8,'Три четверти'],[40,'67,5°'],[0,'Профиль'],
 [44,'Изнутри'],[42,'112,5°'],[32,'Сзади ¾'],[43,'157,5°'],[24,'Сзади',-1],
 [0,'Профиль'],[45,'Сверху',1,90],[46,'Снизу',1,90],[47,'На носке'],[14,'Вынос']
];
function guides(g){
 title(g,'Поворот кроссовка','9 направлений     •     Масштаб 100%');
 textAt(g,'От носка к профилю',44,141,21,true);
 textAt(g,'От профиля к пятке',44,435,21,true);
 rect(g,42,405,1356);
 rect(g,42,700,1356);
 textAt(g,'Длина по контуру   ·   152 px',44,728,21,true);
 textAt(g,'Для новых поз',856,728,21,true);
 rect(g,855,775,1,242);
 rect(g,42,1050,1356);
 textAt(g,'В новый кадр',44,1092,20,true);
 textAt(g,'Скопируй кроссовок. Меняй «Ракурс» и «Фазу» в Design. Центр рамки остаётся на щиколотке.',240,1094,18,false,SLATE);
}
function inkBox(n){
 const rects=n.children.filter(v=>v.visible&&v.type==='VECTOR').map(v=>v.absoluteRenderBounds).filter(Boolean);
 assert(rects.length>0,'Пустой рисунок '+n.name);
 const x=Math.min(...rects.map(r=>r.x)),y=Math.min(...rects.map(r=>r.y));
 return {x,y,width:Math.max(...rects.map(r=>r.x+r.width))-x,height:Math.max(...rects.map(r=>r.y+r.height))-y};
}
function rowExample(lib,i){
 const {guide:g,items}=lib,[index,title,mirror=1,angle=0]=EXAMPLES[i];
 const row=Math.floor(i/5),col=i%5,cx=Math.round(42+(col+.5)*271.2);
 const floor=row===0?329:row===1?623:946;
 const n=items[index].createInstance();g.appendChild(n);tag(n,'sample:'+i);
 const u=angle*R,a=Math.cos(u)*mirror,b=Math.sin(u)*mirror,c=-Math.sin(u),d=Math.cos(u);
 n.name='Кроссовок · '+title;n.relativeTransform=[[a,c,cx-A*(a+c)],[b,d,floor-52-A*(b+d)]];
 const ink=inkBox(n),origin=g.absoluteBoundingBox;
 assert(ink,'Нет рисунка в примере '+i);
 const t=n.relativeTransform.map(r=>r.slice());
 t[0][2]+=cx-(ink.x-origin.x+ink.width/2);
 t[1][2]+=floor-(ink.y-origin.y+ink.height);
 n.relativeTransform=t;
 if(row<2){
  rect(g,cx-98,floor+1,196,1,'CBD7E7','Линия опоры');
  textAt(g,title,cx,floor+23,18,true,SLATE,'center');
 }else{
  if(col<3){
   rect(g,cx-76,floor+15,152,1,'7F93AF','Длина кроссовка');
   for(const side of [-76,76])rect(g,cx+side,floor+9,1,13,'7F93AF','Риска');
  }
  textAt(g,title,cx,floor+37,18,true,SLATE,'center');
 }
 return n;
}
function makeGuide(lib,xy){
 const guide=lib.guide=tag(board(GUIDE,xy[0],xy[1],GW,GH),'guide');guides(guide);
 lib.samples=EXAMPLES.map((_,i)=>rowExample(lib,i));
}
function locate(w,h,startX,startY,ignore){
 let x=Math.round(startX),y=Math.round(startY);
 const nodes=figma.currentPage.children.filter(n=>!ignore||n.id!==ignore);
 for(let i=0;i<=nodes.length;i++){
  const t=nodes.find(n=>x<n.x+n.width+25&&x+w>n.x-25&&y<n.y+n.height+25&&y+h>n.y-25);
  if(!t)return [x,y];
  x=Math.ceil(t.x+t.width+160);
 }
 throw Error('Нужно свободное место для набора.');
}
function readKit(){
 const page=figma.currentPage;
 const main=page.children.find(n=>n.type==='FRAME'&&key(n)==='main');
 if(!main)return null;
 const set=main.children.find(n=>n.type==='COMPONENT_SET'&&key(n)==='set');
 const guide=page.children.find(n=>n.type==='FRAME'&&key(n)==='guide');
 assert(set&&guide,'Не найден набор или лист поворота.');
 const items=PROJECTIONS.map((p,i)=>set.children.find(n=>n.type==='COMPONENT'&&key(n)==='angle:'+i));
 const samples=EXAMPLES.map((e,i)=>guide.children.find(n=>n.type==='INSTANCE'&&key(n)==='sample:'+i));
 assert(items.every(Boolean)&&samples.every(Boolean),'Не найдены все ракурсы. Проверьте набор.');
 return {main,set,guide,items,samples,edge:set.getPluginData('edge')};
}
function focus(n,area=n){
 figma.currentPage.selection=[n];figma.viewport.scrollAndZoomIntoView([area]);
}
async function createKit(){
 assert(!readKit()&&!figma.currentPage.children.some(n=>n.name===TITLE||n.name===GUIDE),'На этой странице уже есть набор Эмиля.');
 await readyFonts();
 const center=figma.viewport.center,p=locate(W,H,center.x-W/2,center.y-H/2);
 const main=board(TITLE,p[0],p[1],W,H);
 const lib={main};
 try{
  lib.items=PROJECTIONS.map((_,i)=>{
   const n=figma.createComponent();main.appendChild(n);prepare(n,i);drawPiece(n,i);
   const coords=layout(i);pos(n,coords[0]+X0,coords[1]+Y0);return n;
  });
  lib.set=figma.combineAsVariants(lib.items,main);
  placeSet(lib);makeGuide(lib,locate(GW,GH,p[0]+W+160,p[1]));
  return lib;
 }catch(e){
  if(lib.guide&&!lib.guide.removed)lib.guide.remove();
  if(!main.removed)main.remove();
  throw e;
 }
}

function readMotion(){
 const jobs=[],sheets=[],frames=[];
 const page=figma.currentPage;
 if(!page.children.some(n=>n.id===SHEETS[0][1]&&n.name===SHEETS[0][0]))return null;
 for(let s=0;s<8;s++){
  const [stem,id]=SHEETS[s],w=s<4?740:556;
  const sheet=page.children.find(n=>n.id===id&&n.name===stem&&n.type==='FRAME');
  assert(sheet&&sheet.width===w*4&&sheet.height===1984,'Проверьте исходный лист '+stem+'.');
  const cells=sheet.children.filter(n=>n.type==='FRAME');
  assert(cells.length===8,'На листе '+stem+' нужно 8 поз.');
  sheets.push(sheet);
  for(let f=0;f<8;f++){
   const frame=cells[f],name=stem+'-0'+(f+1);
   const group=frame.children.find(n=>n.type==='GROUP'&&n.name==='Эмиль · 0'+(f+1));
   assert(group&&frame.name===name&&frame.width===w&&frame.height===992&&
    Math.abs(frame.x-f%4*w)<.2&&Math.abs(frame.y-Math.floor(f/4)*992)<.2,'Изменён кадр '+name+'.');
   frames.push(frame);
   const layers=group.children;
   for(let k=0;k<2;k++){
    const token='motion:'+s+':'+f+':'+k;
    const matches=layers.filter(n=>n.type==='INSTANCE'&&key(n)===token);
    assert(matches.length<=1,'Две копии в '+name);
    jobs.push({sheet,frame,group,token,n:matches[0],s,f,k,name:SHOE_NAMES[k],label:name+' / '+SHOE_NAMES[k],def:geometry(s,f,k)});
   }
  }
 }
 return {sheets,frames,jobs,linked:jobs.filter(job=>job.n).length};
}
function settings(lib,n,def){
 const index=def.index;
 if(backEdge(index,'Дальний край')){
   const o={};o[lib.edge]=!def.worn;n.setProperties(o);
 }
 if(def.far){
  const original=lib.items[index].children;
  for(const [j,v] of n.children.entries()){
    if(v.type!=='VECTOR')continue;
    const fills=original[j].fills;
    if(fills.length===1&&fills[0].type==='SOLID'){
      const c=fills[0].color;
      v.fills=[{type:'SOLID',color:{r:c.r*.9,g:c.g*.9,b:c.b*.92}}];
    }
  }
 }
}
function targetCenter(n,owner){
 const a=n.absoluteTransform,b=owner.absoluteBoundingBox;
 return [a[0][0]*n.width/2+a[0][1]*n.height/2+a[0][2]-b.x,a[1][0]*n.width/2+a[1][1]*n.height/2+a[1][2]-b.y];
}
function sizeOK(n,s=1){
 const t=n.relativeTransform;
 return Math.abs(n.width-SIDE*s)<.03&&Math.abs(n.height-SIDE*s)<.03&&
   Math.abs(Math.hypot(t[0][0],t[1][0])-1)<.0002&&Math.abs(Math.hypot(t[0][1],t[1][1])-1)<.0002&&
   Math.abs(t[0][0]*t[0][1]+t[1][0]*t[1][1])<.0002;
}
function verifyPlacement(job,strict=true){
 const {frame,n,def,label}=job;
 assert(n&&n.parent.id===job.group.id&&n.visible,'Не виден слой '+label);
 assert(sizeOK(n),'Изменены пропорции «'+label+'». Используйте 240 × 240.');
 const [x,y]=targetCenter(n,frame);
 const error=Math.hypot(x-def.x,y-def.y);
 if(strict)assert(error<.08,'Проверьте щиколотку в '+label+' · '+rnd(error)+' px');
 const r=inkBox(n),b=frame.absoluteBoundingBox;
 assert(r.x>b.x+.05&&r.x+r.width<b.x+b.width-.05&&r.y>b.y+520&&r.y+r.height<b.y+b.height-.05,
  'Проверьте границы обуви в '+label);
 return error;
}
async function sourceIndex(lib,n){
 const master=await n.getMainComponentAsync();
 return master?lib.items.findIndex(m=>m.id===master.id):-1;
}
async function auditMotion(lib,m,strict){
 assert(m&&m.linked===128,'В кадрах нужны 128 экземпляров.');
 let max=0;
 for(const job of m.jobs){
   const index=await sourceIndex(lib,job.n);
   assert(index>=0,'Потеряна связь «'+job.label+'».');
   if(strict)assert(index===job.def.index,'Изменён ракурс или фаза «'+job.label+'».');
   const error=verifyPlacement(job,strict);
   max=Math.max(max,error);
   if(strict&&backEdge(index,'Дальний край')){
     assert(job.n.children.filter(v=>backEdge(index,v.name)).every(v=>v.visible===!job.def.worn),'Проверьте кант '+job.label);
   }
 }
 return '64 кадра · 128 кроссовок · Масштаб 100%. Максимальный сдвиг '+String(rnd(max)).replace('.',',')+' px.';
}
async function auditKit(lib,trial=false){
 const {items,samples,set}=lib;
 assert(items.length===48&&samples.length===15,'Проверьте комплект.');
 const dims=[];
 for(let i=0;i<items.length;i++){
   const n=items[i];
   assert(n.parent.id===set.id&&n.name===variant(i)&&sizeOK(n),'Проверьте размер и название '+variant(i));
   const b=n.absoluteBoundingBox,r=inkBox(n);
   assert(r.x>b.x+.5&&r.y>b.y+.5&&r.x+r.width<b.x+SIDE-.5&&r.y+r.height<b.y+SIDE-.5,'Контур за краем '+variant(i));
   dims.push(r);
 }
 const lengths=[dims[0].width,dims[44].width,dims[45].height,dims[46].height];
 assert(lengths.every(v=>Math.abs(v-152)<1.1),'Проверьте длину профиля, верха и подошвы. '+lengths.map(rnd).join(' / '));
 for(const [i,n] of samples.entries()){
   assert(sizeOK(n)&&await sourceIndex(lib,n)>=0,'Проверьте пример '+(i+1));
 }
 if(trial)await trialSwaps(lib);
 const values=lengths.map(v=>String(Math.round(v*10)/10).replace('.',','));
 return '48 вариантов · '+(trial?'96 переключений · ':'')+'Длина '+(new Set(values).size===1?values[0]:values.join(' / '))+' px.';
}
async function trialSwaps(lib){
 const scratch=figma.createFrame();
 try{
  scratch.name='Проверка опорной точки';scratch.resize(580,580);scratch.fills=[];pos(scratch,...locate(580,580,lib.main.x+W+160,lib.main.y));
  const n=lib.items[0].createInstance();scratch.appendChild(n);
  let count=0;
  for(const sign of [1,-1]){
   const co=.8,si=.6;
   n.relativeTransform=[[sign*co,-si,270],[sign*si,co,125]];
   const origin=targetCenter(n,scratch),start=n.relativeTransform;
   for(const [i,d] of PROJECTIONS.entries()){
     n.setProperties({'Ракурс':VIEWS[d.v],'Фаза':PHASES[d.p]});
     const center=targetCenter(n,scratch);
     const sameAxes=n.relativeTransform.every((r,j)=>r.slice(0,2).every((v,k)=>Math.abs(v-start[j][k])<.0002));
     assert(sizeOK(n)&&sameAxes&&Math.hypot(center[0]-origin[0],center[1]-origin[1])<.06&&await sourceIndex(lib,n)===i,
      'Смещение при смене '+variant(i));
     count++;
   }
  }
  assert(count===96,'Пройдены не все проекции.');
 }finally{if(!scratch.removed)scratch.remove();}
}

function motionFrame(m,k){
 for(let n=figma.currentPage.selection[0];n&&n.type!=='PAGE';n=n.parent){
  const job=m.jobs.find(j=>j.frame.id===n.id&&j.k===k);
  if(job)return job;
 }
 return m.jobs.find(j=>j.s===1&&j.f===0&&j.k===k);
}
function palette(){
 const paths=PROJECTIONS.map((p,i)=>{
  const layers=[];
  shoe(i,(name,d,f,s,w)=>layers.push([d,inks[f]||f,inks[s]||s,w,backEdge(i,name)]));
  return layers;
 });
 const views=VIEWS.slice();
 for(const i of [5,6,7,8]){
   const angle=90-YAW[i];
   views[i]+=' · '+String(angle).replace('.',',')+'°';
 }
 return {views,phases:PHASES,projections:PROJECTIONS,paths};
}
function insertShoe(lib,msg){
 const selected=figma.currentPage.selection;
 const target=selected.length===1?selected[0]:null;
 assert(!selected.length||target&&target.type==='FRAME','Сними выделение или выбери один фрейм.');
 if(target){
  for(let n=target;n&&n.type!=='PAGE';n=n.parent){
   assert(!n.locked&&!['COMPONENT','COMPONENT_SET','INSTANCE'].includes(n.type)&&n.id!==lib.guide.id&&n.id!==lib.main.id&&
    !SHEETS.some(s=>s[1]===n.id),'Выбери свободный рабочий фрейм.');
  }
  assert(target.layoutMode==='NONE','Нужен фрейм без Auto layout.');
 }
 const index=msg.index,master=lib.items[index];
 assert(master,'Выбери ракурс и фазу.');
 let xy;
 if(target)xy=[target.width/2,target.height/2];
 else{
   const c=figma.viewport.center,p=locate(SIDE,SIDE,c.x-A,c.y-A);
   xy=[p[0]+A,p[1]+A];
 }
 const n=master.createInstance();
 try{
  if(target)target.appendChild(n);
  const sign=msg.mirror?-1:1;
  n.name='Кроссовок · '+VIEWS[PROJECTIONS[index].v];
  n.relativeTransform=[[sign,0,xy[0]-sign*A],[0,1,xy[1]-A]];
  settings(lib,n,{index,far:msg.far,worn:msg.worn});
  n.setRelaunchData(RELAUNCH);
  focus(n,target||n);
 }catch(e){if(!n.removed)n.remove();throw e;}
}
function currentState(lib,m){
 return {available:!!lib,legacy:!lib&&figma.currentPage.children.some(n=>n.name===TITLE),linked:m?m.linked:0,
   turn:lib?lib.guide.id:'',set:lib?lib.set.id:'',main:lib?lib.main.id:''};
}
function summary(lib,m){
 if(lib)return m&&m.linked===128?'На листах бега и ходьбы стоят 128 экземпляров.':'Набор готов. Выбери пример на листе поворота.';
 return figma.currentPage.children.some(n=>n.name===TITLE)?'На странице есть прежняя библиотека. Создай новый набор на отдельной странице.':'Создай набор на этой странице. Все рисунки останутся векторами.';
}
function progress(note){figma.ui.postMessage({type:'progress',note});}
async function collect(lib,m){
 const files=[];
 const png=(value=1)=>({format:'PNG',constraint:{type:'SCALE',value},useAbsoluteBounds:true});
 const svg={format:'SVG',svgIdAttribute:true,useAbsoluteBounds:true};
 async function one(name,n,options){
  const bytes=await n.exportAsync(options);
  assert(bytes.length>100,'Пустой экспорт '+name);files.push({name,bytes});
 }
 await auditKit(lib);
 if(m)await auditMotion(lib,m,false);
 await one('boards/turn.png',lib.guide,png());
 await one('boards/variants.png',lib.main,png());
 for(const [i,n] of lib.items.entries()){
  if(i%4===0)progress('Готовлю проекции · '+(i+1)+' из 48');
  const id=PROJECTIONS[i].id;
  await one('svg/'+id+'.svg',n,svg);
  await one('png/'+id+'.png',n,png(4));
 }
 if(m)for(const sheet of m.sheets){
  progress('Экспортирую '+sheet.name);
  await one('motion/'+sheet.name+'.png',sheet,png());
  await one('motion/'+sheet.name+'.svg',sheet,svg);
 }
 return files;
}
figma.showUI(__html__,{width:412,height:574,title:TITLE,themeColors:true});
let busy=false;
figma.ui.onmessage=async msg=>{
 if(busy)return;
 busy=true;
 try{
  let lib=readKit(),m=readMotion(),note,files;
  if(msg.type==='init')figma.ui.postMessage({type:'palette',data:palette()});
  if(msg.type==='create'){
   assert(!lib,'Набор уже есть.');
   progress('Рисую 48 вариантов…');lib=await createKit();
   await auditKit(lib);focus(lib.samples[2],lib.guide);figma.commitUndo();
  }else if(msg.type!=='init'&&msg.type!=='refresh'){
   assert(lib,'Сначала создай набор на странице.');
   switch(msg.type){
    case 'turn':
     focus(lib.samples[2],lib.guide);
     note='Выбери кроссовок и поменяй ракурс или фазу в Design.';break;
    case 'variants':
     focus(lib.set,lib.main);note='Здесь хранятся оригиналы. Для новой позы скопируй экземпляр с листа поворота.';break;
    case 'left': case 'right':{
     assert(m&&m.linked===128,'Нужны листы бега и ходьбы.');
     const job=motionFrame(m,msg.type==='left'?1:0);focus(job.n,job.frame);note=job.label+'. Меняй ракурс в Design или скопируй экземпляр.';break;
    }
    case 'insert':
     insertShoe(lib,msg);figma.commitUndo();note='Кроссовок вставлен. Совмести центр рамки со щиколоткой.';break;
    case 'audit':
     progress('Проверяю 96 переключений…');
     note=await auditKit(lib,true);
     if(m)note+=' '+await auditMotion(lib,m,true);
     else note+=' Центр и поворот сохранены.';
     break;
    case 'download':
     progress('Проверяю размер и привязки…');files=await collect(lib,m);note='Архив с кроссовками готов к сохранению.';break;
    default:throw Error('Неизвестная команда.');
   }
  }
  figma.ui.postMessage({type:'ready',state:currentState(lib,m),note:note||summary(lib,m),files});
 }catch(e){figma.ui.postMessage({type:'error',note:String(e).replace(/^Error: /,'')});}
 finally{busy=false;}
};
