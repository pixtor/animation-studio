'use strict';
// Правая рука держит вес за бедром. Действие левой руки независимо
// от дальней опоры и от положения стоп.
const SeatHands=(()=>{
 const styles={lap:'На бедре',brace:'Упор сбоку',talk:'Жест ладонью'};
 const valid=k=>Object.hasOwn(styles,k);
 const mix=(a,b,u)=>a+(b-a)*u;
 const toward=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u));
 const offset=([x,y,k],a,b)=>[x+a,y+b,k];
 const angle=j=>Math.atan2(j.elbow[0]-j.wrist[0],j.wrist[1]-j.elbow[1]);
 const ease=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
 const ramp=(t,a,b)=>ease((t-a)/(b-a));
 function thigh(q,j,cue){
   const settle=ramp(q.u,.26,.92),wrap=ramp(q.u,.59,.98);
   const p=Hands.motion(q,true);
   const dest=offset(j.leg,70+8*cue.slide,-54);
   j.wrist=toward(j.wrist,dest,settle);
   j.elbow=offset(j.elbow,-16*settle,0);
   j.grip=mix(angle(j),1.09,settle);
   j.fingers={...p,palm:'thigh',touch:wrap,flex:p.flex*(1-wrap),
     bow:mix(p.bow,.57,wrap),roll:mix(p.roll,.69,wrap)};
 }
 function brace(j,t,target){
   // Пока плечо слишком высоко, кисть ещё не достала до сиденья.
   const [x,y]=j.shoulder,dx=target[0]-x,dy=target[1]-y;
   const d=Math.hypot(dx,dy),reach=Math.min(264,d);
   const l=(139**2-126**2+reach**2)/(2*reach);
   const depth=Math.sqrt(Math.max(0,139**2-l*l));
   const elbow=offset(j.shoulder,(l*dx+depth*dy)/d,(l*dy-depth*dx)/d);
   j.elbow=toward(j.elbow,elbow,t);
   j.wrist=toward(j.wrist,offset(j.shoulder,dx*reach/d,dy*reach/d),t);
   // Пальцы проходят над планкой, прежде чем лечь на неё или уйти к сумке.
   const arc=4*t*(1-t);
   j.wrist[1]-=(j.near?41:5)*arc;j.elbow[1]-=(j.near?12:2)*arc;
   const touch=ramp(t,.55,1);
   const p=j.fingers;
   j.grip=mix(angle(j)+.05*t,j.near?-.73:.83,touch);
   j.fingers={...p,flex:0,palm:touch?'brace':p.palm,touch:touch||p.touch*(1-ramp(t,0,.41)),
     curl:p.curl.map((c,i)=>mix(c,.10+i*.02,t)),thumb:mix(p.thumb,.18,t),
     fan:mix(p.fan,.22,t),roll:mix(p.roll,.83,t),bow:mix(p.bow,.07,t)};
 }
 function offer(j,t,beat){
   const start=angle(j);
   const radius=Math.hypot(j.wrist[0]-j.elbow[0],j.wrist[1]-j.elbow[1]);
   const len=mix(radius,110,t);
   const lift=mix(start,1.87+beat*.16,t);
   // Часы и жест идут одной левой рукой. Локоть остаётся у корпуса.
   const swing=.51+beat*.12;
   j.elbow=toward(j.elbow,offset(j.shoulder,-129*Math.sin(swing),129*Math.cos(swing)),t);
   j.wrist=offset(j.elbow,-Math.sin(lift)*len,Math.cos(lift)*len);
   j.grip=mix(j.grip,1.94+beat*.09,t);
   const p=j.fingers,turn=t>.5;
   // В ребре ладони большой палец скрыт. Раскрываем его после поворота.
   const open=ramp(t,.62,.98),edge=1-ramp(Math.abs(t-.5),.016,.165);
   j.fingers={...p,palm:edge?'edge':turn?'offer':p.palm,
     touch:edge||(turn?open:p.touch*(1-ramp(t,0,.35))),
     roll:mix(p.roll,1,edge),bow:mix(p.bow,0,edge),flex:0,fan:mix(p.fan,.26,open),
     curl:p.curl.map((c,i)=>mix(c,.14+.105*i,open)),thumb:mix(p.thumb,.1,open)};
 }
 function pose(q,j,cue){
   if(!j.near){
     // Опора позади ног остаётся в одной точке даже при подъёме сумки.
     j.fingers=Hands.motion(q,false);
     j.grip=angle(j);
     brace(j,ramp(q.u,.055,.68),cue.far);
     return;
   }
   thigh(q,j,cue);
   if(cue.brace)brace(j,cue.brace,cue.target);
 }
 return {styles,valid,pose,offer};
})();

// Непрерывная проба Эмиля. Все положения в одной системе координат пола.
// На экране меняется только смещение камеры. Один кадр — 1/30 секунды.
const Combo=(()=>{
 const id='emil',m=Gait.models[id],half=Math.SQRT1_2;
 const lane=255,seat=Gait.seatHeight(id),step=m.step;
 const before=step*3.5-Gait.stance,after=-4*step;
 const rate=Gait.stride(m,true),walkIn=2*rate+rate+step;
 const modes={
   bend:{
     name:'Наклон',seatHands:'talk',seatKey:192,total:444,gripStart:342,contact:375,lock:384,lift:386,
     title:'Проверить время и поднять сумку с наклоном',
     summary:'Эмиль переходит с бега на шаг, садится и смотрит на часы. Встаёт, проходит четыре шага, слегка сгибает колени и поднимает сумку.',
     keys:[0,47,151,192,257,309,378,416],cuts:[0,23,96,162,242,275,342,386],
     beats:[
       ['Бег','Руки работают навстречу шагу.'],['На шаг','Кисти расслабляются, шаг укорачивается.'],
       ['Садится','Шаг в сторону, затем перенос веса на скамейку.'],['Часы','Сначала опускает глаза, затем разворачивает запястье.'],
       ['Встаёт','Плечи идут вперёд.'],['Идёт','Четыре шага к сумке.'],
       ['Наклон','Отводит таз назад, опускает плечо и берётся за ручки.'],['Подъём','Распрямляет корпус, чувствует вес сумки.']
     ]
   },
   squat:{
     name:'Присед',seatHands:'brace',seatKey:168,total:372,gripStart:278,contact:321,lock:330,lift:332,
     title:'Поднять сумку с корточек',
     summary:'После пробежки Эмиль садится передохнуть, встаёт и идёт дальше. Приседает, опирается правой ладонью на колено и берёт сумку левой.',
     keys:[0,47,151,192,243,304,327,363],cuts:[0,23,96,178,211,278,306,332],
     beats:[
       ['Бег','Спортивный бег в три четверти.'],['На шаг','Кисти расслабляются, шаг укорачивается.'],
       ['Садится','Шаг в сторону, затем перенос веса на скамейку.'],['Встаёт','Плечи идут вперёд, стопы остаются на месте.'],
       ['Идёт','Четыре шага к сумке.'],['Присед','Опускает таз, руки уравновешивают корпус.'],
       ['Хват','Подбирает ручки левой рукой.'],['Подъём','Встаёт с сумкой.']
     ]
   },
   seated:{
     name:'Сидя',seatHands:'lap',seatKey:160,total:446,gripStart:162,contact:195,lock:204,lift:206,
     title:'Взять сумку со скамейки и проверить вес',
     summary:'Эмиль садится, поднимает сумку с пола и делает сгибание на бицепс. Опускает руку, встаёт со скамейки, проходит с сумкой и оценивает нагрузку.',
     keys:[0,46,151,202,252,304,355,417],cuts:[0,23,96,162,206,290,323,389],
     beats:[
       ['Бег','Кисти собраны.'],['На шаг','Замедляется перед скамейкой.'],
       ['Скамейка','Выдыхает после бега.'],['Хват','Не вставая, наклоняется за ручками.'],
       ['На вес','Поднимает сумку, удерживает и опускает.'],['Встаёт','Переносит вес на ноги, сумка остаётся в руке.'],
       ['С сумкой','Сокращает взмах загруженной руки.'],['Оценил','Смотрит в сторону и улыбается.']
     ]
   }
 };
 const main='bend';
 const valid=v=>Object.hasOwn(modes,v);
 const url=(v,style)=>'combo'+(v===main?'':'/'+v)+(SeatHands.valid(style)&&style!==modes[v].seatHands?'/'+style:'');
 const choices=Object.entries(modes).map(([v,c])=>[url(v),c.name]);
 function page(variant=main){
   const spec=modes[variant],{keys,cuts}=spec;
   return {...spec,kind:'combo',combo:true,variant,choices,ids:keys.map((_,i)=>i),
     poseAt:f=>cuts.findLastIndex(t=>t<=f)};
 }
 const {sin,cos,hypot,PI}=Math;
 const mix=(a,b,t)=>a+(b-a)*t;
 const clamp=x=>Math.min(1,Math.max(0,x));
 const ease=t=>(t=clamp(t),t*t*(3-2*t));
 const ramp=(f,start,end)=>ease((f-start)/(end-start));
 const vector=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 const plus=([x,y],dx,dy=0)=>[x+dx,y+dy];
 const arc=([x,y],a,l)=>[x+l*sin(a),y+l*cos(a)];
 const angle=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
 const footKeys=['point','base','toe','heel','ankle'];
 function move(q,dx,z=0){
   q.x+=dx;q.hip[0]+=dx;q.lane=z;
   for(const j of q.joints){
     for(const k of ['shoulder','elbow','wrist','leg'])j[k][0]+=dx;
     for(const k of footKeys)j.f[k][0]+=dx;
     j.f.x+=dx;
   }
   return q;
 }
 function blendHands(a,b,t){
   const out={curl:vector(a.curl,b.curl,t)};
   for(const k of ['thumb','fan','bow','roll','flex'])out[k]=mix(a[k],b[k],t);
   return out;
 }
 // Пока нога нагружена, оставляем её на старом следе. Во время
 // переноса отдельно укорачиваем следующий шаг каждой ноги.
 function brake(f){
   const t=(f-20)/23,u=2+2*t+.3*t*(1-t),u0=u-2;
   const mixToWalk=ease(u0*.5);
   const r=move(Gait.sample(id,u,'run'),before+walkIn);
   const w=move(Gait.sample(id,u-4,'walk'),before);
   const x=before+rate+step-rate*u0+(rate-step)*u0*u0/4;
   const q={id,m,run:mixToWalk<.5,runWeight:1-mixToWalk,u,x,lane,power:1,L:r.L,
     sway:mix(r.sway,w.sway,mixToWalk),y:mix(r.y,w.y,mixToWalk)};
   const feet=r.joints.map((a,i)=>{
     const b=w.joints[i];
     const k=i?ramp(u,2.68,4):ramp(u,2,3);
     const lift=mix(a.f.lift,b.f.lift,k);
     const foot=Gait.shoeAt(mix(a.f.x,b.f.x,k),lift,mix(a.f.angle,b.f.angle,k),m,lift<1e-8);
     const gap=foot.ankle[0]-x;
     q.y=Math.max(q.y,foot.ankle[1]-Math.sqrt(Math.max(0,(q.L-1)**2-gap*gap)));
     return [foot,k];
   });
   q.hip=[x,q.y];
   q.joints=r.joints.map((a,i)=>{
     const b=w.joints[i],[foot,k]=feet[i],near=a.near;
     const shoulder=vector(plus(a.shoulder,x-r.x,q.y-r.y),plus(b.shoulder,x-w.x,q.y-w.y),mixToWalk);
     const upper=mix(angle(a.shoulder,a.elbow),angle(b.shoulder,b.elbow),mixToWalk);
     const fore=mix(angle(a.elbow,a.wrist),angle(b.elbow,b.wrist),mixToWalk);
     const elbow=arc(shoulder,upper,m.hand[0]),wrist=arc(elbow,fore,m.hand[1]);
     const lateral=(near?1:-1)*mix(43+Math.min(1,a.f.lift/125)*18,53+Math.min(1,b.f.lift/125)*9,k);
     const fingers=blendHands(Hands.motion(r,near),Hands.motion(w,near),mixToWalk);
     return {near,shoulder,elbow,wrist,leg:Gait.knee(q.hip,foot.ankle,q.L),f:foot,lateral,fingers,
       handAngle:mix(a.handAngle,b.handAngle,mixToWalk)};
   });
   return q;
 }
 // Небольшой приставной шаг перед скамейкой. Сначала переносим
 // дальнюю стопу, затем ближнюю. Нагруженная стопа неподвижна по Z.
 function sideStep(f){
   const q=Gait.lower(id,0);
   const weight=ramp(f,97,119);
   q.lane=lane*(1-weight);
   const parts=[ramp(f,96,108),ramp(f,108,120)];
   const bob=sin(PI*weight);
   q.y+=bob*41;q.hip[1]=q.y;q.sway=-.04*bob;
   q.joints.forEach((j,i)=>{
     const sign=i?1:-1,t=parts[i],lift=38*sin(PI*t);
     j.f=Gait.shoeAt(i?0:-Gait.stance,lift,0,m,!t||t===1);
     j.lateral=sign*53+lane*(weight-t);
     j.kneeZ=(sign*40+j.lateral)*.5;
     const dz=j.lateral-sign*40;
     j.leg=Gait.knee(q.hip,j.f.ankle,Math.sqrt(q.L*q.L-dz*dz));
     const dx=-bob*10;
     j.shoulder=plus(j.shoulder,dx,bob*41);
     j.elbow=arc(j.shoulder,.092+sign*.16*bob,m.hand[0]);
     j.wrist=arc(j.elbow,-.128+sign*.12*bob,m.hand[1]);
     j.handAngle=.17752-sign*.10*bob;
   });
   return q;
 }
 // Для приседа и подъёма используется одна опора стоп. Ручки натягиваются
 // после того, как последний палец закрылся.
 function pick(f){
   const lower=ramp(f,278,304)*(1-ramp(f,332,362));
   const q=Gait.lower(id,lower,'squat');
   const extend=ramp(f,303,321),grounded=extend*lower;
   q.sway-=.42*grounded;
   q.nod=-.19*lower-.13*grounded;
   q.reach=extend;
   return move(q,after);
 }
 // Сцены используют общую дорожку до скамейки и второй проход.
 // Дополнительные паузы меняют время, а не длину шага или точки опоры.
 function routeFrame(f,variant){
   if(variant==='bend')return f<165?f:Math.min(371,Math.max(165,f-64));
   if(variant==='seated')return f<162?f:Math.min(277,Math.max(162,f-112));
   return f;
 }
 function tilt(f){
   const h=ramp(f,342,375)*(1-ramp(f,386,419));
   // Неглубокое сгибание ног, таз назад. Длина бедра и голени
   // сохраняется при повторном решении колена от закреплённой стопы.
   const q=Gait.lower(id,.381*h,'squat');
   q.x+=43*h;q.hip[0]=q.x;
   for(const j of q.joints)j.leg=Gait.knee(q.hip,j.f.ankle,q.L);
   q.sway=-1.138*h;q.nod=-.61*h;
   q.hinge=h;
   return move(q,after);
 }
 function seated(q,f){
   q.lean=ramp(f,166,195)*(1-ramp(f,207,234));
   q.curlWeight=ramp(f,230,252)*(1-ramp(f,263,288));
   q.sway+=-.861*q.lean+.12*q.curlWeight;
   q.nod=-.38*q.lean-.08*q.curlWeight;
 }
 const performance=(f,v,style=modes[v].seatHands)=>EmilFace.sample(f,routeFrame(f,v),v,style);
 function sample(f,variant=main,seatHands=modes[variant].seatHands){
   const spec=modes[variant];
   f=Math.max(0,Math.min(f,spec.total-1));
   const t=routeFrame(f,variant);
   let q;
   if(t<=20)q=move(Gait.sample(id,t/10,'run'),before+walkIn,lane);
   else if(t<43)q=brake(t);
   else if(t<=95)q=move(Gait.sample(id,(t-43)/13,'travel'),before,lane);
   else if(t<121)q=sideStep(t);
   else if(t<211)q=Gait.lower(id,ramp(t,123,151)*(1-ramp(t,178,205)),'sit');
   else if(t<=276)q=move(Gait.sample(id,(t-211)/13-1,'travel'),-step*.5-Gait.stance);
   else if(variant==='bend')q=tilt(f);
   else if(variant==='seated')q=move(Gait.lower(id,0),after);
   else q=pick(t);
   q.combo=true;q.variant=variant;q.frame=f;q.routeFrame=t;
   q.seatHands=SeatHands.valid(seatHands)?seatHands:spec.seatHands;
   q.lifted=f>spec.lift;q.locked=f>=spec.lock;
   if(variant==='seated'&&f>=162)seated(q,f);
   q.face=EmilFace.sample(f,t,variant,q.seatHands);
   const {down,watch,reading,puff}=q.face;
   if(q.bend==='sit'){
     // Перед жестом корпус подаётся вперёд. При упоре плечо смещается
     // к опорной ладони. Таз и стопы при этом остаются на месте.
     const cue=q.seatCue=seatCue(q);
     const press=cue.brace*ramp(q.u,.73,.975);
     q.sway+=.126*press-(.217-.112*watch)*cue.address-.127*watch;
     q.nod=(q.nod||0)-.048*press-.072*cue.address;
   }
   q.nod=(q.nod||0)-.048*down-.24*reading+.047*puff+.037*q.face.smile;
   if(q.bend)q.power=0;
   if(q.travel)q.power=Math.min(ease((q.u+1)*1.24),ease((4-q.u)*1.24));
   return q;
 }
 const cam={v:'quarter',s:half,c:half,tilt:.096,mid:0,perspective:0};
 function point(x,y,z=0){return [(x+z)*half,y+(z-x)*half*cam.tilt]}
 const shift=([x,y,...rest],dx,dy)=>[x+dx,y+dy,...rest];
 const bone=(a,length,tilt)=>shift(a,-sin(tilt)*length,cos(tilt)*length);
 const forearm=j=>Math.atan2(j.elbow[0]-j.wrist[0],j.wrist[1]-j.elbow[1]);
 function arm(j,a,b,upper,lower,grip,t=1){
   const elbow=bone(j.shoulder,upper,a);
   j.elbow=vector(j.elbow,elbow,t);j.wrist=vector(j.wrist,bone(elbow,lower,b),t);
   j.grip=mix(j.grip,grip,t);
 }
 // Для всех трёх хватов крайний палец начинает раньше. Сумка
 // отрывается от пола лишь после замыкания большого пальца.
 function closeFingers(q,j,ready){
   const f=q.frame-modes[q.variant].contact;
   const loose=j.fingers||Hands.motion(q,true),stretch=ramp(f,-6,0);
   const release=q.variant==='seated'?ramp(q.frame,162,183):1;
   const curl=[ramp(f,-2,5),ramp(f,-3,4),ramp(f,-4,3)];
   j.fingers={palm:loose.palm,touch:(loose.touch||0)*(1-release),
     curl:curl.map((c,n)=>mix(loose.curl[n]*(1-.69*stretch),.90,c)),
     thumb:mix(loose.thumb,.86,ramp(f,1,9)),
     roll:loose.roll*mix(1,.45,release)*(1-ready)+.38*ramp(f,0,9),
     bow:loose.bow*mix(1,.62,release)*(1-ready),fan:mix(loose.fan,.16,ready)*(1-stretch),
     flex:loose.flex*mix(1,.42,release)*(1-ready)};
 }
 function tiltArms(q,j){
   const t=q.hinge,f=q.frame;
   if(!j.near){
     // Правая ладонь переносит часть веса на бедро.
     const support=ramp(t,.52,1);
     const palm=shift(j.leg,13,-54);
     j.elbow=shift(j.shoulder,-6+167*support,121-48*support);
     j.wrist=vector(bone(j.elbow,117,mix(.06+.13*sin(PI*t),.65,support)),palm,support);
     j.grip=forearm(j)+.264*support;
     const p=Hands.motion(q,false);
     j.fingers={...p,palm:'knee',touch:support,roll:.91*support,flex:0,bow:.82*support};
   }else{
     const swing=.082*sin(PI*ramp(f,397,437));
     const reach=ramp(f,342,375);
     arm(j,mix(-.162,.237,t)-swing,mix(.126,.407,t)-swing,
       139-11*t,127-3*t,.08+.27*t-swing);
     closeFingers(q,j,reach);
   }
 }
 // Можно сменить работу рук, оставив маршрут, положение таза и реплику.
 function seatCue(q){
   const f=q.frame,style=q.seatHands,v=q.variant;
   const watch=v==='bend',weight=v==='seated';
   const peak=watch?188:weight?161:173;
   const open=watch?[173,189,201,218]:weight?[141,158,166,183]:[144,166,181,194];
   const pulse=([a,b,c,d])=>ramp(f,a,b)*(1-ramp(f,c,d));
   let brace=style==='brace'?ramp(q.u,.075,.68):0;
   if(watch)brace*=1-pulse([145,159,171,192]);
   if(weight)brace*=1-ramp(f,162,183);
   const offer=style==='talk'?pulse(open):0;
   const address=style==='talk'?pulse(open.map(n=>n-3)):0;
   const beat=Math.sin(PI*ramp(f,peak-7,peak+9));
   const slide=pulse(weight?[152,164,258,283]:watch?[158,175,213,239]:[151,161,169,182]);
   const target=point(209,-seat-35,115);
   const far=point(211,-seat-34,-158);
   return {brace,offer,address,beat,slide,target,far};
 }
 function watchArm(q,j){
   const t=q.face.watch;
   if(!t||!j.near)return;
   // Циферблат остаётся на месте, когда кисть слегка сгибается.
   arm(j,.54,1.82,122,123,1.66,t);
   const p=j.fingers;
   j.fingers={...p,palm:t>.52?'watch':p.palm,
     touch:t>.52?ramp(t,.52,.97):p.touch*(1-ramp(t,0,.48)),roll:mix(p.roll,.22,t),bow:mix(p.bow,.19,t),
     curl:p.curl.map(c=>mix(c,.83,t)),thumb:mix(p.thumb,.67,t),flex:mix(p.flex,0,t)};
 }
 function seatedArms(q,j){
   if(q.frame<162||!j.near)return;
   const f=q.frame,t=ramp(f,165,195);
   const weight=q.curlWeight;
   const lift=ramp(f,208,235);
   const depart=ramp(f,289,317);
   // На сгибании грифом служат ручки сумки. На ходу плечо
   // компенсирует вес, поэтому размах загруженной руки меньше.
   const step=q.travel?.145*cos(PI*(q.u-.12))*q.power:0;
   const bounce=.044*sin(PI*ramp(f,388,416));
   const upper=mix(.254-.12*lift,-.138,depart)+step-bounce;
   const lower=mix(.766-.12*lift+1.91*weight,.14,depart)+step-bounce;
   arm(j,upper,lower,113+10*lift+10*depart,115+5*lift+6*depart,
     lower-.18*(1-depart)-.18*weight,t);
   closeFingers(q,j,t);
 }
 // При приседе правая ладонь опирается на колено, левая берёт сумку.
 // Сначала распрямляем локоть, затем подворачиваем пальцы.
 // Плечо движется с корпусом. Локоть и кисть задаём относительно него,
 // в плоскости проекции, с учётом сокращения руки в глубину.
 function pickupArms(q,j){
   const f=q.frame,u=q.u,reach=q.reach||0;
   const upper=j.shoulder;
   if(!j.near){
     const touch=ramp(u,.30,.78);
     const sway=sin(PI*ramp(u,.025,.79));
     const free=shift(upper,-6-4*sway,121-9*sway);
     const palm=shift(j.leg,36-7*reach,-53+3*reach);
     const elbow=shift(palm,55+6*reach,-45+5*reach);
     j.elbow=vector(free,elbow,touch);
     j.wrist=vector(bone(free,117,.06+.31*sway),palm,touch);
     const fore=Math.atan2(j.elbow[0]-j.wrist[0],j.wrist[1]-j.elbow[1]);
     j.grip=mix(fore,1.095-.11*reach,touch);
     const p=Hands.motion(q,false);
     j.fingers={...p,palm:'knee',touch,roll:mix(p.roll,.95,touch),bow:mix(p.bow,1.06,touch),
       flex:p.flex*(1-touch),curl:p.curl.map((c,i)=>mix(c,.14+.05*i+.04*reach,touch))};
     return;
   }
   const lower=ramp(u,.09,.81);
   const arm=ramp(f,301,318),open=ramp(f,304,321);
   const carry=ramp(f,336,361),lag=ramp(f,338,362);
   const lift=sin(PI*lower);
   const upAngle=mix(mix(-.162,0,lower)+.052*lift,.508-.644*carry,arm);
   const downAngle=mix(mix(.126,1.51,lower)+.07*lift,.97-.851*lag,open);
   j.elbow=bone(upper,mix(139-14*lower,108+25*carry,arm),upAngle);
   j.wrist=bone(j.elbow,mix(127-36*lower,107+19*lag,open),downAngle);
   j.grip=downAngle-mix(.034+.26*lower,.345-.245*lag,open);
   closeFingers(q,j,reach);
 }
 // В двух тормозных шагах постепенно меняется вынос локтя и колена
 // в глубину. Опора уже рассчитана один раз на обе проекции.
 function project(q){
   const o=Angles.project(q,cam);
   if(q.runWeight!=null){
     const other=Angles.project({...q,run:!q.run},cam);
     const t=q.run?1-q.runWeight:q.runWeight;
     for(const k of ['hip','chest','neck','head'])o[k]=vector(o[k],other[k],t);
     for(const k of ['yaw','roll'])o[k]=mix(o[k],other[k],t);
     for(const [i,j] of o.joints.entries()){
       const b=other.joints[i];
       for(const k of ['root','leg','shoulder','elbow','wrist'])j[k]=vector(j[k],b[k],t);
       j.grip=mix(j.grip,b.grip,t);
     }
   }
   if(q.bend){
     const nod=Math.max(0,-q.sway);
     o.head[0]+=nod*24;o.head[1]+=nod*17;
   }
   for(const [i,j] of o.joints.entries()){
     const source=q.joints[i];
     if(source.fingers)j.fingers=source.fingers;
     if(q.hinge!=null)tiltArms(q,j);
     else if(q.bend==='squat')pickupArms(q,j);
     else if(q.bend==='sit'){
       if(!j.near&&q.lean)j.shoulder=shift(j.shoulder,41*q.lean,17*q.lean);
       SeatHands.pose(q,j,q.seatCue);
       if(j.near){
         watchArm(q,j);
         const {offer,beat}=q.seatCue;
         if(offer)SeatHands.offer(j,offer,beat);
       }
     }
     if(q.variant==='seated')seatedArms(q,j);
     // В наклоне дальнее плечо уходит за грудь, оставаясь под воротом.
     const fold=q.hinge||0;
     if(!i&&fold>0)j.shoulder=shift(j.shoulder,41*fold,17*fold);
   }
   return o;
 }
 // Камера следует за перемещением по полу. Между проходами она стоит
 // на месте, поэтому наклон головы или сдвиг таза не двигает скамью.
 function target(f){
   if(f<=20)return point(before+walkIn-rate*f/10,0,lane);
   if(f<43)return point(brake(f).x,0,lane);
   if(f<=95)return point(Gait.sample(id,(f-43)/13,'travel').x+before,0,lane);
   if(f<121)return point(0,0,lane*(1-ramp(f,97,119)));
   if(f<211)return point(0,0);
   if(f<=276)return point(Gait.sample(id,(f-211)/13-1,'travel').x-step*.5-Gait.stance,0);
   return point(after,0);
 }
 const route=Array.from({length:modes.squat.total},(_,f)=>{
   const [x,y]=target(f);
   const ahead=-50+107*ramp(f,78,111)-93*ramp(f,207,238);
   return [x+ahead,y];
 });
 function layout(w,h,variant=main){
   const scale=Math.min(w/680,h/1030);
   return {combo:true,w,h,variant,ox:w/2,oy:h*.5+421*scale,scale};
 }
 function camera(scene,frame,variant=scene.variant){
   const {ox,oy,scale}=scene;
   const [x,y]=route[routeFrame(frame,variant)];
   return {...scene,ox:ox-x*scale,oy:oy-y*scale};
 }
 const objectLine='#384043';
 function polygon(g,pts,color,edge=objectLine,n=2.7){
   g.beginPath();g.moveTo(...pts[0]);for(const pt of pts.slice(1))g.lineTo(...pt);g.closePath();
   g.fillStyle=color;g.fill();if(edge){g.lineWidth=n;g.strokeStyle=edge;g.stroke()}
 }
 function bench(g){
   const p=(x,z,y=0)=>point(x,y-seat,z);
   for(const z of [-332,75]){
     for(const x of [259,108]){
       polygon(g,[p(x,z,12),p(x+25,z,12),p(x+28,z,seat),p(x+2,z,seat)],'#778785');
       polygon(g,[p(x,z,12),p(x,z+19,12),p(x+2,z+20,seat),p(x+2,z,seat)],'#526161');
     }
     polygon(g,[p(83,z+17),p(300,z+17),p(300,z+17,35),p(83,z+17,35)],'#909b95');
   }
   for(const x of [222,146,70]){
     const a=-412,b=154;
     polygon(g,[p(x,a),p(x,b),p(x,b,21),p(x,a,21)],'#ae7850');
     polygon(g,[p(x,b),p(x+72,b),p(x+72,b,21),p(x,b,21)],'#bc885d');
     polygon(g,[p(x,a),p(x+72,a),p(x+72,b),p(x,b)],'#e4b47c');
   }
 }
 const gripPoint=o=>{
   const p=Hands.pose(o.q,o.joints[1],'quarter');
   return Hands.toWorld(p,[0,48]);
 };
 const rests=new Map();
 function resting(variant){
   if(!rests.has(variant)){
     const floor=point(variant==='seated'?-91:after-172,0,131)[1];
     const grip=gripPoint(project(sample(modes[variant].lock,variant)));
     rests.set(variant,{grip,drop:floor-grip[1]});
   }
   return rests.get(variant);
 }
 function anchor(o){return o.q.lifted?gripPoint(o):resting(o.q.variant).grip.slice()}
 function bag(g,o){
   const q=o.q,spec=modes[q.variant];
   const [x,y]=anchor(o);
   const slack=9*(1-ramp(q.frame,spec.contact+2,spec.lock+1));
   const {drop}=resting(q.variant);
   const swing=q.travel&&q.locked?.087*sin(PI*(q.u-.15))*q.power:0;
   const sway=sin(PI*ramp(q.frame,spec.lift+2,spec.lift+38))*.048+swing;
   g.save();g.translate(x,y);g.rotate(sway);
   const ink='#362c29';
   for(const d of [4,-5]){
     const strap=new Path2D();strap.moveTo(-44+d,drop-92);
     strap.quadraticCurveTo(-13+d+slack,12+slack,-7+d,1+slack);
     strap.quadraticCurveTo(d,-4+slack,9+d,1+slack);strap.quadraticCurveTo(20+d-slack,13,44+d,drop-92);
     Hands.path(g,strap,null,ink,12);Hands.path(g,strap,null,'#f9d697',6.6);
   }
   g.translate(0,drop);
   polygon(g,[[-71,-93],[45,-88],[71,-100],[-47,-106]],'#a5683f',ink);
   for(const [x,a] of [[-26,-.32],[27,.27]]){
     g.save();g.translate(x,-87);g.rotate(a);
     Hands.path(g,'M0 -7 C-26 -21 -16 -37 -9 -27 Q-13 -44 -2 -43 Q7 -43 4 -29 Q13 -39 17 -31 Q23 -20 0 -7Z','#94a536',ink,2.4);
     Hands.path(g,'M-13 9 Q-19 -14 -6 -19 Q13 -24 13 -7 L9 14Z','#fc9123',ink,2.4);
     g.restore();
   }
   polygon(g,[[44,-88],[71,-100],[77,-15],[49,0]],'#ce894b',ink);
   Hands.path(g,'M-71 -93 Q-17 -86 45 -88 L49 0 Q-16 0 -76 -4Z','#ffc67c',ink,2.8);
   Hands.path(g,'M-63 -83 Q-21 -78 38 -79',null,'#d39055',2.4);
   g.restore();
 }
 function draw(g,q,img,scene,guide=false){
   const o=project(q),cameraFrame=camera(scene,q.frame,q.variant);
   if(scene.detail){
     // Крупный план следует за центром головы. Для экспорта остаётся
     // исходная камера всего плана.
     const r=o.roll*.63-.016-.072*(q.runWeight??+q.run)+q.nod;
     const scale=Math.min(scene.w/343,scene.h/381);
     const x=o.head[0]-11*cos(r)+94*sin(r),y=o.head[1]-11*sin(r)-94*cos(r);
     g.save();g.translate(scene.w*.50-scale*x,scene.h*.447-scale*y);g.scale(scale,scale);
     Angles.paint(g,o,img,guide,false,bag);g.restore();return;
   }
   const {ox,oy,scale}=cameraFrame;
   g.save();g.translate(ox,oy);g.scale(scale,scale);
   g.lineCap='round';g.lineJoin='round';
   bench(g);
   if(guide){
     g.fillStyle='#748783';
     for(let i=-15;i<=33;i++){
       const [x,y]=point(i*100,0,88);
       g.beginPath();g.ellipse(x,y,3.8,2.3,0,0,2*PI);g.fill();
     }
   }
   Angles.paint(g,o,img,guide,'#34443718',bag);
   g.restore();
 }
 return {id,modes,main,url,valid,page,performance,sample,project,layout,camera,point,anchor,gripPoint,draw};
})();
