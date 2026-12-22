'use strict';
// Кисти для восьми опорных фаз. Проекция предплечья приходит из рисунка позы.
module.exports=function installHands({Hands,EmilSuit},Path2D){
 const {PI,cos,sin}=Math;
 const mix=(a,b,t)=>a+(b-a)*t;
 const clamp=x=>Math.min(1,Math.max(0,x));
 const ease=x=>(x=clamp(x),x*x*(3-2*x));
 const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 const path=(g,d,color,ink,w=2.6)=>{
   const q=typeof d==='string'?new Path2D(d):d;
   if(color){g.fillStyle=color;g.fill(q)}
   if(ink&&w){g.strokeStyle=ink;g.lineWidth=w;g.stroke(q)}
 };
 // Кисти Эмиля в движении. Опорные контуры сняты с turnaround.png и poses.png
 // в масштабе персонажа, начало координат — центр ремешка. Обход от ребра
 // ладони к большому пальцу. Две засечки между пальцами и перепонка служат
 // началом внутренних линий, поэтому при сгибе линии не отрываются от края.
 const handStudies={
   front:{
     edge:[
       [17,13,20,20,19,46],[19,66,12,86,3,93],[2,94,1,95,0,95.5],
       [-3,97,-6,98,-9,96],[-10,96,-10,95,-11,94],
       [-14,99,-19,100,-23,98],[-27,96,-27,91,-23,85],
       [-16,75,-12,61,-16,42],[-17,56,-19,70,-27,70],
       [-37,71,-33,61,-33,42],[-33,18,-18,14,-17,0]
     ],
     lines:[[7,83,12,72,12,59],[-4,83,1,73,3,53],[-16,41,-16,40,-16,39]]
   },
   quarter:{
     edge:[
       [18,13,23,21,22,47],[22,68,20,82,12,89],[10,91,8,92,7,92],
       [4,96,0,99,-5,99],[-6,99,-7,99,-8,98],
       [-12,102,-20,102,-21,95],[-22,91,-20,86,-18,80],
       [-13,68,-13,56,-18,44],[-19,60,-19,74,-29,75],
       [-39,76,-34,63,-34,42],[-35,20,-18,12,-17,0]
     ],
     lines:[[13,82,14,66,14,53],[1,87,2,70,2,53],[-18,43,-18,42,-18,41]]
   },
   profile:{
     edge:[
       [17,12,26,21,25,42],[24,70,40,87,29,91],[26,93,23,93,21,91],
       [21,98,15,99,11,98],[9,98,8,97,8,96],
       [2,101,-5,98,-10,90],[-14,84,-17,77,-18,71],
       [-18,71,-18,71,-18,71],[-24,74,-28,69,-28,62],
       [-28,56,-30,43,-29,34],[-28,20,-17,13,-17,0]
     ],
     lines:[[14,84,10,68,9,51],[0,86,-4,69,-6,53],[-20,62,-20,50,-22,42]]
   },
   palm:{
     edge:[
       [18,14,23,28,21,54],[20,75,11,90,3,92],[1,93,-1,93,-3,92],
       [-7,98,-14,99,-16,96],[-18,95,-18,93,-18,91],
       [-22,91,-23,87,-21,82],[-20,79,-17,75,-16,71],
       [-13,64,-13,47,-17,40],[-17,58,-19,69,-27,69],
       [-36,69,-30,56,-31,39],[-32,17,-18,13,-17,0]
     ],
     lines:[[-7,84,4,85,7,53],[-18,83,-5,81,-4,54],[-17,39,-18,38,-19,37]]
   },
   farQuarter:{
     edge:[
       [17,13,22,32,22,51],[22,76,11,90,3,95],[0,97,-3,97,-5,95],
       [-9,100,-13,100,-16,98],[-18,97,-19,94,-18,91],
       [-23,90,-22,84,-20,80],[-18,77,-15,74,-14,71],
       [-14,71,-14,71,-15,71],[-23,71,-23,64,-22,55],
       [-21,38,-27,34,-23,21],[-21,15,-17,9,-17,0]
     ],
     lines:[[-8,87,9,86,10,54],[-17,84,-4,82,-4,49],[-4,70,-12,43,-1,35]]
   },
   // Снаружи кулака виден короткий край большого пальца за указательным.
   knuckles:{
     edge:[
       [17,12,22,22,20,42],[19,49,15,57,9,59],[7,60,5,60,4,60],
       [1,64,-5,68,-9,67],[-11,67,-12,66,-13,65],
       [-19,70,-25,68,-29,64],[-32,61,-33,57,-32,52],
       [-32,51,-32,51,-32,50],[-39,49,-42,45,-40,38],
       [-39,33,-40,24,-36,19],[-31,13,-18,11,-17,0]
     ],
     lines:[[7,56,9,52,12,49],[-8,62,-5,56,-1,53],[-31,45,-28,42,-24,39]]
   },
   // Обратный ракурс. Подушечки загнуты к ладони, большой палец поверх них.
   inner:{
     edge:[
       [17,13,27,19,27,38],[27,51,24,61,17,62],[14,63,12,62,11,61],
       [9,65,6,67,2,67],[-1,67,-4,66,-6,64],
       [-10,68,-16,68,-20,65],[-25,62,-27,56,-26,49],
       [-26,47,-25,46,-24,44],[-32,45,-39,40,-38,33],
       [-37,27,-33,24,-29,20],[-23,13,-17,11,-17,0]
     ],
     lines:[[7,56,10,47,15,43],[-10,58,-7,48,-3,44],[-20,44,-12,45,-7,44]]
   },
   // Поворот кулака к груди. Три согнутых пальца видны один над другим.
   folded:{
     edge:[
       [17,9,21,13,21,21],[21,27,21,30,18,32],[17,33,16,33,15,33],
       [25,34,28,44,24,49],[23,50,21,51,19,51],
       [28,53,30,62,27,70],[25,76,20,78,11,77],
       [4,76,-7,74,-14,72],[-21,70,-25,66,-24,57],
       [-30,52,-30,42,-28,37],[-30,22,-18,9,-17,0]
     ],
     lines:[[11,35,0,33,-9,34],[14,54,1,50,-10,51],[-10,66,-6,66,-5,66]]
   }
 };
 function handShape(p,run){
   const {view,far,curl,thumb,fan,bow,forward}=p;
   const side=view==='profile',palm=(side&&far)||p.rear;
   const rest=handStudies[palm?'palm':far?'farQuarter':view];
   const grip=p.rear?handStudies.inner:handStudies.knuckles;
   const flip=side&&far, fist=+run;
   const turn=fist*(side?+far:view==='front'?ease((forward-.28)/.58):
     far?.76+.24*ease((forward-.25)/.54):0);
   const pressure=clamp(((curl[0]+curl[1]+curl[2])/3-.81)/.18);
   // На махе длинные пальцы догоняют ладонь с небольшим запаздыванием.
   function deform(points){
     const result=[];
     for(let i=0;i<points.length;i+=2){
       const x=points[i],y=points[i+1];
       if(run){
         const bend=clamp(y/61),open=(1-pressure)*bend;
         const tilt=(forward-.5)*(1-turn)*bend*bend;
         result.push(x+x*.044*open+6*tilt,y+(3.8*open-1.6)*bend+tilt*x*.13);
       }else{
         const tip=clamp((y-39)/58)**2;
         const index=clamp((x+15)/32)*2;
         const curlAt=index<1?mix(curl[0],curl[1],index):mix(curl[1],curl[2],index-1);
         const drift=(bow*8+(side?1:0)+(x*.38)*(fan-.11))*tip;
         const thumbSide=clamp((-x-22)/10)*(1-tip);
         result.push(x+drift+thumbSide*(thumb-.25)*13,y+tip*(.16-curlAt)*28-(thumb-.25)*12*thumbSide);
       }
     }
     return result;
   }
   const shape=key=>(run?grip:rest)[key].map((row,i)=>{
     const pts=turn?blend(row,handStudies.folded[key][i],turn):row;
     return deform(pts);
   });
   const edge=shape('edge'),seams=shape('lines').map((line,i)=>[...edge[[2,4,7][i]].slice(4),...line]);
   const wrap=ease((turn-.22)/.78);
   // В поперечном махе большой палец прижат к согнутым фалангам.
   const tuck=view==='front'?ease((.97-forward)/.18):0;
   const under=points=>deform(points.map((x,i)=>i%2?mix(41,x-3*tuck,wrap):
     mix(4,x-(x-17)*.40*tuck,wrap)));
   return {edge,seams,turn,fist,palm,flip:run&&flip,deform,under,wrap};
 }
 // Шов толще со стороны силуэта и сходит на нет у основания пальца.
 function taper(g,[x,y,a,b,c,d,u,v],ink,width=2.3,tip=0){
   const line=new Path2D(),r=width*.5;
   const start=Math.atan2(b-y,a-x),end=Math.atan2(v-d,u-c);
   const h=-sin(start)*r,k=cos(start)*r,l=-sin(end)*r,m=cos(end)*r;
   line.moveTo(x+h,y+k);
   line.bezierCurveTo(a+h*1.08,b+k*1.08,c+l,d+m,u+l*tip,v+m*tip);
   if(tip)line.quadraticCurveTo(u+m*tip,v-l*tip,u-l*tip,v-m*tip);
   line.bezierCurveTo(c-l,d-m,a-h*1.08,b-k*1.08,x-h,y-k);
   line.closePath();path(g,line,ink);
 }
 // Короткая складка в ладони заострена с обоих концов.
 function crease(g,[x,y,a,b,c,d,u,v],ink,w=1.48){
   const line=new Path2D(),angle=Math.atan2(v-y,u-x);
   const h=-sin(angle)*w,k=cos(angle)*w;
   line.moveTo(x,y);
   line.bezierCurveTo(a+h,b+k,c+h,d+k,u,v);
   line.bezierCurveTo(c-h,d-k,a-h,b-k,x,y);
   line.closePath();path(g,line,ink);
 }
 function drawSwing(g,p){
   const {edge,seams,fist,turn,palm,deform,under,wrap}=p.shape;
   const ink='#0e0a0c',skin=fist?'#a3633e':'#9e603f';
   const tone=EmilSuit.shade(g,[-14,2],[9,79],skin,fist?'#aa6841':'#a46542',skin);
   const shadow='#905134';
   function curve(points,fill,stroke,width=2.35){
     const d=new Path2D();
     d.moveTo(points[0],points[1]);
     for(let i=2;i<points.length;i+=6)d.bezierCurveTo(...points.slice(i,i+6));
     path(g,d,fill,stroke,width);
   }
   // Кончик большого пальца проходит за кулаком, прежде чем появиться
   // по другую сторону. При повороте он не пересекает край костяшек.
   if(wrap){
     curve(under([10,14,28,15,28,30,32,36,40,39,43,52,41,60,
       40,66,34,69,24,65,15,60,11,46,10,37]),skin,ink,2.5);
     if(wrap>.5)taper(g,under([32,36,29,34,26,34,21,37]),ink,2.15);
   }
   const form=new Path2D();
   form.moveTo(17,0);
   for(const row of edge)form.bezierCurveTo(...row);
   form.bezierCurveTo(-17,-21,17,-21,17,0);form.closePath();
   path(g,form,tone);
   g.save();g.clip(form);
   if(palm&&!fist){
     crease(g,deform([-9,15,-11,28,-6,39,5,46]),ink,1.35);
   }
   if(fist&&p.rear){
     curve(deform([-24,44,-15,44,-10,46,-6,43,-9,50,-20,51,-24,49]),shadow);
     curve(deform([-24,44,-19,44,-10,46,-6,43,0,38,-3,32,-9,30]),null,ink);
     taper(g,deform([-9,30,-12,29,-17,27,-21,25]),ink);
     taper(g,deform([-24,44,-19,43,-17,41,-16,39]),ink,1.9);
     curve(deform([-5,45,-3,38,8,37,11,46,16,38,23,44,25,48]),null,ink,2.18);
   }else if(fist&&turn<.34){
     const k=fist*(1-ease(turn/.34));
     const [a,b]=seams[2].slice(-2);
     crease(g,[a-k,b-10*k,a+1,b-5,a+1,b+7*k,a-4*k,b+11*k],ink,1.44*k);
   }
   if(turn>.50){
     const t=ease((turn-.50)/.50),[x,y]=edge[0].slice(-2);
     const fold=deform;
     const top=fold([20,17,17,13,10,13,5,13,2,15,2,19]);
     const start=[x,y,...top.map((v,i)=>mix(i%2?y:x,v,t))];
     curve(start,null,ink,2.15*t);
     const [a,b]=start.slice(-2);
     crease(g,[a+7*t,b+1,a+4*t,b-1,a-2*t,b-1,a-7*t,b+2],ink,1.25*t);
     if(!p.watch&&t>.08)crease(g,fold([16,15,17,10,13,4,6,3]),ink,1.20*t);
   }
   g.restore();
   path(g,form,null,ink,2.45);
   // В анфас у свободной кисти крайний палец скрыт за средним.
   if(fist||p.view!=='front')taper(g,seams[0],ink,2.15,.62*(1-fist));
   taper(g,seams[1],ink,2.15,.62*(1-fist));
   const fold=p.rear?1-ease((fist-.4)/.4):1-ease(turn/.46);
   if(fold>.06)taper(g,seams[2],ink,2.18*fold);
 }
 const pose=Hands.pose,band=Hands.band;
 Hands.pose=(q,j,view='profile')=>{
   const p=pose(q,j,view);
   p.view=view;
   p.forward=j.forward??(1-(j.near?1:-1)*cos(PI*(q.u+(q.run?.073:-.055))))*.5;
   if(view==='quarter'){
     if(p.watch&&!q.run)p.watchYaw+=.41;
     if(!j.near&&q.run){
       p.ratio=1-(1-p.ratio)*.21/.38;
       p.angle+=.17*ease((p.forward-.46)/.51);
     }
   }
   p.shape=handShape(p,q.run);
   return p;
 };
 Hands.draw=(g,p)=>g.group('hand-'+p.side,()=>{
   g.save();g.translate(...p.wrist);g.rotate(p.angle);
   g.scale(p.mirror*p.scale*(p.shape.flip?-1:1),p.ratio*p.scale);
   drawSwing(g,p);g.restore();
 });
 Hands.band=(g,p)=>g.group(p.watch?'cuff-watch-left':'cuff-right',()=>band(g,p));
};
