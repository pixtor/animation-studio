// Кисть в координатах запястья. Ось Y идёт от манжеты к кончикам пальцев.
// Поворот предплечья, сгиб кисти и работа пальцев задаются независимо.
// В исходной рисовке три длинных пальца и большой. near — левая рука героя.
'use strict';
const Hands=(()=>{
 const models={
   emil:{skin:'#a46240',far:'#8e5438',ink:'#120f15',cloth:'#222640',trim:'#1c213b',
     stripe:'#ff7912',length:1,width:1,watch:'left',swing:1,effort:.90}
 };
 const enabled=id=>Object.hasOwn(models,id);
 const {sin,cos,PI}=Math;
 const mix=(a,b,t)=>a+(b-a)*t;
 const clamp=x=>Math.min(1,Math.max(0,x));
 const ease=x=>(x=clamp(x),x*x*(3-2*x));
 const arc=(a,b,t)=>a+Math.atan2(sin(b-a),cos(b-a))*t;
 const sideOf=j=>j.near?'left':'right';
 const neutral=()=>({curl:[.102,.15,.22],thumb:.25,fan:.09,bow:.22,roll:0,flex:0});

 // Один и тот же кадр всегда даёт одну и ту же позу, даже при обратной перемотке.
 // Отставание пальцев задаётся фазой, без накопления состояния между кадрами.
 function motion(q,near){
   const {u,run,bend}=q,m=models[q.id];
   const p=neutral();
   if(bend){
     const sit=bend==='sit',start=ease(u/.53);
     const finish=ease((u-(sit?.40:.53))/(sit?.47:.44));
     const reach=start*(1-finish);
     const settle=i=>ease((u-(sit?.53:.63)-i*.048)/(sit?.28:.26));
     p.curl=p.curl.map((c,i)=>mix(c*(1-.82*reach),[.14,.20,.27][i]+(sit?0:.095),settle(i)));
     p.thumb+=.24*finish-.11*reach;
     p.fan+=.21*reach-.06*finish;
     p.roll=ease((u-.17)/.36)*(sit?1:.96-.59*finish);
     p.bow+=reach*.13+finish*(sit?1.16:.66);
     p.flex=reach*(sit?.24:.30)+finish*(sit?.26:.045);
     return p;
   }
   const phase=PI*(u+(near?0:1));
   if(run||q.launch!=null){
     // Мягкий кулак бегуна. На выносе кисть собрана, при возврате хват слабее.
     const t=q.launch,close=delay=>t==null?1:ease((t-16-delay)/12);
     p.curl=p.curl.map((c,i)=>mix(c,clamp(m.effort+(i-1)*.028-.071*cos(phase-.34-.23*i)),close(3-i)));
     p.thumb=mix(p.thumb,.80-.09*cos(phase-.71),close(6));
     p.fan*=1-close(1);
     p.bow=mix(p.bow,.19*sin(phase-.45),close(3));
     p.flex=.067*sin(phase-.61)*close(4);
     return p;
   }
   const amp=(q.power??(q.travel?Math.min(ease((u+1)*1.24),ease((4-u)*1.24)):1))*m.swing;
   p.curl=p.curl.map((c,i)=>c+amp*(.059+.115*cos(phase-.52-i*.23)));
   p.thumb+=amp*(.038+.106*cos(phase-.31));
   p.fan+=amp*(.069-.12*cos(phase-.86));
   p.bow+=amp*(.4*sin(phase-.50)+.14*cos(phase));
   p.flex=amp*(.12*sin(phase-.26)+.018*sin(phase*2));
   return p;
 }

 // Кончики, перепонки и большой палец хранятся в одной системе координат.
 // Чем сильнее сгиб, тем больше видно костяшки и тем короче проекция пальца.
 function shape({curl,thumb,fan,bow,roll=0}){
   const avg=(curl[0]+curl[1]+curl[2])/3;
   const tips=curl.map((c,i)=>{
     const y=[90,95,89][i]-[32,34,32][i]*c;
     const x=(i-1)*(15.4+1.4*c+fan*7.7)+bow*13*(1-.65*c)+[.8,.6,0][i];
     return [x,y];
   });
   const gaps=[0,1].map(i=>{
     const a=tips[i],b=tips[i+1];
     const inset=clamp(Math.abs(a[1]-b[1])/27);
     return [mix((a[0]+b[0])/2,(i-.5)*16,.07+inset*.52)-bow*(2.5+fan*4),
       Math.min(a[1],b[1])-mix(5.5,24,fan)*(1-inset*.7)];
   });
   const close=ease((thumb-.38)/.51);
   const padY=64-19*thumb-5*close;
   const overlap=ease((23+padY-tips[0][1])/20);
   const pad=[mix(-28-10*fan-2.6*close-overlap*6,-20.4,roll),mix(padY,37,roll)];
   return {tips,gaps,pad,avg,close};
 }
 // Кисть при контакте. Сохраняем общий контур, меняем его изгиб
 // от пятки ладони к кончикам. Координаты отсчитаны от запястья.
 // Два первых узла остаются внутри манжеты во всех рисунках.
 const palms={
   edge:{
     angle:0,side:1,
     outline:[
       [17,13,16,24,15,34],[14,46,15,66,12,74],[11,77,9,79,6,79],
       [4,79,4,78,4,76],[4,78,3,80,0,80],[-3,80,-4,79,-4,76],
       [-4,78,-6,79,-7,79],[-13,78,-13,70,-13,61],[-13,54,-13,50,-13,47],
       [-13,47,-14,48,-15,47],[-16,46,-16,39,-16,33],[-16,25,-17,13]
     ],
     seams:[[-4,70,-4,64,-4,60],[4,70,4,64,4,60]],
     crease:[-13,45,-13,43]
   },
   watch:{
     angle:1.55,side:1,
     outline:[
       [-12,19,-18,24,-29,25],[-39,28,-47,27,-51,24],[-55,22,-56,19,-56,16],
       [-56,13,-55,12,-53,10],[-58,10,-61,7,-61,3],[-62,-1,-60,-5,-56,-6],
       [-60,-7,-61,-11,-60,-15],[-59,-19,-54,-21,-48,-21],[-43,-21,-37,-20,-34,-19],
       [-39,-20,-45,-23,-43,-27],[-42,-33,-35,-32,-29,-30],[-17,-27,-12,-18]
     ],
     seams:[[-49,-5,-43,-5,-38,-4],[-44,11,-42,10,-36,10]],
     crease:[-31,-18,-27,-18]
   },
   thigh:{
     angle:1.04,side:1,
     outline:[
       [4,23,-7,26,-18,36],[-25,44,-26,59,-31,68],[-36,77,-48,75,-48,64],
       [-48,60,-47,56,-46,53],[-50,60,-51,73,-59,74],[-69,76,-72,67,-69,59],
       [-74,71,-89,66,-87,53],[-85,41,-76,24,-65,15],[-60,10,-55,6,-49,3],
       [-44,0,-40,-3,-35,-5],[-29,-8,-24,-10,-20,-11],[-16,-12,-13,-13]
     ],
     seams:[[-65,47,-61,38,-53,31],[-42,45,-38,38,-32,33]],
     crease:[-47,2,-44,0]
   },
   knee:{
     angle:.96,side:-1,
     outline:[
       [-25,-12,-39,-9,-50,1],[-61,9,-68,22,-71,34],[-74,43,-73,54,-66,55],
       [-60,56,-59,49,-57,44],[-58,54,-57,65,-49,66],[-39,67,-40,55,-39,48],
       [-39,55,-39,64,-32,63],[-24,63,-23,54,-23,46],[-23,40,-21,35,-19,32],
       [-18,41,-16,48,-10,47],[-4,46,-7,35,-2,29],[3,22,10,19]
     ],
     seams:[[-38,39,-36,31,-32,25],[-55,34,-53,27,-46,19]],
     crease:[-18,29,-18,27]
   },
   brace:{
     angle:-.78,side:1,
     outline:[
       [23,-6,39,-7,52,-2],[67,3,75,13,75,21],[75,26,72,29,67,28],
       [66,28,65,27,64,27],[63,32,58,34,52,32],[50,32,47,31,45,30],
       [43,35,37,36,31,35],[27,34,23,33,20,32],[17,31,13,29,9,29],
       [21,29,30,31,28,38],[26,43,17,42,6,40],[-16,40,-26,39]
     ],
     seams:[[42,22,32,16,19,13],[60,14,47,7,33,4]],
     crease:[4,28,-1,27]
   },
   offer:{
     angle:1.89,side:1,
     outline:[
       [-12,27,-26,31,-43,32],[-52,33,-61,32,-66,29],[-73,25,-76,19,-68,12],
       [-65,10,-60,10,-57,10],[-71,10,-85,8,-89,2],[-93,-3,-91,-9,-87,-12],
       [-99,-18,-96,-33,-82,-34],[-65,-37,-59,-27,-46,-29],[-42,-30,-38,-31,-35,-33],
       [-40,-42,-51,-61,-40,-66],[-27,-73,-24,-58,-19,-49],[-12,-36,-4,-38]
     ],
     seams:[[-78,-20,-63,-10,-54,-12],[-48,9,-44,15,-36,11]],
     crease:[-26,-25,-29,-14]
   }
 };
 // И рисунок, и данные для монтажа используют те же опорные точки.
 function support(p){
   const {touch=0,palm}=p;
   if(!touch||!palms[palm])return;
   const {angle,side,outline,seams,crease}=palms[palm];
   // Дальняя ладонь на скамье развёрнута глубже, её проекция короче.
   const k=palm==='brace'&&p.far?.91:1;
   const a=k*cos(angle),b=k*sin(angle);
   const coords=pts=>{
     const out=[];
     for(let i=0;i<pts.length;i+=2){
       const x=pts[i],y=pts[i+1];
       out.push(side*(a*x+b*y),a*y-b*x);
     }
     return out;
   };
   const rows=outline.map(coords);
   rows[11].push(-17,0);
   p.laid={rows,seams:seams.map(coords),crease:coords(crease)};
 }
 const blend=(a,b,t)=>b?a.map((value,i)=>mix(value,b[i],t)):a;
 function create(id,side,pose,options={}){
   const style=models[id];
   const p={id,side,style,wrist:[0,0],angle:0,band:0,scale:1,ratio:1,mirror:side==='left'?1:-1,
     rear:false,far:false,...options,...pose};
   p.shape=shape(p);support(p);
   p.color=p.far?style.far:style.skin;
   p.watch=style.watch===side;
   // Поворот предплечья вокруг собственной оси. Ноль — вид сверху
   // на циферблат, π/2 — ребро корпуса, π — внутренняя сторона ремешка.
   p.watchYaw??=p.rear?2.36:.31+(p.roll||0)*1.41;
   return p;
 }
 // q — поза в профиль. j — суставы в текущем ракурсе, в том числе в перспективе.
 function pose(q,j,view='profile'){
   const profile=view==='profile',rear=view==='back',diag=view==='quarter';
   const {elbow:b,wrist:c,near}=j,sign=(near?1:-1)*(rear?-1:1);
   const p=j.fingers?{...j.fingers}:motion(q,near);
   const fore=Math.atan2(b[0]-c[0],c[1]-b[1]);
   const basis=profile?j.handAngle:j.grip;
   const mirror=profile?1:sign;
   const length=Math.hypot(b[0]-c[0],b[1]-c[1])/(b[2]||1);
   const ratio=profile?1:1-(q.runWeight??+q.run)*.38*(1-clamp(length/120));
   const motionScale=profile?1:diag?.81:.54;
   let angle=basis+(profile?0:diag?-.05:sign*.055)+p.flex*motionScale*mirror;
   if(profile&&q.bend==='sit'){
     p.palm='thigh';p.touch=ease((q.u-(near?.57:.48))/.39);
     angle=mix(angle,near?1.13:1.04,p.touch);
   }
   // У опорной кисти и нагруженной руки манжета жёстко следует за предплечьем.
   const band=profile||(q.combo&&q.bend)?fore:arc(fore,basis,q.bend?.12:.71);
   if(!profile)p.bow=diag?p.bow*mirror*.7-.21:-.42+p.bow*.24;
   const advance=clamp(j.forward??.5);
   const walkTurn=.13*sin(PI*(q.u||0))*(q.power??1);
   const base=profile?.20:rear?-1.90:diag?.81:1.425;
   const flexion=(q.runWeight??+q.run)*(.15+.45*advance);
   let watchYaw=base+walkTurn+(rear?.49:-.58)*flexion;
   if(p.palm==='thigh')watchYaw=mix(watchYaw,.79,p.touch||0);
   // В комбо один замах переходит из взгляда на часы в открытый жест.
   // При смене рисунка пальцев не сбрасываем поворот предплечья.
   if(q.combo&&near){
     const raised=q.seatCue?.offer||0;
     watchYaw=mix(watchYaw,2.07,raised);
     watchYaw=mix(watchYaw,2.52,clamp(q.face?.reading||0));
   }else if(p.palm==='watch')watchYaw=mix(watchYaw,2.52,p.touch||0);
   return create(q.id,sideOf(j),p,{wrist:c.slice(0,2),angle,band,mirror,scale:c[2]||1,ratio,rear,watchYaw,
     moving:EmilSuit.active(q),
     far:!near&&(profile||diag)});
 }

 function toWorld(p,[x,y]){
   const {angle:a,wrist,style}=p;
   x*=p.mirror*p.scale*style.width;y*=p.ratio*p.scale*style.length;
   return [wrist[0]+cos(a)*x-sin(a)*y,wrist[1]+sin(a)*x+cos(a)*y];
 }
 function markers(p){
   const {pad,tips}=p.shape;
   return [pad,...tips].map((v,i)=>{
     const tip=p.laid?.rows[[9,6,4,2][i]].slice(4);
     return toWorld(p,blend(v,tip,p.touch));
   });
 }
 function mark(p,point){
   return {angle:+p.angle.toFixed(5),forearm:+p.band.toFixed(5),
     ...(p.watch?{watchYaw:+p.watchYaw.toFixed(5)}:{}),
     ...(p.laid?{palm:p.palm,blend:+p.touch.toFixed(4)}:{}),
     curl:[p.thumb,...p.curl].map(c=>+c.toFixed(4)),tips:markers(p).map(point)};
 }

 function path(g,d,color,ink,w=2.65){
   const p=typeof d==='string'?new Path2D(d):d;
   if(color){g.fillStyle=color;g.fill(p)}
   if(ink&&w){g.strokeStyle=ink;g.lineWidth=w;g.stroke(p)}
 }
 function local(g,p,angle){
   g.save();g.translate(...p.wrist);g.rotate(angle);g.scale(p.scale,p.scale);
   g.lineJoin='round';g.lineCap='round';
 }
 // Единый внешний контур, внутри только две разделительные линии и складка
 // большого пальца. При сжатии бок ладони расширяется, пальцы подворачиваются.
 function draw(g,p){
   const {style,shape:{tips:t,gaps,pad:[tx,ty],avg,close},bow,roll=0,fan,color}=p;
   const ink=style.ink;
   local(g,p,p.angle);
   g.scale(p.mirror*style.width,p.ratio*style.length);
   const {laid,touch=0}=p;
   let node=-1;
   const form=new Path2D(),M=(...a)=>form.moveTo(...a);
   const C=(...a)=>form.bezierCurveTo(...blend(a,laid?.rows[node++],touch));
   const [index,middle,outer]=t,[left,right]=gaps;
   const w=24+avg*3.5,arch=clamp(avg+.06);
   const cut=1.8+fan*6.8;
   M(-17,0);C(-17,-22.67,17,-22.67,17,0);
   C(17,8,w,14,w,36-6*arch);
   const knuckle=(tip,a,b,cb)=>{
     const [x,y]=tip;
     C(...a,x+6.1,y,x,y);
     C(x-5.7,y,...b,...cb);
   };
   const endX=outer[0]+7.8,endY=outer[1]-11;
   C(w,44,endX-bow*6,endY-11,endX,endY);
   knuckle(outer,[endX+bow*2,endY+5],[right[0]+cut,right[1]+4],right);
   const curveGap=(tip,gap)=>[gap[0]-cut*.16,gap[1]+(tip[1]-gap[1])*.81];
   knuckle(middle,curveGap(middle,right),[left[0]+cut*.32,left[1]+(middle[1]-left[1])*.87],left);
   const edge=[index[0]-8.1,index[1]-11];
   knuckle(index,curveGap(index,left),[edge[0]+bow,edge[1]+5],edge);
   const webY=mix(Math.min(47.5-19*p.thumb-5*close,index[1]-21)+11*close,40,roll);
   const webX=mix(Math.min(-18-7*close,tx+10.2),-20.3,roll);
   C(edge[0]-bow*6,edge[1]-8,webX-1,webY+7,webX,webY);
   const topX=tx-mix(7.3,.6,roll),topY=ty-mix(14,11,roll);
   C(webX+mix(1,-1.7,close)*(1-roll),webY+(ty-webY)*.45,tx+mix(8,.15,roll),ty,tx,ty);
   C(tx-mix(7,.5,roll),ty-close,topX-mix(2,.2,roll),ty-6,topX,topY);
   C(topX+1.5,topY-10,-17,13,-17,0);
   form.closePath();
   const tone=p.moving?EmilSuit.shade(g,[-16,2],[9,65],color,p.far?'#9a5c3c':'#ac6843',color):color;
   path(g,form,tone,ink);
   for(const [i,[x,y]] of gaps.entries()){
     const d=(i-.5)*16;
     const a=(p.curl[i]+p.curl[i+1])*.5;
     const stem=Math.min(y-3,48-(p.moving?15:5)*a);
     // Линия у основания сходит на нет, не пересекая соседний палец.
     const c=new Path2D();
     c.moveTo(...blend([x,y+.2],laid?.rows[i?3:5].slice(4),touch));
     const arc=p.moving?3.5*a-1:0;
     c.bezierCurveTo(...blend([x-3*bow+arc,y-(y-stem)*.28,d-1.6*bow+arc,stem+5,d,stem],laid?.seams[i],touch));
     path(g,c,null,ink,2.25);
   }
   const fold=new Path2D();fold.moveTo(...blend([webX,webY],laid?.rows[8].slice(4),touch));
   fold.quadraticCurveTo(...blend([webX+(1-roll),webY-4,webX+mix(1,6,close)*(1-roll),webY-8],laid?.crease,touch));
   path(g,fold,null,ink,mix(2.1*(1-roll),1.85,touch));
   if(p.rear){
     path(g,'M4 13 Q3 26 -6 33',null,'#653520',1.8);
   }
   g.restore();
 }
 // Один и тот же ремешок для всех ракурсов. Корпус следует по окружности
 // запястья, а экран уходит за силуэт, когда ладонь обращена к камере.
 function dial(g,yaw,ink='#120f15'){
   const c=cos(yaw),s=sin(yaw),side=Math.sign(s)||1;
   path(g,'M-21 -8 Q0 -11 21 -8 L21 8 Q0 11 -21 8Z','#a19e99',ink,2.35);
   path(g,'M-20 4 Q0 7 20 4 V7 Q0 10 -20 7Z','#7d7a7b',null);
   if(c<.31){
     const x=-s*6;
     g.save();g.translate(x,0);
     path(g,'M-9 0 H-6 M0 0 H2 M8 0 H10',null,'#3a3840',1.92);
     if(c<-.57)path(g,'M-6 -8 V8 M-11 -7 V7',null,'#403d42',1.99);
     g.restore();
   }
   if(c<-.36)return;
   const width=Math.max(2.2,14.4*c),center=19.5*s;
   g.save();g.translate(center,0);
   if(Math.abs(s)>.1){
     g.save();g.scale(side,1);
     const half=width*.90;
     path(g,'M'+(-half-2)+' -11 h'+(2*half+4)+' q3 0 3 4 V8 q0 3 -3 3 h-'+(2*half+4)+'Z','#77767d',ink,2.08);
     g.restore();
   }
   if(c>.12){
     const x=width,a=Math.min(x*.7,4.4);
     const shape=(w,h)=>'M'+(-w+a)+' '+(-h)+' H'+(w-a)+' Q'+w+' '+(-h)+' '+w+' '+(-h+a)+
       ' V'+(h-a)+' Q'+w+' '+h+' '+(w-a)+' '+h+' H'+(-w+a)+' Q'+(-w)+' '+h+' '+(-w)+' '+(h-a)+
       ' V'+(-h+a)+' Q'+(-w)+' '+(-h)+' '+(-w+a)+' '+(-h)+' Z';
     path(g,shape(x,12.7),'#cccac4',ink,2.1);
     if(c>.28)path(g,shape(.69*x,8.48),'#464650',ink,1.66);
   }
   g.restore();
 }
 // Часы сидят на предплечье и не разворачиваются вслед за пальцами.
 function band(g,p,cuff=true){
   const {style:{ink,trim}}=p;
   local(g,p,p.band);
   if(cuff)path(g,p.moving?'M-24 -28 Q-6 -25 24 -28 Q25 -6 19 -5 Q0 -1 -19 -5 Q-25 -6 -24 -28Z':
     'M-23 -29 Q-8 -27 23 -29 L22 -9 Q22 -4 17 -4 H-17 Q-22 -4 -22 -9Z',trim,ink,2.4);
   if(p.watch)dial(g,p.watchYaw,ink);
   g.restore();
 }
 function sleeve(g,p,distance=165){
   local(g,p,p.band);
   const {ink,cloth,stripe}=p.style;
   const shape=new Path2D();
   shape.moveTo(-33,-distance);shape.quadraticCurveTo(-31,-47,-26,-32);
   shape.quadraticCurveTo(-26,-23,-21,-21);shape.lineTo(22,-21);
   shape.bezierCurveTo(30,-29,30,-44,34,-distance);
   path(g,shape,cloth,ink);
   if(stripe)for(let i=-1;i<=1;i++){
     const x=i*10.4;
     const line=new Path2D();line.moveTo(x*1.05,-distance);line.lineTo(x,-27);
     path(g,line,null,stripe,6.6);
   }
   g.restore();
 }
 return {enabled,models,neutral,motion,shape,create,pose,toWorld,markers,mark,path,draw,dial,band,sleeve};
})();
