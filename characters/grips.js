// Крупные планы Эмиля. Координаты линий заданы в системе листа emil/hands.png.
// Отдельно двигаются запястье, три пальца, большой палец, предмет и его свободный конец.
'use strict';
const GripArt=(()=>{
 const {sin,cos,PI}=Math;
 const mix=(a,b,t)=>a+(b-a)*t;
 const ease=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
 const ramp=(f,a,b)=>ease((f-a)/(b-a));
 const hold=(f,a,b,c,d)=>ramp(f,a,b)*(1-ramp(f,c,d));
 const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 const plus=([x,y],[a,b])=>[x+a,y+b];
 const ink='#0a080b',blue='#242840',trim='#20243a',orange='#ff8b0e';
 const skin='#b87241',shade='#9f5a32',light='#b97543';
 const drawPath=(g,d,body=skin,w=5.1,edge=ink)=>Hands.path(g,d,body,edge,w);
 const stroke=(g,d,color=ink,w=5)=>Hands.path(g,d,null,color,w);
 const fill=(g,d,color)=>Hands.path(g,d,color,null);
 const path=(p,close=true)=>'M'+p.slice(0,2).join(' ')+' C'+p.slice(2).join(' ')+(close?'Z':'');
 const table={
   bag:{match:[24,93,76,351],center:[311,245],wrist:[211,285],scale:.275,defaultHand:'right',frame:[180,279,7]},
   tube:{match:[22,618,244,354],center:[824,410],wrist:[711,467],scale:.308,defaultHand:'right',frame:[198,268,-4]},
   dumbbell:{match:[43,1043,184,453],center:[1260,375],wrist:[1254,525],scale:.335,defaultHand:'left',frame:[199,256,-6]}
 };
 function layout(type,w,h){
   const [width,height,y]=table[type].frame,scale=Math.min(w/width,h/height);
   return {w,h,ox:w/2,oy:h/2+y*scale,scale};
 }
 // На листе большой палец за ручками сумки и перед мундштуком.
 // Первый узел каждой кривой задаёт конец пальца и маркер для экспорта.
 const fingers={
   bag:[
     [284,201, 284,172,323,159,356,162, 393,164,397,205,376,221, 358,237,326,235,300,224, 290,220,284,213,284,201],
     [280,246, 281,215,315,205,355,208, 397,211,397,252,374,267, 349,281,324,280,294,268, 285,265,280,257,280,246],
     [281,284, 283,251,317,249,351,257, 399,267,380,312,346,325, 341,296,338,309,299,306, 285,304,280,296,281,284]
   ],
   tube:[
     [793,358, 796,323,835,319,868,327, 911,335,909,381,882,390, 855,397,822,395,804,387, 795,383,791,371,793,358],
     [788,410, 788,388,808,378,872,383, 906,385,912,424,883,438, 864,449,817,445,801,435, 792,431,787,423,788,410],
     [784,466, 785,441,801,432,817,440, 860,454,886,427,891,458, 897,491,870,502,817,493, 795,490,783,479,784,466]
   ]
 };
 const relaxed={
   bag:[
     [273,226, 290,207,362,186,400,188, 434,189,432,226,402,231, 366,232,314,260,295,250, 282,249,269,245,273,226],
     [274,262, 292,252,384,220,425,229, 454,234,451,265,430,270, 379,273,339,284,303,292, 282,294,271,281,274,262],
     [259,296, 284,285,358,269,393,273, 430,276,425,312,404,316, 361,319,316,331,280,325, 261,321,254,310,259,296]
   ],
   tube:[
     [859,354, 860,333,878,321,900,326, 924,330,938,353,926,374, 915,395,894,391,873,381, 863,377,858,365,859,354],
     [851,409, 854,386,869,377,896,380, 926,383,930,410,914,427, 903,442,875,437,861,430, 853,426,851,417,851,409],
     [841,457, 842,437,858,424,886,428, 916,431,922,462,902,482, 891,491,862,488,851,480, 842,475,840,464,841,457]
   ]
 };
 function digit(type,i,bend,[dx,dy]){
   const row=blend(relaxed[type][i],fingers[type][i],bend);
   const arc=sin(PI*bend);
   if(type==='bag'){
     // Перед обхватом палец обращён к камере торцом.
     return row.map((n,k)=>n+(k%2?dy+(i-1)*10*arc:dx+arc*(k<6||k>16?46:10)));
   }
   return row.map((n,k)=>n+(k%2?dy+(i-1)*7*arc:dx+arc*(k<4||k>17?-5:6)));
 }
 function sample(id,type,f,side){
   const bag=type==='bag',bar=type==='dumbbell',spec=table[type];
   const sign=side===spec.defaultHand?1:-1;
   const curl=[0,1,2].map(i=>bar?hold(f,7-i,17-i,68+i,78+i):
     bag?hold(f,6-i,17-i,68+i,78+i):hold(f,6-i,17-i,59+i,70+i));
   const pressure=bar?hold(f,10,19,66,76):bag?hold(f,11,19,67,76):hold(f,11,22,54,67);
   const reach=bar?hold(f,0,15,68,83):bag?hold(f,0,14,67,81):hold(f,0,6,69,75);
   const hand=Hands.create(id,side,{...Hands.neutral(),curl:curl.map(u=>mix(.23,.98,u)),thumb:mix(.09,.95,pressure),fan:0});
   const q={id,type,f,side,sign,hand,pressure,reach,curl,spec};
   const {center:[cx,cy],wrist:[wx,wy],scale}=spec;
   let wrist,points;
   if(bar){
     const rise=hold(f,20,42,47,69);
     q.tilt=.035+.116*rise;q.rotation=q.tilt-.151;
     q.anchor=[0,-9-39*rise];
     q.knuckles=barKnuckles(q);
     wrist=[wx+q.knuckles.dx,wy+q.knuckles.dy];
     points=q.knuckles.tips;
     q.band=sign*(PI+q.tilt);
     q.angle=q.band;
   }else{
     if(bag){
       q.load=hold(f,24,40,48,65);q.taut=hold(f,17,24,65,70);
       q.anchor=[9,-60-54*scale*q.taut-27*q.load];q.tilt=0;
       q.rotation=0;
     }else{
       const lift=hold(f,19,38,43,59);
       q.anchor=[6+14*lift,6-22*lift];q.tilt=.119+.211*hold(f,22,42,45,60);
       q.rotation=q.tilt-.119;
     }
     const dx=-(bag?188:62)*(1-reach),dy=bag?15*(1-reach)-27*sin(PI*reach):-14*(1-reach);
     wrist=[wx+dx,wy+dy];
     q.shift=[dx,dy];q.swing=(1-reach)*.135-(bag?.081*q.load:.035*pressure);
     q.rows=curl.map((c,i)=>digit(type,i,c,q.shift));
     q.thumb=thumbShape(type,pressure);
     points=[plus(q.thumb.slice(0,2),q.shift),...q.rows.map((p,i)=>{
       if(!bag)return p.slice(0,2);
       const from=[[425,206],[446,248],[417,295]][i];
       const tip=blend(from,fingers.bag[i].slice(0,2),curl[i]);
       tip[1]+=sin(PI*curl[i])*(i-1)*10;
       return plus(tip,q.shift);
     })];
     q.band=sign*(q.rotation-2.16+q.swing);
     q.angle=q.band+sign*.055*(1-pressure);
   }
   // При обхвате грифа крупно видна тыльная сторона. Поворот
   // кисти с ручками и трубкой уводит корпус часов в профиль.
   hand.watchYaw=bar?-.22+q.rotation:
     1.13+.47*pressure+.26*q.swing-(bag?.32*q.load:.38*q.rotation);
   const a=cos(q.rotation),b=sin(q.rotation);
   const world=([x,y])=>[sign*(q.anchor[0]+scale*(a*(x-cx)-b*(y-cy))),q.anchor[1]+scale*(b*(x-cx)+a*(y-cy))];
   q.wrist=world(wrist);q.tips=points.map(world);
   return q;
 }
 // Манжета и шов повернуты относительно руки, а не относительно холста.
 function sleeve(g,q){
   const {wrist:[x,y]}=q.spec;
   g.save();g.translate(x+q.shift[0],y+q.shift[1]);g.rotate(q.swing);g.translate(-211,-285);
   const arm='M-3800 2530 L-40 343 C24 305 51 292 78 271 C109 247 136 238 174 255 L212 352 C194 412 103 421 52 462 L-3800 2720Z';
   drawPath(g,arm,blue,5.3);g.save();g.clip(new Path2D(arm));
   fill(g,'M-40 454 C80 390 149 359 171 329 L199 357 C189 387 129 415 52 459 L-40 516Z','#1d2138');
   for(let i=0;i<3;i++){
     g.save();g.translate(5*i,25*i);
     stroke(g,'M-3800 2545 L-21 347 C18 324 55 311 89 281 C113 258 132 254 163 261',orange,10.6);
     g.restore();
   }
   g.restore();stroke(g,arm,ink,5.3);
   drawPath(g,'M157 253 C167 248 185 223 205 228 Q232 233 252 309 Q254 349 212 362 C179 377 144 319 149 281 Q149 261 157 253Z',trim,5.2);
   g.restore();
 }
 function watch(g,x,y,angle,yaw){
   g.save();g.translate(x,y);g.rotate(angle);
   g.scale(2.94,2.94);
   Hands.dial(g,yaw,ink);
   g.restore();
 }
 function thumbShape(type,t){
   // От кончика к перепонке и обратно вдоль ребра большого пальца.
   if(type==='bag')return blend(
     [358,158, 365,183,337,182,316,191, 294,200,287,214,278,229, 247,249,218,238,202,229, 214,212,217,185,256,166, 288,151,350,123,358,158],
     [325,173, 334,198,308,216,287,226, 278,237,259,245,249,258, 228,258,210,244,202,229, 219,223,218,156,270,141, 293,135,317,147,325,173],t);
   return blend(
     [804,299, 806,325,783,324,769,345, 766,386,758,391,746,400, 729,429,712,433,700,422, 715,397,694,350,732,312, 751,291,801,264,804,299],
     [855,350, 858,373,831,378,801,372, 806,400,786,434,757,445, 730,458,712,435,700,422, 715,414,707,351,757,320, 793,295,853,324,855,350],t);
 }
 function back(g,q){
   const bag=q.type==='bag';
   g.save();g.translate(...q.shift);
   if(bag){
     // Верх хвата образует основание большого пальца. Отдельной дуги над указательным нет.
     const p=blend([201,229, 235,216,268,217,305,211, 336,206,363,224,367,245,
       375,286,342,314,283,318, 262,325,246,326,237,333, 207,313,189,272,201,229],
       [201,229, 235,209,238,160,301,165, 336,169,364,182,364,205,
       375,304,340,288,278,322, 267,327,249,321,237,333, 207,313,189,272,201,229],q.curl[0]);
     drawPath(g,path(p),skin);
   }else{
     drawPath(g,'M699 423 C733 394 714 343 773 324 Q820 307 873 331 Q897 381 862 448 C832 487 794 515 757 514 L746 522 Q696 488 699 423Z',skin);
   }
   g.save();if(!bag)g.translate(499,184);
   fill(g,'M224 315 C238 303 249 312 278 293 L285 306 Q265 318 253 320 L237 328Z',shade);
   g.restore();
   if(bag)thumb(g,q);
   g.restore();
 }
 function thumb(g,q){
   const p=q.thumb,bag=q.type==='bag';
   // В месте перехода от основания пальца к ладони линия прерывается.
   fill(g,path(p),skin);
   stroke(g,'M'+p.slice(18,20).join(' ')+' C'+p.slice(20).join(' ')+' '+p.slice(2,8).join(' '),ink,5.1);
   if(bag){
     const u=ramp(q.pressure,0,.7);
     g.save();g.globalAlpha*=1-u;
     fill(g,'M'+p.slice(6,8).join(' ')+' Q'+(p[8]+8)+' '+p[9]+' '+(p[12]+10)+' '+(p[13]-8)+' Q'+(p[8]+11)+' '+(p[9]+3)+' '+(p[6]+3)+' '+p[7]+'Z',ink);
     g.restore();
   }else{
     fill(g,'M'+p.slice(6,8).join(' ')+' C'+p.slice(8,14).join(' ')+' C'+[p[10]+4,p[11]+3,p[8]+4,p[9]+3,p[6]+3,p[7]-2].join(' ')+'Z',ink);
     const [a,b]=p.slice(6,8);
     fill(g,'M'+a+' '+b+' q-17 -2 -27 -15 q12 9 28 10Z',ink);
   }
 }
 // На открытой ладони межпальцевая линия заканчивается у основания пальца.
 // По мере сгиба продлеваем ту же кривую до кончика и замыкаем контур.
 function fingerEdge(row,t){
   const p=new Path2D();p.moveTo(row[0],row[1]);
   for(let i=0;i<4;i++){
     const n=i*6,u=Math.max(0,Math.min(1,t-i));
     if(!u)break;
     if(u===1){p.bezierCurveTo(...row.slice(n+2,n+8));continue}
     const [a,b,c,d]=[0,2,4,6].map(k=>row.slice(n+k,n+k+2));
     const l=blend(a,b,u),m=blend(b,c,u),r=blend(c,d,u);
     const A=blend(l,m,u),B=blend(m,r,u);
     p.bezierCurveTo(...l,...A,...blend(A,B,u));
   }
   return p;
 }
 function closeHand(g,q){
   sleeve(g,q);
   back(g,q);
   const behind=q.type==='tube'&&q.reach<.84;
   if(q.type==='bag')shopping(g,q);
   else if(!behind)hose(g,q);
   if(q.type==='tube'&&q.pressure>.8){
     g.save();g.globalAlpha*=ramp(q.pressure,.8,1);
     fill(g,'M783 404 L812 407 L809 467 L783 465Z',skin);g.restore();
   }
   for(let i=0;i<3;i++){
     const row=q.rows[i];
     fill(g,path(row),skin);
     if(q.type==='bag'&&q.curl[i]<1){
       const end=mix(i===2?3.11:2.55,4,ramp(q.curl[i],.14,.65));
       stroke(g,fingerEdge(row,end),ink,5.1);
     }else stroke(g,path(row),ink,5.1);
     const [x,y]=row;
     if(i===2&&q.type==='bag'&&q.curl[i]>.7){
       g.save();g.globalAlpha*=ramp(q.curl[i],.7,1);
       const [a,b]=row.slice(12,14),[c,d]=row.slice(18,20);
       g.save();g.clip(new Path2D(path(row)));
       fill(g,'M'+(x+2)+' '+(y+6)+' Q'+(c+44)+' '+(d-10)+' '+(a+14)+' '+(b-9)+' L'+(a+6)+' '+(b+6)+' L'+(x-1)+' '+(b+4)+'Z',shade);
       g.restore();
       stroke(g,path(row),ink,5.1);g.restore();
     }
   }
   if(q.type==='bag'&&q.curl[2]>.93){
     g.save();g.globalAlpha*=ramp(q.curl[2],.93,1);g.translate(...q.shift);
     fill(g,'M312 303 Q332 302 343 308 Q335 307 329 309 L308 309Z',ink);
     g.restore();
   }
   if(behind)hose(g,q);
   if(q.type==='tube'){
     g.save();g.translate(...q.shift);thumb(g,q);g.restore();
   }
   if(q.hand.watch){
     const [x,y]=q.spec.wrist;
     watch(g,x+q.shift[0]+5,y+q.shift[1]-3,1.02+q.swing,q.hand.watchYaw);
   }
 }
 function leaves(g,x,y,angle,k,alt){
   g.save();g.translate(x,y);g.rotate(angle);g.scale(k,k);
   const c=alt?'#7b930d':'#92a713';
   drawPath(g,'M0 10 C-13 -6 -37 3 -59 -30 C-79 -59 -53 -64 -34 -50 C-56 -81 -31 -101 -12 -80 C-17 -111 24 -118 29 -89 Q30 -82 27 -74 C63 -92 83 -54 60 -34 C65 -11 46 -9 36 -6 L12 10Z',c,4.1);
   fill(g,'M-49 -26 Q-21 -23 -7 -12 Q-6 -46 7 -59 Q5 -33 17 -18 Q36 -31 50 -30 L18 3 L-2 5Z','#627611');
   fill(g,'M-37 -62 Q-21 -62 1 -21 Q17 -67 31 -62 Q12 -43 4 -14 L13 3 L5 4 Q-12 -43 -37 -62Z','#40510c');
   g.restore();
 }
 function carrot(g,x,y,angle,k){
   g.save();g.translate(x,y);g.rotate(angle);g.scale(k,k);
   drawPath(g,'M-32 89 C-39 49 -52 4 -23 -16 C-3 -29 34 -20 36 11 Q37 47 28 93Z','#f78c12',5);
   fill(g,'M-35 33 C-39 -8 -18 -21 3 -17 Q-28 -8 -20 50 L-29 47Z','#dc7013');
   fill(g,'M-32 7 Q-16 7 -8 16 Q-22 12 -33 11Z M28 28 Q15 27 3 35 Q21 31 30 33Z','#a14e12');
   g.restore();
 }
 function shopping(g,q){
   const slack=1-q.taut,dy=54*slack;
   // Сумка поднимается только после натяжения. До этого дно не сдвигается.
   g.save();g.translate(0,-dy);
   drawPath(g,'M120 603 Q323 566 475 601 L470 679 H123Z','#b87948');
   leaves(g,214,561,-.42,1.05,false);leaves(g,261,570,-.13,.96,true);
   leaves(g,402,568,.39,.87,true);leaves(g,330,565,.12,.98,false);
   leaves(g,250,577,-.03,.82,false);leaves(g,370,575,.34,.81,true);
   carrot(g,193,591,-.26,.91);carrot(g,249,576,-.04,.98);
   carrot(g,407,607,.35,.9);carrot(g,337,584,.1,1.02);
   g.restore();
   const handle=()=>{
     const p=new Path2D();p.moveTo(216,629-dy);
     p.bezierCurveTo(243-42*slack,523-dy,270-43*slack,390-dy*.31,296,283-9*slack);
     p.quadraticCurveTo(312,261-10*slack,321,284-8*slack);
     p.bezierCurveTo(337+48*slack,371-dy*.32,354+44*slack,497-dy,380,630-dy);
     stroke(g,p,ink,39);stroke(g,p,'#ffe0ab',29);
   };
   handle();
   g.save();g.translate(0,-dy);
   drawPath(g,'M120 601 C182 613 346 617 475 599 C479 685 524 804 502 871 C486 928 449 938 403 936 Q294 936 190 931 C115 929 90 888 90 811 C91 749 112 657 120 601Z','#facb96',5.5);
   fill(g,'M94 829 C115 898 144 891 173 890 C237 886 264 920 320 906 Q451 917 504 821 C502 896 463 935 404 933 Q296 934 175 927 C124 922 97 889 94 829Z','#dc9f67');
   fill(g,'M124 605 Q240 619 472 604 Q461 630 439 660 Q450 635 446 622 Q436 656 453 757 Q432 673 426 627 Q251 648 148 623 Q126 671 109 710Z','#e7b27d');
   fill(g,'M135 631 Q181 675 237 644 Q178 688 135 631Z M316 631 Q351 699 391 718 Q337 709 316 631Z M230 656 Q201 706 178 788 Q206 729 230 656Z','#df9e65');
   g.restore();
 }
 function hose(g,q){
   // Отставание нижней части шланга при подъёме мундштука.
   const lag=hold(q.f,23,43,48,68),s=(q.tilt-.119)*560-108*lag;
   const body='M868 131 L805 465 C790 597 792 659 '+(716+s)+' 742 C'+(641+s)+' 820 '+(650+s)+' 910 '+(686+s)+' 1000 Q'+(800+s)+' 1380 '+(520+s)+' 1980';
   stroke(g,body,ink,40);stroke(g,body,'#039e8f',30);
   stroke(g,'M804 490 Q792 586 784 608','#2dbdaa',5.3);
   stroke(g,'M877 144 L818 465','#007d71',7.4);
   stroke(g,'M854 148 L846 201 M837 225 L823 304','#47cebc',6);
   for(const [x,y,a] of [[868,127,0],[857,193,.045],[852,216,.086]]){
     g.save();g.translate(x,y);g.rotate(.15+a);
     drawPath(g,'M-18 9 Q-22 7 -20 -6 Q-18 -14 2 -12 Q22 -13 19 -3 V8 Q16 13 -18 9Z','#008c7d',4.7);
     stroke(g,'M-13 3 L-12 -5','#27baab',4.6);g.restore();
   }
 }
 // На грифе видна тыльная сторона ладони. Суставы выступают по очереди.
 function barKnuckles(q){
   const [a,b,c]=q.curl,t=q.reach;
   const dy=201*(1-t),dx=-16*(1-t);
   const rises=[(1-a)*17,(1-b)*19,(1-c)*16];
   const p=[[1210,289],[1267,293],[1314,302]].map(([x,y],i)=>[x+(i-1)*4*(1-t),y+dy-rises[i]]);
   const thumb=[1317+32*(1-t),378+168*(1-t)];
   const tips=[thumb,...p.map(([x,y])=>[x+dx,y])];
   return {tips,p,thumb,dx,dy};
 }
 function weight(g,q){
   drawPath(g,'M1068 472 C1013 455 1019 336 1052 263 Q1080 205 1118 213 L1173 220 L1132 485Z','#3b3839',5.5);
   drawPath(g,'M1167 220 C1211 218 1215 329 1191 397 C1172 462 1145 493 1115 483 C1071 469 1076 387 1096 319 C1111 262 1139 222 1167 220Z','#252326',5.2);
   const {p:[A,B,C],dx,dy,thumb:[tx,ty]}=q.knuckles;
   // Большой палец с дальней стороны грифа. При подходе его край ещё виден.
   const thumb=new Path2D();
   thumb.moveTo(1262+dx,464+dy);
   thumb.bezierCurveTo(1304+dx,455+dy,tx-25,ty+1,tx,ty);
   thumb.bezierCurveTo(tx+27,ty-1,tx+20,ty+44,tx+3,ty+74);
   thumb.quadraticCurveTo(1320+dx,527+dy,1263+dx,473+dy);
   thumb.closePath();drawPath(g,thumb,shade);
   drawPath(g,'M1163 326 L1425 354 L1401 430 L1150 400 C1129 396 1135 323 1163 326Z','#5a5658');
   fill(g,'M1143 379 L1378 405 V425 L1150 397 Q1144 395 1143 379Z','#494649');
   g.save();g.translate(dx,0);
   const [x,y]=A,[u,v]=B,[r,s]=C;
   const [i,j,k]=q.curl;
   const a=[x+26,y+12+35*(1-i)],b=[u+25,v+10+36*(1-j)];
   g.save();g.translate(0,dy);
   const arm='M456 4280 L1123 804 C1140 712 1153 623 1190 598 Q1201 578 1210 554 L1301 562 Q1323 604 1299 718 L574 4280Z';
   drawPath(g,arm,blue);
   g.save();g.clip(new Path2D(arm));
   for(let i=0;i<3;i++){
     g.save();g.translate(23*i,4*i);
     stroke(g,'M1216 585 C1175 639 1175 688 1144 827 L480 4240',orange,13);g.restore();
   }
   g.restore();stroke(g,arm);
   g.restore();
   const baseY=463+dy;
   const p=new Path2D();p.moveTo(1214,baseY);
   p.bezierCurveTo(1197,445+dy,1163,399+dy,1167,363+dy);
   p.bezierCurveTo(1172,336+dy,x-26,y+1,x,y);
   p.bezierCurveTo(x+mix(21,12,i),y,a[0]-mix(2,6,i),a[1]-mix(29,9,i),...a);
   p.bezierCurveTo(a[0]+mix(3,7,j),a[1]-mix(28,9,j),u-mix(23,15,j),v,u,v);
   p.bezierCurveTo(u+mix(21,12,j),v,b[0]-mix(2,8,j),b[1]-mix(27,8,j),...b);
   p.bezierCurveTo(b[0]+mix(1,5,k),b[1]-mix(28,6,k),r-mix(21,12,k),s,r,s);
   p.bezierCurveTo(r+mix(30,24,k),s-1,1342,349+dy,1334,406+dy);
   p.bezierCurveTo(1342,445+dy,1327,469+dy,1319,483+dy);
   p.quadraticCurveTo(1313,509+dy,1312,572+dy);
   p.lineTo(1201,559+dy);p.lineTo(1214,baseY);p.closePath();
   drawPath(g,p,light);
   g.save();g.translate(0,dy);
   fill(g,'M1319 397 Q1334 451 1308 479 L1302 513 L1290 511 Q1316 449 1319 397Z',shade);
   g.restore();
   for(const [i,[m,n]] of [a,b].entries()){
     const endY=n+mix(44,59,q.curl[i]);
     const endX=m-mix(11,21,q.curl[i]);
     fill(g,'M'+(m-2)+' '+(n-2)+' Q'+(endX-1)+' '+(n+22)+' '+endX+' '+endY+' Q'+(m-9)+' '+(n+18)+' '+(m+3)+' '+(n+1)+'Z',ink);
   }
   g.save();g.translate(0,dy);
   drawPath(g,'M1184 605 Q1187 554 1205 544 L1307 552 Q1322 565 1308 626 C1287 603 1226 604 1184 605Z',trim);
   g.restore();
   if(q.hand.watch)watch(g,1254,525+dy,.155,q.hand.watchYaw);
   g.restore();
   drawPath(g,'M1328 336 L1380 342 L1369 419 L1317 415 C1298 413 1300 380 1309 355 Q1316 333 1328 336Z','#4a4648');
   fill(g,'M1308 389 L1355 395 L1353 415 L1317 412 Q1308 412 1308 389Z','#39363b');
   drawPath(g,'M1342 438 C1341 336 1372 227 1417 234 L1454 244 C1522 252 1522 397 1470 492 C1455 516 1431 536 1410 532 L1378 525 Q1340 515 1342 438Z','#383537');
   drawPath(g,'M1452 245 C1510 248 1522 382 1470 488 C1432 563 1382 532 1381 479 C1371 410 1395 268 1452 245Z','#242326');
 }
 function draw(g,q,length){
   const {center:[x,y],scale}=q.spec;
   g.save();g.translate(...q.anchor);g.rotate(q.rotation);g.scale(scale,scale);g.translate(-x,-y);
   if(q.type==='dumbbell')weight(g,q);
   else closeHand(g,q);
   g.restore();
 }
 return {table,sample,layout,draw};
})();
