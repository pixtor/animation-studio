// Вертикальные швы, воротник и лямка остаются в системе корпуса при наклоне.
function aaWarp(solution,x,y){
 const p=[427+x,y],m=solution.m;
 return y<=384?proj(m[2],p):y<530?mix2(proj(m[2],p),proj(m[1],p),(y-384)/146):
  mix2(proj(m[1],p),proj(m[0],p),anLimit((y-530)/91,0,1))
}
function aaBottom(depth){
 const c=aaColor;
 let rib='';
 for(let i=-8;i<=8;i++){
  const y=585-8*(i/8)**2;
  rib+=' M '+(10*i)+' '+y+' L '+(10*i)+' '+(y+23);
 }
 return anLayer('waistRib','Резинка куртки',
  anFill('M -87 565 Q -92 579 -87 605 C -65 616 66 616 87 605 Q 92 583 87 565 Z',c.rib,3.2,'Подвяз по низу'),
  anLine(rib,1.7,'Вертикальная вязка',c.ribLine))
}
function aaUnzipped(x,v){
 const c=aaColor,profile=v===2;
 if(profile){
  const paths=[],xx=Math.sign(x);
  const local=d=>anTranslatePath(d,0,0,-xx,1);
  paths.push(anFill(local('M -51 322 L -49 336 Q -71 387 -71 451 Q -76 421 -68 357 Z'),c.shirt,2.4,'Футболка'));
  const line=local('M -56 350 C -71 419 -66 535 -67 609');
  paths.push(anLine(line,10,'Тесьма'),anLine(line,6.1,'Молния',c.tape));
  let teeth='';
  for(let i=0;i<32;i++){
   const t=i/31,offset=56+11*(1-(1-t)**4);
   teeth+=' M '+(offset*xx)+' '+(354+8*i)+' L '+((offset-3)*xx)+' '+(354+8*i);
  }
  paths.push(anLine(teeth,1.55,'Зубцы',c.liner));
  return anLayer('shirt','Профиль · молния',...paths)
 }
 const scale=v===1?.93:1,loc=d=>anTranslatePath(d,x,0,scale,1);
 const shirt=anLayer('shirt','Футболка и молния',
  anFill(loc('M -44 311 Q -24 339 44 311 L 29 358 L 42 596 Q 6 611 -38 597 L -24 355 Z'),c.shirt,3.1,'Футболка'),
  anFill(loc('M -39 583 Q 0 594 42 583 L 42 597 Q -2 607 -38 597 Z'),c.blue,2.2,'Подол футболки'),
  anLine(loc('M -37 332 Q 0 355 37 332'),2.1,'Ворот футболки'),
  anPaint(loc('M -12 573 Q 13 575 29 563 Q 13 579 -12 573 Z'),c.ink,'Складка'));
 for(const side of [-1,1]){
  const X=(z)=>x+(25+13*z)*scale*side;
  const line='M '+X(0)+' 357 L '+X(1)+' 609';
  let teeth='';
  for(let i=0;i<36;i++){
   const y=360+i*7,t=(y-357)/252;
   teeth+=' M '+X(t)+' '+y+' L '+(X(t)+3*side)+' '+(y-.5);
  }
  shirt.paths.push(anLine(line,11.8,'Тесьма',c.ink),anLine(line,6.8,'Молния',c.tape),anLine(teeth,1.65,'Зубцы',c.liner))
 }
 return shirt
}
function aaCollar(x,a){
 const c=aaColor,v=a.mode;
 if(v>=3){
  let d='';
  for(let i=-4;i<=4;i++)d+=' M '+i*10+' 300 L '+i*11+' 319';
  return anLayer('collar','Воротник со спины',
   anFill('M -55 318 Q -51 297 -38 297 Q 0 292 38 297 Q 50 297 55 318 Q 0 324 -55 318 Z',c.rib,3.35,'Воротник'),
   anLine(d,1.65,'Резинка',c.ribLine))
 }
 if(v===2){
  const d='M -56 352 C -29 310 19 299 37 296 Q 49 292 51 318 C 20 323 -17 347 -56 366 Z';
  let folds='';
  for(let i=0;i<9;i++){
   const t=i/8;
   folds+=' M '+anCoord([-46+81*t,340-43*t*(2-t)])+' L '+anCoord([-41+81*t,356-36*t*(1.6-.6*t)])
  }
  return anLayer('collar','Воротник в профиль',
   anFill(anTranslatePath(d,0,0,a.mirror),c.rib,3.2,'Край воротника'),
   anLine(anTranslatePath(folds,0,0,a.mirror),1.6,'Резинка',c.ribLine))
 }
 const path='M -40 299 C -50 298 -62 318 -55 328 Q -47 342 -25 355 Q -26 339 -39 322 Z';
 const lines='M -52 311 Q -46 304 -41 306 M -56 322 Q -48 311 -41 313 M -51 331 Q -45 319 -39 320 M -44 339 Q -39 330 -35 329 M -36 345 Q -32 340 -30 339';
 const piece=[];
 for(const side of [-1,1]){
  const warp=d=>anMapPath(d,(u,y)=>[x*anLimit((y-300)/50,0,1)-u*side,y]);
  piece.push(anFill(warp(path),c.rib,3.1,'Стойка воротника'),anLine(warp(lines),1.7,'Резинка',c.ribLine));
 }
 return anLayer('collar','Рифлёный воротник',...piece)
}
function aaCarry(a,solution,opt){
 const c=aaColor,v=a.view,rear=a.mode>2,profile=a.mode===2;
 const bag=[],bagBack=[],strap=[];
 if(opt.bag===false)return {bag,bagBack,strap};
 const warp=(x,y)=>aaWarp(solution,x,y);
 const bands=[
  'M 54 316 Q 68 315 82 327 C 54 386 -47 551 -84 598 Q -93 594 -90 565 C -49 515 30 380 54 316 Z',
  'M 60 318 Q 73 317 87 330 C 22 381 -54 534 -84 594 Q -94 587 -88 556 C -48 459 -1 370 60 318 Z',
  'M 66 345 C 42 295 -37 320 -70 385 Q -90 437 -74 502 Q -78 441 -56 392 C -26 341 23 317 69 354 Z',
  'M -73 322 Q -62 315 -49 315 C -6 372 48 495 72 565 L 49 575 Q 13 457 -73 322 Z',
  'M -83 326 Q -72 318 -58 315 C -11 389 44 502 85 565 L 62 577 C 25 511 -41 387 -83 326 Z',
  'M -88 329 Q -75 316 -61 317 C -13 375 49 494 88 568 L 65 579 C 22 494 -35 389 -88 329 Z',
  'M 75 455 Q 81 473 71 495 C 54 536 9 576 -41 587 L -56 565 Q 45 541 75 455 Z M -73 462 C -74 514 -54 540 -39 552 L -57 565 Q -88 530 -73 462 Z',
  'M 41 314 Q 53 316 66 324 Q 34 442 -63 578 L -86 562 C -43 501 15 407 41 314 Z'
 ];
 const sling=anLayer('strap','Ремень через левое плечо',
  anFill(bands[v],c.bag,3.3,'Лямка'));
 if(!rear&&v!==6){
  const pos=v===2?[-63,388]:v===7?[26,391]:v===1?[18,391]:[30,391];
  const theta=v===2?24:v===7?25:v===1?34:30;
  const buckle=anLayer('buckle','Пряжка',
   anFill('M -17 -14 L 17 -14 Q 21 -14 21 -10 L 21 10 Q 21 14 17 14 L -17 14 Q -21 14 -21 10 L -21 -10 Q -21 -14 -17 -14 Z',c.buckle,3.1,'Металл'),
   anFill('M -13 -7 L 13 -7 L 13 7 L -13 7 Z',c.bag,2.3,'Ремень под пряжкой'),
   anLine('M -11 4 L 10 4',1.8,'Сгиб',c.leather));
  strap.push(...anMapLayers([sling,...anPlace([buckle],anAt(pos,theta,[0,0],profile?.92:1,profile?.62:1))],warp))
 }else strap.push(...anMapLayers([sling],warp));
 const px=[-82,-77,73,66,79,79,-47,-78][v],py=585;
 const pouch=anLayer('bag','Сумка у правого бедра',
  anFill('M -25 -29 Q -25 -39 -16 -40 Q -3 -42 16 -40 Q 29 -39 28 -23 L 26 23 Q 24 37 12 38 L -11 39 Q -28 38 -27 26 Z',c.bag,3.4,'Сумка'),
  anPaint('M -24 -22 Q -26 -37 -15 -38 L 13 -39 Q 25 -39 26 -24 Q 4 -33 -24 -22 Z',c.leather,'Верх сумки'),
  anLine('M -26 -26 Q -9 -24 -12 -9 Q -14 4 18 2 Q 25 2 26 -3 M -7 -8 Q 7 -10 19 -8',2,'Наружный карман'),
  anLine('M 11 -7 L 15 -7',1.9,'Бегунок','#696165'));
 const visible=rear||v===6||v===7;
 const target=visible?bag:bagBack;
 target.push(...anMapLayers([pouch],(x,y)=>warp(px+x*(profile&&v===2?.8:1),py+y)));
 return {bag,bagBack,strap}
}
function aaPockets(solution){
 const c=aaColor;
 return anMapLayers([anLayer('pockets','Кисти в карманах',
  anPaint('M -86 625 Q -51 625 -35 608 Q 0 612 35 608 Q 51 625 86 625 L 76 648 L 21 648 L 2 643 L -23 648 L -73 644 Z',c.denim,'Верх джинсов'),
  anLine('M -85 625 Q -57 626 -35 608 Q 0 613 35 608 Q 57 626 85 625 M -85 625 Q -85 643 -74 649 M 85 625 Q 85 643 78 647',3.2,'Края карманов'),
  anLine('M -8 612 L -7 638 Q 10 637 10 629 L 8 613',2.2,'Ширинка'),
  anPaint('M -63 649 L -21 643 Q -44 652 -63 649 Z M 39 653 Q 68 641 75 633 Q 68 646 39 653 Z',c.ink,'Сгибы'))],(x,y)=>aaWarp(solution,x,y))
}
function aaJacket(a,solution,opt){
 const c=aaColor,v=a.mode,m=a.mirror,profile=v===2,rear=v>2;
 const depth=[1,.94,.81,.94,1][v],shift=[0,-24,-65,0,0][v]*m;
 const waist=[],coat=[],neck=[],collar=[];
 const layer=(data,scale=1)=>anMapLayers([data],(x,y)=>aaWarp(solution,x*scale,y))[0];
 if(!profile){
  const pants=anLayer('waist','Пояс джинсов',
   anPaint('M -78 580 Q -79 634 -70 642 Q -43 650 0 652 Q 52 647 70 642 Q 80 620 78 580 Z',c.denim,'Линия шага'),
   anPaint('M -21 648 Q -4 657 23 650 Q 0 651 -21 648 Z',c.ink,'Шов'));
  if(!rear&&!opt.pockets){
   pants.paths.push(anLine(anTranslatePath('M -7 599 L -7 638 Q 14 640 14 631 L 14 598',shift*.7,0),2.1,'Ширинка'),
    anLine('M -79 633 Q -57 630 -56 606 M 79 633 Q 57 630 56 606',2.1,'Карманы'))
  }else if(rear)pants.paths.push(anLine('M -67 603 L -67 638 L -47 647 L -23 637 L -23 609 M 67 603 L 67 638 L 47 647 L 23 637 L 23 609',1.9,'Задние карманы'));
  waist.push(layer(pants,depth))
 }
 coat.push(layer(aaBottom(depth),depth));
 const outer='M -46 316 Q -93 325 -99 363 C -107 427 -82 441 -92 505 Q -101 553 -86 582 Q 0 598 86 582 C 105 534 83 495 92 449 Q 112 377 93 352 Q 74 321 45 316 Q 0 310 -46 316 Z';
 const points=[];
 for(let row=0;row<10;row++)for(let col=0;col<6;col++){
  const x=-73+col*28+(row%2?7:-3)+Math.sin(row+col)*5,y=343+row*25+Math.cos(row*7+col*2)*8;
  if((!rear&&!profile&&Math.abs(x*depth-shift)<45)||profile&&x*m< -69||row===0&&Math.abs(x)>62)continue;
  points.push([x,y])
 }
 const body=anLayer('coat','Куртка из букле',
  anFill(aaPuff(outer,1,3.6),c.cotton,3.3,'Объём куртки'),
  anPaint('M 83 405 C 86 520 54 542 39 583 L 84 579 Q 94 558 91 526 Q 84 490 92 452 Z',c.dark,'Тень под рукавом'),
  aaTufts(points));
 coat.push(layer(body,depth));
 if(!rear)coat.push(layer(aaUnzipped(shift,v)));
 const h=solution.body.head,l=anCoord([h[0]-38,h[1]-50]),r=anCoord([h[0]+38,h[1]-50]),pt=(x,y)=>anCoord(aaWarp(solution,x,y));
 const start=rear?310:319;
 neck.push(anLayer('neck','Шея',
  anFill('M '+pt(-41,start)+' Q '+pt(-39,293)+' '+l+' L '+r+' Q '+pt(39,294)+' '+pt(41,start)+' Q '+pt(0,start+23)+' '+pt(-41,start)+' Z',c.skin,3.25,'Силуэт шеи'),
  !rear&&anPaint('M '+pt(-37,276)+' Q '+pt(-18,313)+' '+pt(4,312)+' Q '+pt(23,308)+' '+pt(38,280)+' L '+pt(29,251)+' Z',c.shade,'Тень от челюсти')));
 collar.push(layer(aaCollar(shift,a)));
 const carry=aaCarry(a,solution,opt);
 return {waist,coat,neck,collar,bagBack:carry.bagBack,bag:carry.bag,strap:carry.strap,pockets:opt.pockets?aaPockets(solution):[]}
}
