// Положение 02 — каноническая левая рука. Привязку к ладони и разворот
// всей сцены выполняет внешний контроллер. Здесь поворачивается сама вещь.
const USP_NAMES=[
 'Рыцарский меч','Сабля','Светящийся клинок','Деревянный меч',
 'Баскетбольный мяч','Футбольный мяч','Волейбольный мяч','Теннисный мяч',
 'Теннисная ракетка','Бейсбольная бита'
];
const USP_YAW=[-42,0,46,87,134,180,224,271,-67,113,-20,-64,111,156,-34,-48,130,142];
const USP_INK='#201E27';
function uspView(view){
 const v=Number.isInteger(view)&&view>=1&&view<=18?view:2;
 const yaw=USP_YAW[v-1]*Math.PI/180,dx=Math.sin(yaw),front=Math.cos(yaw);
 const tilt=({9:1,10:-1,15:.47,16:-.47,17:.47,18:-.47})[v]||0;
 return {v,yaw,dx,front,tilt,sign:front<0?-1:1,width:Math.abs(front),near:front>=0}
}
function uspPlane(target,src,A,rim=.24){
 const k=A.sign*(rim+(1-rim)*A.width);
 target.paths.push(...ilMapLayer(src,([x,y])=>[x*k,y+x*A.tilt*.07]).paths)
}
function uspGrip(B,A,opt={}){
 const x=opt.size||12,h=opt.top||55,b=opt.bottom||55,ink=opt.ink||USP_INK;
 const base=opt.color||'#483435',shade=opt.dark||'#30232A',tape=opt.tape||'#8C6250';
 const band=opt.band||11;
 ilP(B,'Рукоять','M '+(-x)+' '+(-h)+' L '+x+' '+(-h)+' Q '+(x-1.6)+' 0 '+(x+.5)+' '+b+' L '+(-x-.5)+' '+b+' Q '+(-x+1.6)+' 0 '+(-x)+' '+(-h)+' Z',base,ink,2.4);
 ilSolid(B,'Край рукояти','M '+(x-5)+' '+(1-h)+' Q '+(x-8)+' 0 '+(x-5.8)+' '+(b-1)+' L '+(x-.6)+' '+(b-1)+' Q '+(x-2.6)+' 0 '+(x-1.1)+' '+(1-h)+' Z',shade);
 let marks='',seams='';
 for(let i=0,y=-h+4+((A.yaw+Math.PI)/(2*Math.PI)%1)*band;y<b-10;i++,y+=band){
  const slope=A.sign*(opt.cross&&i%2?-1:1)*6.8;
  const start=y+(slope<0?6.8:0),end=start+slope;
  seams+=ilD('M',-x+.6,start,'Q',0,start+slope*.5+3,x-.6,end)+' ';
  marks+=ilD('M',-x+2.3,start-1,'Q',-x*.43,start+slope*.22+1,-1,start+slope*.45+.4)+' '
 }
 ilLine(B,'Стыки обмотки',seams,1.66,shade);
 ilLine(B,'Свет на обмотке',marks,1.45,tape)
}
function uspRing(B,y,w,h,body,shade,light,ink=USP_INK){
 const p=ilLayer('ring','Кольцо');
 ilP(p,'Кольцо','M '+(-w)+' 0 Q 0 -3 '+w+' 0 L '+w+' '+h+' Q 0 '+(h+3)+' '+(-w)+' '+h+' Z',body,ink,2.05);
 ilSolid(p,'Патина','M '+(w*.46)+' 0.5 L '+(w-1.1)+' 0.8 L '+(w-1.15)+' '+(h-.5)+' L '+(w*.4)+' '+h+' Z',shade);
 ilLine(p,'Свет на кольце','M '+(-w+3)+' 1.7 L '+(-w*.26)+' 0.8',1.64,light);
 B.paths.push(...ilMapLayer(p,([x,t])=>[x,t+y]).paths)
}
function uniSportItem(code,view=2){
 if(!Number.isInteger(code)||code<20||code>29)return null;
 const B=ilLayer('sportBack','Основа предмета'),F=ilLayer('sportFront','Перед пальцами');
 const A=uspView(view),offer=code>=24&&code<=27;
 if(code===20)uspKnight(B,F,A);
 else if(code===21)uspSabre(B,F,A);
 else if(code===22)uspGleam(B,F,A);
 else if(code===23)uspWood(B,F,A);
 else if(offer)uspBall(B,F,A,code);
 else if(code===28)uspRacket(B,F,A);
 else uspBat(B,F,A);
 return {name:USP_NAMES[code-20],gesture:offer?'Предлагает':'Гриф',
  preset:offer?'offer':'upright',back:B.paths,front:F.paths}
}
