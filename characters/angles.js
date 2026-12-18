// Дополнительные проекции одного шага. X направлен назад вдоль дорожки,
// Y — вниз, Z — влево от самого Эмиля. Все расстояния в единицах листа.
// Профиль, длины шага, моменты переката и полёта остаются в gait.js.
'use strict';
const Angles=(()=>{
 const names={front:'Анфас',quarter:'Три четверти',profile:'Профиль',back:'Со спины'};
 const views=Object.keys(names);
 const supports=({id,page})=>id==='emil'&&page.gait;
 const active=v=>v==='front'||v==='back'||v==='quarter';
 const label=v=>names[v]||names.profile;
 const suffix=v=>active(v)?'/'+v:'';
 const model=(id,v)=>id+'/'+(active(v)?'turnaround':'sit')+'.png';
 const sheetName=(id,kind,v)=>id+'/'+(kind==='speech'?'speech-10':kind)+(active(v)?'-'+v:'')+'.png';
 const e=(a,b,t)=>a+(b-a)*t, sat=x=>Math.min(1,Math.max(0,x));
 const ease=t=>sat(t)**2*(3-2*sat(t));
 const {sin,cos,hypot,PI}=Math;
 const mix=(a,b,t)=>[e(a[0],b[0],t),e(a[1],b[1],t)];
 const add=(a,b,t=1)=>[a[0]+b[0]*t,a[1]+b[1]*t];
 const dir=(a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],d=hypot(x,y)||1;return [x/d,y/d]};
 const len=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
 const off=(a,d,r)=>[a[0]+r*d[1],a[1]-r*d[0]];
 const basis={front:[0,1],back:[0,-1],quarter:[Math.SQRT1_2,Math.SQRT1_2],profile:[1,0]};
 const tilt=.145;
 function delta(v,d){
   const [s,c]=basis[v]||basis.profile;
   return [-s*d,c*d*tilt];
 }
 // В проходе перспектива отсчитывается от неподвижной середины дорожки.
 // В цикле центр следует за героем, а сдвиг ступни восстанавливается по delta.
 function camera(v,p){
   const pass=p?.pass, crossing=pass&&p.run&&v==='quarter';
   const [s,c]=crossing?[Math.sqrt(.75),.5]:basis[v];
   const mid=pass?(p.run?(p.keys[0]-(p.total-1)*.5)*p.stride/p.tempo:Gait.stance-p.stride*1.5):null;
   const perspective=pass?(crossing?.00008:p.run?.000213:.000345):0;
   return {v,s,c,mid,perspective,tilt};
 }

 // На фоне с узким полом уменьшаем угол наклона камеры. Границы дорожки
 // считаются один раз для всего прохода, включая пятку и носок. Камера
 // не следит за головой и не прыгает при переносе веса.
 const paths=new WeakMap();
 function bounds(p,cam,pose){
   if(!paths.has(p))paths.set(p,{});
   const cache=paths.get(p);
   if(cache[cam.v])return cache[cam.v];
   const crossing=p.run&&cam.v==='quarter';
   let top=[],far=0,near=0,left=Infinity,right=-Infinity;
   for(let f=0;f<p.total;f++){
     const body=project(pose('emil',p,f)[0],cam);
     const [,y,k,z]=body.head;
     top.push([212*k-y+tilt*z*k,z*k]);
     let lo=Infinity,hi=-Infinity;
     const cover=([x,,size],r)=>{
       lo=Math.min(lo,x-r*size);hi=Math.max(hi,x+r*size);
     };
     cover(body.head,88);
     for(const j of body.joints){
       cover(j.elbow,37);cover(j.wrist,p.run?66:98);cover(j.leg,42);
       for(const foot of [j.f.heel,j.f.toe]){
         cover(foot,cam.v==='quarter'?26:49);
         const d=foot[2]*foot[3];
         far=Math.min(far,d);near=Math.max(near,d);
       }
     }
     if(crossing){
       if(!f)right=lo-8;
       if(f===p.total-1)left=hi+8;
     }else{
       left=Math.min(left,lo);right=Math.max(right,hi);
     }
   }
   return cache[cam.v]={top,far,near,left,right};
 }
 function layout(p,v,w,h,track,pose){
   const cam=camera(v,p), diagonal=v==='quarter';
   if(!p.pass){
     const scale=Math.min(h/1040,w/(diagonal?(p.run?670:555):456));
     const ox=w*.5+(diagonal?scale*(p.run?32:19):0);
     return {w,h,ox,oy:.92*h,scale,cam};
   }
   const {top,far,near,left,right}=bounds(p,cam,pose);
   const {lo,hi,topY}=track;
   const crossing=p.run&&diagonal;
   const width=right-left;
   const fit=(crossing?1.012:.945)*w/width;
   // В центре опорная линия проходит между крайними следами с учётом
   // перспективы. Полосу по высоте нельзя занять за счёт макушки.
   let scale=Math.min(h/955,fit),oy;
   for(let n=0;n<4;n++){
     const pitch=Math.min((crossing?.11:tilt)*scale,(hi-lo)/(near-far));
     oy=hi-pitch*near;
     let fitY=Infinity;
     for(const [height,d] of top)fitY=Math.min(fitY,(oy+pitch*d-.027*h)/height);
     scale=Math.min(fit,fitY);
     cam.tilt=pitch/scale;
   }
   const ox=w*.5-(diagonal?(right+left)*scale*.5:0);
   return {w,h,ox,oy,scale,cam,topY,floor:oy+far*scale*cam.tilt-15*scale};
 }
 function project(q,cam){
   const {v,s,c,mid,perspective}=cam;
   const {x,y,u,run}=q;
   const P=(a,b,z)=>{
     z+=q.lane??0;
     const X=a-(mid??x), depth=z*s-X*c, k=1/(1-perspective*depth);
     return [(X*s+z*c)*k,(b+cam.tilt*depth)*k,k,depth];
   };
   const amp=q.power??(run||mid==null&&!q.travel?1:Math.min(ease((u+1)*1.24),ease((4-u)*1.24)));
   const phase=PI*(u+(run?.073:-.055)),beat=cos(phase)*amp;
   const shift=sin(PI*(u+(run?.12:-.065)))*(run?10:17)*amp;
   const turn=beat*(run?28:17), lean=sin(q.sway);
   const cx=x+lean*230, cy=y-231*cos(q.sway);
   const chestZ=shift*.60+turn*.24;
   const hip=P(x,y,shift), chest=P(cx,cy,chestZ);
   const neck=P(cx+56*lean,cy-57,chestZ*.88);
   const head=P(cx+123*lean-2,cy-62,chestZ*.83-shift*.12);
   const yaw=turn/100;
   const roll=amp*sin(phase+.42)*(run?.032:.019)*c;
   const joints=q.joints.map((j,i)=>{
     const side=i?1:-1, rearward=beat*side, foot=j.f;
     const z=j.lateral??side*((run?43:53)+Math.min(1,foot.lift/125)*(run?18:9));
     const footPoint=a=>P(a[0],a[1],z);
     const legZ=(j.kneeZ??side*(run?40:50))+.4*shift;
     const root=P(x-side*turn*.39,y+side*amp*5*sin(phase),shift+side*40);
     const leg=P(j.leg[0],j.leg[1],legZ);
     const f={angle:foot.angle,planted:foot.planted,base:footPoint(foot.base),ankle:footPoint(foot.ankle),
       toe:footPoint(foot.toe),heel:footPoint(foot.heel),point:footPoint(foot.point),
       // Неподвижные метки носка и пятки на поверхности.
       mark:[P(foot.x-85*q.m.shoeW/145,0,z),P(foot.x+39*q.m.shoeW/145,0,z)]};
     // Передняя кисть идёт к груди, дальний локоть отводится назад.
     const forward=(1-rearward)*.5;
     const diag=v==='quarter';
     // На листе ближняя ключица видна чуть выше дальней. Наклон
     // плоскости пола не должен уводить её к локтю.
     const lift=diag?side*(cam.tilt*s*112+4):0;
     const sx=cx+side*turn, sy=cy-side*beat*(run?9:5);
     const shoulder=P(sx,sy-lift,chestZ+side*(diag?119:101));
     const ahead=run?ease((forward-.14)/.86):ease(forward);
     const arm=(point,dz,dy,dx=0)=>P(sx+point[0]-j.shoulder[0]+dx,sy+point[1]-j.shoulder[1]+dy,chestZ+side*dz);
     const elbow=arm(j.elbow,(run?e(162,122,forward):128)+(diag?11:0),(run?-4:0)-lift*.44);
     const wrist=arm(j.wrist,run?e(146,51,ahead):e(140,106,ahead)+10*(1-amp),run?-28*ahead:-12*ahead);
     const angle=Math.atan2(elbow[0]-wrist[0],wrist[1]-elbow[1]);
     // В сильном сокращении ось локоть — кисть разворачивается быстрее
     // кулака. Запястье ведём по дуге с тем же периодом, что и плечо.
     let grip=angle;
     if(run){
       if(v==='quarter'){
         if(!i)grip=e(angle,.11+2.73*(.45*forward+.55*ease(forward)),.72);
       }else{
         const r=sat((forward-(v==='front'?.195:.10))/.84);
         const target=.085+(v==='front'?2.31:2.48)*(.77*r+.23*ease(r));
         grip=e(angle,target*side*c,v==='front'?.82:.91);
       }
     }
     return {near:j.near,side,root,leg,f,shoulder,elbow,wrist,forward,grip};
   });
   return {v,q,hip,chest,neck,head,yaw,roll,joints,ground:P(x,0,shift),cam};
 }

 const ink='#100e17', cloth='#232742', pants='#222740', dark='#1b2036', trim='#1c213b';
 const orange='#ff7912', skin='#a46240',shade='#905439',blue='#3679bd',sole='#334e7c';
 function path(g,d,color=null,stroke=ink,w=2.7){
   const p=typeof d==='string'?new Path2D(d):d;
   if(color){g.fillStyle=color;g.fill(p)}
   if(stroke&&w){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
   return p;
 }
 function line(g,pts,color=ink,w=2.2){
   const p=new Path2D();p.moveTo(...pts[0].slice(0,2));
   for(let i=1;i<pts.length;i++)p.lineTo(...pts[i].slice(0,2));
   return path(g,p,null,color,w);
 }
 function oval(g,p,x,y,color,stroke=null,w=2.6){
   g.beginPath();g.ellipse(p[0],p[1],x,y,0,0,PI*2);
   if(color){g.fillStyle=color;g.fill()}
   if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
 }
 function local(g,p,angle=0,k=p[2]||1){
   g.save();g.translate(p[0],p[1]);g.rotate(angle);g.scale(k,k);
 }
 // The three cut lines follow the ink of the original model sheet.
 // Only the face is reused. The collar and neck are below, on the torso.
 // Два варианта верхней дуги. В циклах с обводкой срез проходит
 // по середине тушевого контура, не захватывая белую кайму.
 function headShape(x,y,start,base,crown,end){
   return [x,y,new Path2D(start+base+end),new Path2D(start+crown+end)];
 }
 const heads={
   front:headShape(225,223,'M189 217 Q173 202 171 193 Q168 179 167 171 C141 180 136 119 160 127 ',
     'C140 46 198 22 230 27 C287 28 303 79 289 127',
     'Q156 115 156 98 C156 60 187 28 225 28 C264 28 294 60 294 98 Q294 114 289 127',
     ' C312 120 308 177 285 171 L281 193 Q279 202 263 217 Q250 233 225 231 Q202 232 189 217 Z'),
   quarter:headShape(610,221,'M576 230 Q551 234 545 220 Q515 164 526 133 Q519 125 527 112 Q518 106 528 98 ',
     'C528 54 564 28 604 28 C672 25 687 78 671 127',
     'C529 57 565 28 605 28 C652 28 677 60 677 97 Q677 115 671 127',
     ' C690 138 671 181 651 170 Q647 197 629 208 Q598 230 576 230 Z'),
   back:headShape(1346,222,'M1307 215 Q1292 199 1292 171 C1263 181 1256 121 1280 127 ',
     'C1260 44 1310 26 1346 27 C1399 25 1429 70 1411 127',
     'Q1276 113 1276 98 C1276 58 1307 27 1346 27 C1385 27 1416 58 1416 98 Q1416 115 1411 127',
     ' C1436 120 1428 183 1398 171 Q1399 201 1384 216 L1384 227 L1307 227 Z'),
 };
 function face(g,o,img){
   const [x,y,base,motion]=heads[o.v], diag=o.v==='quarter';
   const clip=EmilSuit.active(o.q)?motion:base;
   const turn=o.roll*.63+(diag?(-.016-.072*(o.q.runWeight??+o.q.run)):0)+(o.q.nod??0);
   local(g,o.head,turn);
   g.translate(-x,-y);
   const l=x-102,t=22;
   if(diag&&o.q.face)EmilFace.draw(g,o.q.face);
   else{
     g.save();
     g.clip(clip);g.drawImage(img,l,t,204,217,l,t,204,217);
     g.restore();
     if(EmilSuit.active(o.q)){
       g.save();
       // У затылка линия обрывается у основания шеи.
       if(o.v==='back')g.clip(new Path2D('M1240 12 H1450 V210 H1240Z'));
       path(g,clip,null,'#150e0f',2.2);
       g.restore();
     }
   }
   g.restore();
 }
 // The shoulder line turns against the pelvis. The zipper, logo and chain
 // are drawn in jacket coordinates and stay high on the chest.
 function tailoring({hip:h,chest:r,v,yaw,q}){
   const diag=v==='quarter',rear=v==='back';
   const turn=Math.atan2(r[0]-h[0],h[1]-r[1]);
   const k=h[2], ax=diag?.961:1;
   const oblique=diag&&EmilSuit.active(q);
   const shift=oblique?-24+yaw*22:diag?-29+yaw*49:yaw*75;
   const clav=oblique?-13+yaw*20:diag?-15+yaw*29:shift*.64;
   const mid=shift*.87;
   const tilt=(diag?.044:0)-yaw*.32*(rear?-1:1);
   const hem=diag?-30+yaw*12:shift*.34;
   const level=232;
   const kx=k*ax,ky=len(h,r)/level;
   const at=(x,y)=>[h[0]+x*kx*cos(turn)-y*ky*sin(turn),h[1]+x*kx*sin(turn)+y*ky*cos(turn)];
   function localCoat(g){g.save();g.translate(h[0],h[1]);g.rotate(turn);g.scale(kx,ky)}
   return {at,localCoat,k,turn,ax,level,shift,clav,collar:diag?1+yaw*20:clav*.68,mid,tilt,hem,diag,rear};
 }
 function jacket(g,o,img){
   const {hip:h,chest:r,head,v,yaw,q}=o;
   const {localCoat,k,turn,ax,level,shift,clav,collar,mid,tilt,hem,diag,rear}=o.coat;
   localCoat(g);
   const d=tilt*97;
   const move=EmilSuit.active(q);
   const fabric=move?EmilSuit.shade(g,[0,-268],[0,-21],'#252943','#232742','#21243e'):cloth;
   path(g,move?'M-79 -29 Q-83 -7 -80 2 Q-39 9 9 6 Q69 5 79 1 Q81 -9 77 -30Z':'M-79 -29 Q-82 -17 -80 2 Q-34 7 11 5 Q63 6 79 1 L78 -29 Z',move?'#21253e':trim);
   // Единый силуэт олимпийки. Контур вверху продолжают рукава.
   const chest=`M${collar-48} -269 Q-97 -244 -89 -185 Q-90 -161 -83 -141
     Q-74 -106 -83 -63 Q-90 -32 -73 -23 Q-40 -17 12 -19 Q64 -18 77 -23
     Q89 -29 82 -65 Q74 -110 83 -144 Q93 -170 89 -190
     Q90 -238 ${collar+48} -269 Q0 -275 ${collar-48} -269Z`;
   path(g,chest,fabric);
   // Inside folds under the sleeve and over the bottom band.
   if(move){
     EmilSuit.fold(g,[-72,-50],[-58,-67],[-59,-97]);
     EmilSuit.fold(g,[66,-54],[54,-65],[54,-94]);
     if(q.run){
       const s=yaw>0?1:-1;
       EmilSuit.fold(g,[-9*s,-33],[33*s,-49],[54*s,-83],1.18);
       EmilSuit.fold(g,[26*s,-49],[46*s,-55],[59*s,-65],.9);
     }
   }else path(g,'M-72 -52 Q-60 -66 -58 -92 M67 -54 Q55 -64 55 -88',null,'#12162c',1.8);
   if(q.run&&!move){
     path(g,yaw>0?'M-14 -34 Q18 -46 41 -65 M27 -51 L49 -61':'M6 -33 Q-32 -47 -46 -64 M-25 -50 L-47 -59',null,'#14162b',1.6);
   }
   if(!rear){
     const zipper=`M${shift} -176 C${shift} -123 ${mid} -86 ${hem} -34 Q${hem-3} -21 ${hem} -14 L${hem} 4`;
     path(g,zipper,null,ink,move?7.8:6.6);
     path(g,zipper,null,'#c7c6c1',move?4.1:3.3);
     g.save();g.translate(diag?shift+53:shift*.44+50,-177+d*.43);
     g.rotate(tilt);g.scale(1-Math.abs(yaw)*.21,1);
     path(g,'M-17 0 L-11 -6 L-7 0Z M-10 -8 L-4 -13 L4 0 L-4 0Z M-2 -15 L5 -21 L17 0 L7 0Z',orange,null);
     g.restore();
   }
   g.restore();
   for(const j of o.joints)arms(g,o,j,1);
   localCoat(g);
   if(!rear||!move)path(g,`M${collar-53} -259 Q${collar-55} -296 ${collar-49} -298 C${collar-25} -309 ${collar+42} -306 ${collar+51} -300 L${collar+54} -259Z`,trim);
   // Neck bridges the two independently stabilised drawing pivots.
   const nx=((head[0]-h[0])*cos(turn)+(head[1]-h[1])*sin(turn))/(k*ax);
   const left=nx-37, right=nx+37;
   const neckColor=move?EmilSuit.shade(g,[0,-298],[0,-221],'#93573a','#a36240','#ab6843'):skin;
   path(g,`M${left} -341 Q${left+1} -299 ${collar-37} -271
     Q${clav} ${rear?-267:-211} ${shift} ${rear?-267:-180} L${collar+37} -267 Q${right-1} -306 ${right} -342Z`,neckColor);
   if(rear){
     if(!move)path(g,`M${collar-44} -272 l88 0 0 27 -88 0 Z`,cloth,null);
     g.restore();
     face(g,o,img);
     localCoat(g);
     path(g,`M${collar-52} -265 L${collar-50} -290 Q${collar-47} -303 ${collar+4} -301 Q${collar+49} -302 ${collar+52} -291 L${collar+55} -265 Q${collar+4} -271 ${collar-52} -265Z`,cloth);
   }else{
     if(move){
       path(g,`M${collar-34} -274 Q${clav} -252 ${collar+34} -274 L${shift+19} -217 L${shift} -178 L${shift-19} -217Z`,neckColor,null);
       path(g,`M${clav-24} -239 q11 0 15 6 M${clav+24} -239 q-9 0 -15 6`,null,'#703f2e',1.7);
     }else path(g,`M${collar-36} -288 Q${clav} -248 ${collar+35} -284 L${shift+16} -224 L${shift} -182 L${shift-16} -224Z`,skin,null);
     path(g,`M${shift-20} -220 Q${shift-1} -207 ${shift+20} -220 L${shift} -176Z`,'#f8f6ea',ink,2.1);
     const chain=`M${clav-29} -249 Q${shift-17} -216 ${shift} -216 Q${shift+20} -219 ${clav+30} -247`;
     path(g,chain,null,ink,6);path(g,chain,null,'#dcd7ca',3);
     g.save();g.translate(shift,-216);g.rotate(yaw*.62+sin(q.u*2*PI)*.10);
     path(g,'M-2 0 L-2 11 L2 11 L2 0Z','#cec9ba',ink,1.35);
     oval(g,[0,16],7.3,8.5,'#ffc056',ink,2);
     oval(g,[-1.4,14],2.7,3.8,'#ffecaa');g.restore();
     for(const side of [-1,1]){
       const top=move?Math.max(collar-37,clav+side*31):clav+side*28;
       path(g,`M${collar+side*51} -293 L${collar+side*53} -262
         Q${collar+side*53} -249 ${shift+side*20} -215 L${shift} -174
         Q${top} -232 ${top} -246 L${top} -267 Q${collar+side*56} -278 ${collar+side*51} -293Z`,cloth);
       const seam=`M${top} -267 L${top} -244 Q${top} -231 ${shift} -175`;
       path(g,seam,null,ink,move?6.8:6);path(g,seam,null,'#c6c6c4',move?3.5:3);
     }
     path(g,`M${shift-4} -176 q4 -4 8 0 v21 q-4 3 -8 0 Z`,'#a8a8a5',ink,2);
     oval(g,[shift,-171],1.6,2.5,'#494744');
   }
   g.restore();
   if(!rear)face(g,o,img);
 }

 // Cloth around a chain of joints. The hems live on the last segment,
 // so a turning foot cannot rotate the knee or the trouser stripes.
 const pt=p=>p[0]+' '+p[1];
 function band(g,a,b,r,t,color,start=true,finish=true,edge=ink,weight=2.7){
   const d=dir(a,b),size=len(a,b);
   const p=(u,v)=>pt(off(mix(a,b,u),d,v));
   const crown=(x,r,side)=>{
     const cv=1.32*r/Math.max(.5,size)*side;
     return 'C'+p(x+cv,r)+' '+p(x+cv,-r)+' '+p(x,-r);
   };
   const cuff=!finish&&size>67*t/23;
   let contour='M'+p(0,r)+' C'+p(.33,r*1.10)+' '+p(.60,t*1.14)+' '+(cuff?p(.76,t*1.045):p(1,t));
   if(cuff)contour+=' C'+p(.83,t*1.01)+' '+p(.87,t*1.20)+' '+p(.94,t*1.09)+' Q'+p(.98,t*1.08)+' '+p(1,t);
   contour+=finish?crown(1,t,1):'L'+p(1,-t);
   if(cuff)contour+=' Q'+p(.96,-t*1.23)+' '+p(.88,-t*1.09);
   contour+=' C'+p(.59,-t*1.02)+' '+p(.39,-r*.98)+' '+p(0,-r);
   contour+=start?crown(0,-r,1):'L'+p(0,r);
   return path(g,contour+'Z',color,edge,weight);
 }
 function sleeve(g,a,b,c,r,s,t,color,fold){
   const bottom=len(b,c)>4;
   band(g,a,b,r,s,color);
   if(bottom){
     band(g,b,c,s,t,color,true,false);
     // A second fill hides the pen stroke in the fold.
     band(g,a,b,r-1.6,s-1.5,color,true,true,null);
     band(g,b,c,s-1.6,t-1.6,color,true,false,null);
     if(fold){
       const d=dir(a,b);
       path(g,'M'+pt(off(add(b,d,-8),d,-s*.59))+' Q'+pt(b)+' '+pt(off(b,d,s*.24)),null,'#12162b',1.8);
     }
   }
 }
 function stripes(g,A,B,C,bias,spacing,width,top=0){
   const ab=dir(A,B),bc=dir(B,C),na=len(A,B),nb=len(B,C);
   if(na<5||nb<2)return;
   for(let i=-1;i<=1;i++){
     const x=bias+spacing*i;
     const a=off(add(A,ab,top),ab,x),b=off(B,ab,x*.92);
     const d=off(B,bc,x*.92),c=off(C,bc,x*.79);
     const b1=mix(b,a,Math.min(.5,Math.abs(x)/na+.12));
     const d1=mix(d,c,Math.min(.5,Math.abs(x)/nb+.12));
     const v='M'+pt(a)+' L'+pt(b1)+' C'+pt(b)+' '+pt(d)+' '+pt(d1)+' L'+pt(c);
     path(g,v,null,orange,width);
   }
 }
 // Кроссовок в три четверти поворачивается в плоскости действительной
 // подошвы. При подъёме пятки носок остаётся на точке опоры.
 function obliqueShoe(g,j){
   const {ankle,toe,heel}=j.f,k=ankle[2];
   const u=dir(toe,heel),L=len(toe,heel)/k;
   const a=((ankle[0]-toe[0])*u[0]+(ankle[1]-toe[1])*u[1])/k;
   const h=((ankle[0]-toe[0])*u[1]-(ankle[1]-toe[1])*u[0])/k;
   const upper=j.near?blue:'#2f68a7',lower=j.near?sole:'#263b61';
   local(g,toe,Math.atan2(u[1],u[0]),k);
   // Track a fixed toe and heel. The laces fan out towards the toe.
   path(g,`M-12 -14 Q-11 -28 6 -29 C${a-40} -31 ${a-38} ${-h-23} ${a-22} ${-h-25}
     Q${a-11} ${-h-28} ${a-6} ${-h-14} Q${a+2} ${-h-5} ${a+19} ${-h-13}
     C${L+7} ${-h-22} ${L+3} ${-h+12} ${L+6} -19 L${L+5} -9 Q${L-26} -8 ${a-13} -7 L6 -5 Q-11 -4 -12 -14Z`,upper);
   path(g,`M${L+3} ${-h+6} Q${L-13} ${-h+4} ${L-27} -14 L${L-46} -13
      Q${L-15} ${-h-7} ${L+3} ${-h+1}`,null,'#17243d',2.2);
   path(g,`M-8 -22 Q1 -18 13 -20 Q25 -22 31 -10 M${a-15} ${-h-10} Q${a-31} ${-h-9} 13 -32`,null,'#162a46',1.8);
   path(g,`M-12 -16 Q2 -10 18 -12 Q${a-27} -11 ${a-8} -16 Q${L-20} -13 ${L+5} -18
      Q${L+11} -2 ${L} 0 Q${L-16} 0 ${L-26} -4 Q${L-34} -5 ${L-41} -3 Q${L-58} 1 0 0 Q-17 -1 -12 -16Z`,lower);
   for(let i=0;i<4;i++){
     const x=e(11,a-29,i/3), y=e(-30,-h-11,i/3);
     const d=`M${x-4} ${y} q9 -5 22 3`;
     path(g,d,null,'#101a34',6.5);path(g,d,null,'#375784',3.3);
   }
   g.restore();
 }
 // На камеру виден подъём кроссовка, на выходе — пятка и подошва.
 // Оба рисунка лежат между проекциями реальных носка и пятки.
 function frontShoe(g,toe,heel){
   // От пятки к носку меняется видимая длина подъёма. Шнуровка и мыс
   // занимают разные части формы и при короткой проекции не слипаются.
   const ground=Math.max(heel,toe);
   const roll=ease((toe-44)/58);
   const x=e(14,10,roll), y=toe, h=ground;
   const soleLine=y-e(14,12,roll), laceEnd=e(7,47,roll);
   const l=x-42, r=x+42,mid=x*.49;
   path(g,`M-26 -13 Q-15 -19 18 -15 Q27 -13 29 -6
     C31 2 ${r-6} ${soleLine-27} ${r-1} ${soleLine-8}
     Q${r+5} ${y-1} ${r-9} ${y-1} L${l+9} ${y-1}
     Q${l-3} ${soleLine+3} ${l+1} ${soleLine-9}
     Q${l+6} ${laceEnd-6} -29 1 Q-30 -8 -26 -13Z`,blue);
   // Светлая вставка и тёмная боковина обнимают голеностоп.
   path(g,`M-26 -10 Q-20 -9 -19 0 L${-17+mid} ${laceEnd+4}
     Q${l+9} ${soleLine-20} ${l+6} ${soleLine-4}
     Q${l} ${soleLine-14} -26 -10Z`,'#27538a',null);
   path(g,`M-21 -10 Q-13 -19 15 -13 Q19 -12 19 -4
     L${mid+23} ${laceEnd+5} Q${mid} ${laceEnd+14} ${mid-23} ${laceEnd+5} Z`,'#3265a1','#152342',2.4);
   path(g,`M24 -6 Q27 ${laceEnd+2} ${r-6} ${soleLine-4} M${r-14} ${soleLine-12}
     Q${r-5} ${soleLine-10} ${r-4} ${soleLine-5}`,null,'#152c4d',1.8);
   for(let i=0;i<4;i++){
     const x0=mid*i/3-14-i*.95,b=e(-7,laceEnd,i/3);
     const d=`M${x0} ${b} q${14+i} -4 ${28+2*i} .9`;
     path(g,d,null,'#11192f',6.5);path(g,d,null,'#4e86bd',3.3);
   }
   path(g,`M${l+1} ${soleLine-3} Q${l+5} ${laceEnd+3} ${x-4} ${laceEnd+6}
     C${x+7} ${laceEnd+6} ${r-6} ${soleLine-20} ${r} ${soleLine-1}
     L${r-4} ${soleLine+6} L${l+3} ${soleLine+4}Z`,'#397cc2','#162543',2.15);
   // Узкий подъём подошвы у наружного края, скруглённый отбойник спереди.
   path(g,`M${l} ${soleLine-2} Q${l+6} ${soleLine+1} ${x-20} ${soleLine-1}
     Q${x-13} ${soleLine-7} ${x+2} ${soleLine-5}
     C${x+17} ${soleLine-5} ${r-13} ${soleLine+2} ${r} ${soleLine-2}
     Q${r+4} ${y-4} ${r-9} ${y-2} Q${x} ${h+2} ${l+12} ${h-1}
     Q${l-5} ${h-3} ${l} ${soleLine-2}Z`,'#2b3c60',ink,2.52);
   path(g,`M${x-14} ${soleLine-.5} q12 -4 24 .6`,null,'#445b80',2.35);
   if(heel-toe>1)path(g,`M${l+6} ${y-1} Q${x} ${y+2} ${r-5} ${y-1}
     Q${x+11} ${h+1} ${l+13} ${h-1} Q${l+4} ${h-1} ${l+6} ${y-1}Z`,'#1b243b',ink,1.94);
 }
 function backShoe(g,toe,heel){
   // Отрыв пятки открывает подошву от пятки до мыска. Носок, свод и
   // пятка поворачиваются как единое целое, линия брюк остаётся сзади.
   const depth=Math.max(0,toe-heel), roll=ease(depth/99),x=16*roll;
   const top=-13, b=heel-12;
   if(heel>13){
     const height=heel-top;
     path(g,`M-26 ${top} Q-12 ${top+6} 0 ${top+4}
       Q16 ${top+6} 27 ${top} Q30 ${top+10} 30 ${b-7}
       Q37 ${b+3} 33 ${heel-5} Q5 ${heel} -32 ${heel-6}
       Q-33 ${b-8} -26 ${top}Z`,blue);
     if(height>30)path(g,`M-25 ${top+4} Q2 ${top+12} 26 ${top+4}
       L23 ${top+15} Q-3 ${top+21} -24 ${top+15}Z`,'#214476','#152642',2.2);
     if(height>42){
       path(g,`M-31 ${b} Q-26 ${b-3} -15 ${b-12} Q-2 ${b-21} 14 ${b-13}
         Q24 ${b-4} 33 ${b}Z`,'#3064a4','#172c4a',2.32);
       path(g,`M-16 ${b-3} Q-3 ${b-14} 14 ${b-4}`,null,'#214675',2.25);
     }
   }
   g.save();g.translate(0,heel);
   const length=depth+15;
   if(depth<7){
     path(g,'M-33 -14 Q-13 -18 13 -16 Q34 -17 34 -10 Q37 -1 26 0 H10 Q0 -4 -8 0 H-23 Q-36 0 -33 -14Z',sole,ink,2.4);
     path(g,'M-22 -11 Q-6 -14 21 -11',null,'#486596',2.6);
   }else{
     // Пятка уже мыска. Небольшой разворот стопы открывает синюю боковину.
     const y=t=>t*length-15;
     const outside=31+6*roll,waist=27-5*roll;
     path(g,`M-29 ${y(.18)} Q-28 -16 0 -16 Q27 -16 30 ${y(.14)}
       C31 ${y(.33)} ${x+outside+7} ${y(.62)} ${x+outside} ${y(.82)}
       Q${x+30} ${depth} ${x+6} ${depth} Q${x-27} ${depth} ${x-35} ${y(.82)}
       C${x-42} ${y(.64)} ${-waist} ${y(.5)} -29 ${y(.18)}Z`,'#356cae',ink,2.6);
     path(g,`M-25 ${y(.17)} Q-25 -12 -3 -12 Q20 -12 23 ${y(.16)}
       C25 ${y(.37)} ${x+28} ${y(.6)} ${x+24} ${y(.77)}
       Q${x+24} ${depth-3} ${x+3} ${depth-3}
       Q${x-29} ${depth-2} ${x-32} ${y(.75)}
       C${x-35} ${y(.63)} ${-waist+6} ${y(.5)} -25 ${y(.17)}Z`,'#202940','#10162b',2.2);
     if(depth>29){
       path(g,`M-18 ${y(.14)} Q-3 ${y(.04)} 15 ${y(.13)} L18 ${y(.29)}
         Q-1 ${y(.26)} -14 ${y(.31)}Z`,'#3c4d70',null);
       path(g,`M${x-21} ${y(.6)} Q${x+4} ${y(.51)} ${x+20} ${y(.57)} L${x+23} ${y(.69)}
         Q${x+3} ${y(.65)} ${x-23} ${y(.73)}Z`,'#384969',null);
       path(g,`M${x-17} ${y(.825)} q17 ${-.084*depth} 35 -2`,null,'#45597e',2.2+roll*2.7);
     }
   }
   g.restore();
 }
 function shoe(g,o,j){
   if(o.v==='quarter')return obliqueShoe(g,j);
   const {f,side}=j, rear=o.v==='back',k=f.ankle[2];
   local(g,f.ankle,0,k);g.scale(rear?-side:side,1);
   const toe=(f.toe[1]-f.ankle[1])/k,heel=(f.heel[1]-f.ankle[1])/k;
   if(!EmilSuit.active(o.q))(rear?backShoe:frontShoe)(g,toe,heel);
   else if(!rear)EmilSuit.front(g,toe,heel);
   else if(toe-heel<7)EmilSuit.heel(g,heel);
   else{
     backShoe(g,toe,heel);
   }
   g.restore();
 }

 function legs(g,o){
   const {v,hip,joints}=o,diag=v==='quarter',rear=v==='back',k=hip[2];
   // Подол поднимается со спиной. На наклоне видна задняя часть пояса.
   const tilt=Math.max(o.q.hinge||0,o.q.lean||0);
   if(tilt>0)oval(g,[hip[0]+16*tilt,hip[1]+13-37*tilt],47,24+19*tilt,pants,ink);
   local(g,hip,0);if(diag)g.scale(.86,1);
   path(g,'M-75 -14 Q-82 14 -64 42 Q-36 59 0 60 Q38 59 64 42 Q82 18 75 -14Z',pants);
   g.restore();
   const moving=EmilSuit.active(o.q);
   for(const j of joints){
     const {leg:b,f,root,side}=j, a=root,c=f.ankle;
     const near=j.near, color=diag&&!near?dark:pants;
     const rk=b[2], fk=c[2];
     const sign=rear?-side:side;
     const d=dir(b,c),gap=len(b,c);
     const hem=add(c,d,-Math.min(18*fk,gap*.31));
     const joint=add(a,dir(a,b),11*k);
     const slope=diag?0:sign*25.8*k;
     const reverse=!diag&&c[1]<b[1]+35*rk;
     if(moving){
       if(diag)EmilSuit.trainer(g,f,false,!near,b);
       else if(reverse&&!rear)shoe(g,o,j);
       else if(rear&&!reverse){
         local(g,c);path(g,'M-22 -30 H22 V5 H-22Z','#e7e5df');g.restore();
       }
       if(reverse)EmilSuit.bentKnee(g,j,sign,o.coat.at);
       else EmilSuit.leg(g,hip,j,v,o.coat.at);
       if(rear||!diag&&!reverse)shoe(g,o,j);
       continue;
     }
     if(!rear)shoe(g,o,j);
     if(reverse){
       band(g,joint,b,44*k,37*rk,color);
       if(near||!diag){
         for(let i=-1;i<=1;i++){
           const p=slope+6*i*k;
           line(g,[off(joint,dir(a,b),p),off(b,dir(a,b),p*.86)],orange,4.4*k);
         }
       }
     }else{
       sleeve(g,joint,b,hem,43.5*k,36.5*rk,32*fk,color,true);
       if(near||!diag)stripes(g,joint,b,hem,slope,diag?10*k:5.7*k,diag?6.6*k:4.15*k,-8*k);
       local(g,c,-Math.atan2(d[0],d[1]),fk);
       path(g,'M-26 -21 Q-34 -21 -33 -28 Q-33 -34 -31 -39 M25 -17 Q34 -28 32 -34',null,ink,1.9);
       path(g,'M-27 -25 Q-1 -21 27 -25 L25 -6 Q9 -3 -12 -3 Q-24 -3 -25 -7Z',trim,ink,2.4);
       g.restore();
     }
     if(!diag||near){
       const p=add(b,dir(a,b),-15*rk);
       const width=sign*18*k;
       path(g,`M${p[0]-width} ${p[1]} q${width} ${6*rk} ${width*1.52} ${2*rk}`,null,'#14172a',1.8*k);
     }
     if(rear)shoe(g,o,j);
   }
   if(moving&&!diag)EmilSuit.seam(g,hip,joints,rear);
 }
 // The watch is attached to Emil's left cuff, independently of screen side.
 function arms(g,o,j,layer){
   const {v,q}=o,{shoulder:a,elbow:b,wrist:c,side}=j;
   const rear=v==='back',diag=v==='quarter',far=diag&&!j.near;
   const sign=rear?-side:side;
   const k=b[2],kc=c[2],run=q.run;
   const ab=dir(a,b),d=dir(b,c),length=len(b,c);
   const end=add(c,d,-Math.min(17*kc,length*.38));
   // Насыщенность хвата и очередность пальцев общие для всех четырёх видов.
   const pose=Hands.pose(q,j,v);
   const hand=()=>Hands.draw(g,pose);
   const cuff=()=>Hands.band(g,pose);
   const {at,collar}=o.coat;
   const behind=rear||far;
   if(layer===2){
     if(!behind){hand();cuff()}
     return;
   }
   if(layer===0?!behind:far)return;
   if(EmilSuit.active(q)){
     const hidden=ab[0]*d[0]+ab[1]*d[1]<Math.cos(1.46);
     if(behind&&layer===0){
       if(!rear||c[1]>at(collar,-225)[1])hand();
       if(far)EmilSuit.sleeve(g,j,v,at,pose.band,collar);
       else if(hidden)band(g,b,end,30*k,23*kc,cloth,true,false);
       if(far||hidden)cuff();
     }else{
       EmilSuit.sleeve(g,j,v,at,pose.band,collar);
       if(rear&&!hidden)cuff();
     }
     return;
   }
   const elbow=30*k, body=far?dark:cloth;
   const onArm=(t,x)=>off(mix(a,b,t),ab,sign*x);
   const diagonal=diag&&!far;
   const fold=ab[0]*d[0]+ab[1]*d[1],bend=sign*(ab[0]*d[1]-ab[1]*d[0]);
   const spread=diagonal?9.5:7.1, weight=(diagonal?6.1:4.65)*k;
   const bandOffset=i=>(diagonal?10:16)+spread*i;
   const shoulder=(i=null,inset=0)=>{
     // От шва воротника до наружной стороны плеча одним плавным изгибом.
     // Одинаковая кривая задаёт кромку ткани и три полосы под ней.
     const edge=i===null,n=1-i,w=edge?30:bandOffset(i);
     const angle=diagonal?ease((j.forward-.12)/.77):0;
     const join=rear?.14:angle*.54;
     const rise=edge?0:(4+n*(spread+1))*(1-join);
     const start=at(collar+sign*(edge?48:48-join*(n*spread+2)),-269+rise);
     const z=onArm(.36,(edge?35.5:w+2)*a[2]);
     const last=add(onArm(1,w*k),ab,-inset);
     const reach=Math.min(len(z,start)*.5,len(a,b)*.53);
     const turn=add(z,ab,-reach);
     turn[1]=Math.max(turn[1],start[1]-6*a[2]);
     const peak=mix(start,turn,.63);
     peak[1]+=Math.min(3*a[2],(turn[1]-start[1])*.125);
     const detail=off(mix(z,last,.53),ab,sign*1.6*k);
     const contour='M'+pt(start)+' C'+pt(peak)+' '+pt(turn)+' '+pt(z)+' Q'+pt(detail)+' '+pt(last);
     return {contour,edge:last};
   };
   const lower=i=>off(add(c,d,-Math.min(25*kc,length*.46)),d,sign*bandOffset(i)*.78*kc);
   const lowerStart=i=>off(b,d,sign*bandOffset(i)*k);
   const upper=()=>{
     const {contour,edge}=shoulder();
     const inner=onArm(1,-30*k), seam=onArm(.23,-28*a[2]);
     const armpit=onArm(.56,-33*a[2]);
     const bridge=onArm(.52,-27*a[2]);
     // Немного свободы ткани под мышкой. Рукав собирается в складку
     // там, где он соединяется с боковым швом, даже когда локоть поднят.
     if(!far&&(!diagonal||j.forward<.63)){
       const anchor=at(sign*82,-138);
       const seamFloor=at(sign*84,-168);
       const back=at(sign*78,-211);
       const under='M'+pt(bridge)+' Q'+pt(mix(seamFloor,bridge,.32))+' '+pt(anchor);
       path(g,under+' L'+pt(back)+' L'+pt(at(collar+sign*43,-251))+
         ' L'+pt(onArm(.13,-6*k))+' Z',body,null);
       path(g,under,null,ink,2.25*k);
     }
     const ending=' C'+pt(add(edge,ab,1.31*elbow))+' '+pt(add(inner,ab,1.31*elbow))+' '+pt(inner)+
       ' Q'+pt(armpit)+' '+pt(seam);
     const visible=contour+ending;
     path(g,visible+' Q'+pt(onArm(.02,-25*a[2]))+' '+pt(at(collar+sign*41,-250))+' Z',body,null);
     path(g,visible,null,ink,2.7*k);
     if(!far){
       // Мягкая складка от подмышки при замахе.
       const tail=onArm(.53,-30*a[2]),crease=onArm(.31,-27*a[2]);
       path(g,'M'+pt(crease)+' Q'+pt(onArm(.52,-27*a[2]))+' '+pt(tail),null,'#181830',2.1*k);
     }
   };
   const forearm=()=>{
     band(g,b,end,30*k,23*kc,body,true,false,ink,2.7*k);
   };
   const channels=(through,short=false)=>{
     for(let i=-1;i<=1;i++){
       const w=bandOffset(i)*k;
       const inset=through?Math.min(len(a,b)*.25,(fold>.72?19:5)*k):0;
       const {contour}=shoulder(i,inset);
       if(!through){path(g,contour,null,orange,weight);continue}
       const out=lowerStart(i),edge=onArm(1,w),tip=lower(i);
       const turn=Math.min(1.33*w*Math.tan(Math.acos(Math.max(-1,Math.min(1,fold)))/4),w*1.3);
       const arc=bend>.04?Math.max(turn,0):0;
       const along=Math.min(len(b,end)*.56,Math.max(inset,20*k));
       const mid=mix(out,tip,Math.min(.93,along/Math.max(.1,len(out,tip))));
       const link=' C'+pt(add(edge,ab,arc))+' '+pt(add(out,d,-arc))+' '+pt(mid);
       const stop=short?mix(out,tip,Math.min(.92,41*k/len(b,end))):tip;
       path(g,contour+link+' L'+pt(stop),null,orange,weight);
     }
   };
   if(behind&&layer===0&&!far){
     hand();forearm();
     for(let i=-1;i<=1;i++)line(g,[lowerStart(i),lower(i)],orange,weight);
     cuff();return;
   }
   if(far){
     // На дальней стороне видна внутренняя часть локтя.
     hand();upper();
     if(q.bend?fold>.52:(!run||fold>.45)){
       forearm();band(g,add(a,ab,16*k),b,18*a[2],28*k,body,false,true,null);
       channels(true);
     }else{
       // При сильном сгибе предплечье закрывает полосы на плече.
       channels(false);forearm();
       const base=off(add(b,d,18*k),d,-sign*15*k);
       path(g,'M'+pt(off(b,d,-sign*17*k))+' Q'+pt(add(b,d,12*k))+' '+pt(base),null,'#17192a',1.8*k);
     }
     cuff();return;
   }
   upper();
   const expose=fold>-.07&&length>42*k;
   if(rear){
     if(expose){
       const endCap=mix(b,end,Math.min(.81,35*k/len(b,end)));
       band(g,b,endCap,28.5*k,26*k,body,true,false,null);
     }
     channels(expose,true);
   }else{
     forearm();
     band(g,add(b,ab,-Math.min(40*k,len(a,b)*.52)),b,29*k,28.5*k,body,false,true,null);
     if(bend>.38){
       const cut=Math.min(len(b,end)*.61,26*k*Math.tan(Math.acos(fold)*.5));
       const crease=off(add(b,d,cut),d,-sign*28*k);
       path(g,'M'+pt(crease)+' Q'+pt(off(mix(crease,end,.52),d,-sign*13*k))+' '+pt(off(end,d,-sign*22*k)),null,ink,2.4*k);
     }
     if(fold>.63&&length>65*k){
       const from=off(add(b,d,3*k),d,-sign*25*k);
       const to=off(add(b,d,13*k),d,-sign*5*k);
       path(g,'M'+pt(from)+' Q'+pt(add(from,d,7*k))+' '+pt(to),null,'#101427',1.9*k);
     }
     channels(true);
   }
 }
 function guide(g,o){
   for(const j of o.joints){
     const col=j.near?'#dd5718':'#007b96';
     for(const pts of [[j.wrist,j.elbow,j.shoulder,j.root],[j.root,j.leg,j.f.ankle]]){
       line(g,pts,'#fff',8);line(g,pts,col,4.7);
       for(const p of pts)oval(g,p,8,8,col,'#fff',3.3);
     }
     if(j.f.planted){
       const marker=j.f.point;
       line(g,[j.f.toe,j.f.heel],col,4);
       oval(g,marker,8,8,col,'#fff',2);
     }
   }
 }
 function paint(g,o,img,guides=false,shadow=false,beforeHand=null){
   const {v,joints,ground:[x,y,k]}=o;
   g.save();g.lineJoin='round';g.lineCap='round';
   if(shadow){
     oval(g,[x,y],(v==='quarter'?133:109)*k,21*k,shadow);
     for(const {f} of joints){
       if(!f.planted)continue;
       oval(g,f.point,36*k,5*k,shadow);
     }
   }
   o.coat=tailoring(o);
   // В посадке правая рука уходит за бёдра к дальней стороне скамьи.
   // При приседе на полу это другая опора, сверху на колене.
   const overKnee=o.q.bend==='squat'&&o.q.u>.35;
   if(!overKnee)for(const j of joints)arms(g,o,j,0);
   legs(g,o);
   if(overKnee)for(const j of joints)arms(g,o,j,0);
   jacket(g,o,img);
   if(beforeHand)beforeHand(g,o);
   for(const j of joints)arms(g,o,j,2);
   if(guides)guide(g,o);
   g.restore();
 }
 function draw(g,q,v,img,guides=false){
   if(active(v))paint(g,project(q,camera(v)),img,guides);
   else{
     g.save();g.translate(-q.x,0);Gait.paint(g,q,img,guides);g.restore();
   }
 }
 function sheet(canvas,v,mode,img){
   EmilSuit.sheet(canvas,mode,(g,i)=>draw(g,Gait.keyPose('emil',mode,i),v,img));
 }
 return {names,views,supports,active,label,suffix,model,sheetName,layout,camera,project,delta,paint,draw,sheet};
})();
