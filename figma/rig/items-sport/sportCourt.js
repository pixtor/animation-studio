function uspRacket(B,F,A){
 const ink=USP_INK,frame='#23314B',grip='#275368',orange='#F47B41',light='#FFE096';
 const net=ilLayer('net','Струнная поверхность'),rim=ilLayer('rim','Обод и шейка');
 const cy=-242,rx=73,ry=98;
 // Фиксируем концы струн непосредственно на эллипсе рамы.
 let vertical='',cross='';
 const count=A.width<.28?4:A.width<.53?6:8;
 for(let n=-count;n<=count;n++){
  const x=n*rx/(count+.7),span=Math.sqrt(Math.max(0,1-x*x/(rx*rx)))*ry;
  vertical+='M '+ilNum(x)+' '+ilNum(cy-span)+' L '+ilNum(x)+' '+ilNum(cy+span)+' '
 }
 for(let n=-10;n<=10;n++){
  const y=n*ry/10.8,span=Math.sqrt(Math.max(0,1-y*y/(ry*ry)))*rx;
  cross+='M '+ilNum(-span)+' '+ilNum(cy+y)+' L '+ilNum(span)+' '+ilNum(cy+y)+' '
 }
 ilLine(net,'Продольные струны',vertical,A.width<.35?1.07:1.55,'#5D7582');
 ilLine(net,'Поперечные струны',cross,1.31,'#83979B');
 const yoke='M -12 -56 Q -16 -114 -53 -175 M 12 -56 Q 16 -114 53 -175';
 ilLine(rim,'Мостик · контур',yoke,15.4,ink);
 ilLine(rim,'Графитовая шейка',yoke,10.65,frame);
 ilLine(rim,'Кант шейки','M -13 -72 Q -17 -110 -42 -157 M 13 -72 Q 17 -110 42 -157',4.1,orange);
 ilLine(rim,'Блики на мостике','M -19 -101 L -25 -119 M 23 -113 L 33 -136',1.64,light);
 const hoop=ilOval(0,cy,rx,ry);
 ilLine(rim,'Профиль обода',hoop,17.1,ink);
 ilLine(rim,'Рама',hoop,12.5,frame);
 ilLine(rim,'Оранжевая накладка','M -72 -231 C -77 -294 -42 -340 0 -340 C 42 -340 77 -294 72 -231',11.52,orange);
 ilLine(rim,'Лента на ободе','M -52 -310 C -26 -350 25 -350 52 -310',6.5,frame);
 ilLine(rim,'Защитная дуга','M -27 -150 Q 0 -138 27 -150',6.4,orange);
 ilLine(rim,'Свет на ободе','M -74 -247 Q -74 -281 -56 -305 M 58 -300 Q 68 -283 69 -271',2.45,light);
 ilLine(rim,'Короткие полосы','M -75 -219 L -66 -223 M -73 -208 L -64 -212 M 75 -219 L 66 -223 M 73 -208 L 64 -212',3.04,'#F8ECCC');
 const sx=A.sign*(.066+.934*A.width),dx=A.dx*4.85;
 const project=([x,y])=>[x*sx,y+x*A.tilt*.061];
 if(A.width>.14)B.paths.push(...ilMapLayer(net,project).paths);
 if(Math.abs(dx)>1.05){
  const outside=ilLayer('edge','Торец обода');
  ilLine(outside,'Толщина рамы',hoop,15.9,ink);
  ilLine(outside,'Тёмный торец',hoop,11.67,'#4D5265');
  B.paths.push(...ilMapLayer(outside,([x,y])=>[x*sx+dx,y+x*A.tilt*.061]).paths)
 }
 B.paths.push(...ilMapLayer(rim,project).paths);
 uspGrip(B,A,{size:13.9,color:grip,dark:'#183244',tape:'#81AEB5',band:12,top:58,bottom:56});
 ilP(B,'Соединительная втулка','M -16 -71 L 16 -71 L 14 -51 Q 0 -49 -14 -51 Z',frame,ink,2.4);
 ilLine(B,'Сигнальная полоса','M -13 -63 L 13 -63',4.12,orange);
 uspRing(B,48,17.8,12.2,frame,'#172239',orange);
 ilLine(F,'Цвет торца','M -13 56 Q 0 58 13 56',2.3,orange)
}
function uspBat(B,F,A){
 const ink='#271B22',maple='#E5AC69',edge='#AF6D39',pale='#FCE1AC',navy='#263852';
 const body='M -12 54 C -12 -39 -16 -91 -23 -147 C -31 -213 -34 -292 -34 -355 Q -34 -374 -20 -376 Q -1 -380 20 -376 Q 34 -374 34 -355 C 34 -290 32 -222 23 -147 C 16 -91 12 -39 12 54 Z';
 ilP(B,'Бита из ясеня',body,maple,ink,2.8);
 ilSolid(B,'Тень на дереве','M 19 -373 Q 32 -369 32 -354 C 32 -293 30 -223 21 -147 Q 13 -81 11 -47 L 5 -51 Q 15 -135 14 -203 C 16 -259 22 -322 19 -373 Z',edge);
 ilSolid(B,'Мягкий свет','M -28 -341 Q -21 -355 -18 -340 C -19 -276 -21 -217 -18 -183 C -24 -213 -29 -286 -28 -341 Z',pale);
 const detail=ilLayer('grain','Рисунок дерева');
 ilLine(detail,'Прожилки','M -6 -322 C -9 -289 -7 -230 -1 -203 C 5 -179 5 -137 4 -113 M 10 -317 C 4 -287 0 -267 4 -244 Q 12 -216 11 -187 M -8 -219 Q -5 -195 -9 -169 M -3 -160 L -2 -126',1.56,'#A76737');
 ilLine(detail,'Годовые кольца','M -4 -215 Q -10 -264 -1 -290 Q 3 -260 -4 -215 Z M 5 -178 Q 1 -202 4 -222 Q 12 -195 5 -178 Z',1.46,'#BD7E45');
 ilLine(detail,'Блик волокон','M -13 -314 Q -16 -279 -12 -250 M -11 -130 L -8 -104',1.82,pale);
 B.paths.push(...ilMapLayer(detail,([x,y])=>[x*(.58+.42*A.width)+A.dx*(y<-180?8:4),y]).paths);
 ilP(B,'Окрашенный торец','M -34 -337 L -34 -355 Q -34 -374 -20 -376 Q -1 -380 20 -376 Q 34 -374 34 -355 L 34 -337 Q 0 -332 -34 -337 Z',navy,ink,2.58);
 ilSolid(B,'Блик на лаке','M -28 -344 L -28 -359 Q -27 -369 -17 -370 L -8 -371 Q -21 -366 -21 -359 L -20 -343 Z','#516C8C');
 ilLine(B,'Белая лента','M -32 -347 Q 0 -342 32 -347',4.25,'#FBF3DB');
 ilLine(B,'Декоративная насечка','M -32 -329 Q 0 -324 32 -329 M -32 -322 Q 0 -317 32 -322',2.61,'#8C492A');
 uspGrip(B,A,{size:13.4,top:74,bottom:54,color:navy,dark:'#142034',tape:'#63798D',band:10});
 uspRing(B,-78,15.4,8.35,'#C15A3A','#8E3B28','#FBA777',ink);
 ilP(B,'Упор рукояти','M -13 47 Q 0 50 13 47 C 15 50 22 50 22 55 L 22 60 Q 22 65 15 66 L -15 66 Q -22 65 -22 60 L -22 55 Q -22 50 -13 47 Z',maple,ink,2.43);
 ilSolid(B,'Тень на пятке','M 12 50 L 20 53 L 20 61 Q 20 65 9 65 Q 14 62 12 50 Z',edge);
 ilLine(F,'Свет на пятке','M -15 55 L 5 55',2.23,pale)
}
