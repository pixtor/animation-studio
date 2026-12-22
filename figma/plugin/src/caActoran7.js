// Рисунок букв остаётся независимым от доступных в файле шрифтов.
const anLetters={
 f:[15,'M 3 30 L 3 13 L 0 13 L 0 9 L 3 9 L 3 7 Q 3 -1 13 0 L 13 5 Q 8 4 9 9 L 13 9 L 13 13 L 9 13 L 9 30 Z'],
 o:[24,'M 0 19 C 0 4 22 4 22 19 C 22 34 0 34 0 19 Z M 6 19 C 6 28 16 28 16 19 C 16 10 6 10 6 19 Z'],
 r:[17,'M 1 30 L 1 9 L 6 9 L 6 13 Q 9 7 15 9 L 14 14 Q 7 13 7 20 L 7 30 Z'],
 d:[24,'M 21 0 L 21 30 L 16 30 L 16 27 C 10 34 0 30 0 19 C 0 8 9 5 15 11 L 15 0 Z M 6 19 C 6 28 16 28 16 19 C 16 10 6 10 6 19 Z'],
 u:[24,'M 1 9 L 7 9 L 7 20 Q 7 27 12 25 Q 16 24 16 18 L 16 9 L 22 9 L 22 30 L 16 30 L 16 27 Q 13 31 8 30 Q 1 30 1 22 Z'],
 s:[22,'M 0 24 L 6 23 Q 7 26 11 26 Q 15 26 15 24 Q 15 22 9 21 C 3 20 1 18 1 15 C 1 6 18 6 20 14 L 14 15 Q 13 12 10 12 Q 6 12 6 14 Q 6 16 12 17 C 18 18 21 19 21 23 C 21 32 2 34 0 24 Z'],
 c:[23,'M 21 15 L 15 16 C 13 11 6 12 6 20 C 6 28 14 27 15 22 L 21 23 C 19 34 0 33 0 19 C 0 5 19 5 21 15 Z']
};
function anWord(line,x,y,sx,sy){
 let n=0,d='';
 for(const char of line)n+=anLetters[char][0];
 let pen=x-n*sx/2;
 for(const char of line){
  const [width,glyph]=anLetters[char];
  d+=(d?' ':'')+anTranslatePath(glyph,pen,y,sx,sy);
  pen+=width*sx
 }
 return anPaint(d,anColor.white,line)
}
function anHoodie(a,solution,opt={}){
 const c=anColor,v=a.mode,m=a.mirror,profile=v===2,rear=v>2;
 const waist=[],jacket=[],neck=[],hood=[],flap=[];
 const depth=profile?.82:(v===0||v===4?1:.95),shift=v===1?-17:profile?-48:0;
 const warp=(x,y)=>{
  const p=[427+x*m,y],b=solution.m;
  const w=y<=406?proj(b[2],p):y<549?mix2(proj(b[2],p),proj(b[1],p),(y-406)/143):mix2(proj(b[1],p),proj(b[0],p),anLimit((y-549)/88,0,1));
  return w
 };
 const layer=(data,scale=1)=>anMapLayers([data],(x,y)=>warp(x*scale,y))[0];
 const pants=anLayer('waist','Пояс джинсов',
  anPaint('M -83 610 Q -86 636 -77 657 Q -48 672 -5 676 L 6 676 Q 58 669 77 657 Q 86 643 83 610 Z',c.denim,'Пояс и линия шага'),
  anPaint('M -22 675 Q 0 680 23 675 Q 0 674 -22 675 Z',c.ink,'Шов'));
 if(!rear&&!profile){
  pants.paths.push(anLine(anTranslatePath('M -7 625 L -7 661 Q 13 661 13 652 L 13 626 M -16 676 Q 0 678 22 676',shift,0),2.3,'Ширинка'));
  pants.paths.push(anLine('M -86 647 Q -71 645 -64 626 M 86 647 Q 71 645 64 626',2.2,'Карманы джинсов'));
 }
 if(!profile)waist.push(layer(pants,depth));
 const garment=anLayer('coat','Худи',
  anFill('M -86 352 Q -111 358 -111 407 C -107 459 -89 465 -97 523 C -104 568 -108 593 -93 600 Q 0 629 92 600 C 111 591 95 524 94 493 Q 91 456 107 409 Q 112 362 80 352 C 29 335 -40 334 -86 352 Z',c.cotton,3.6,'Корпус худи'),
  anPaint('M 86 466 Q 93 517 76 573 Q 70 601 11 608 Q 81 608 92 598 Q 103 586 95 530 Q 90 500 93 466 Z','#506781','Тень сбоку'),
  anFill('M -93 597 C -96 611 -96 621 -88 623 Q 0 639 87 623 Q 96 622 92 599 Q 10 621 -93 597 Z',c.cuff,3.4,'Пояс худи'));
 jacket.push(layer(garment,depth));
 if(!rear){
  const pocket=profile?'M -81 524 L -64 526 Q -61 560 -40 581 L -39 606':'M -75 605 L -76 580 Q -56 562 -48 527 Q 0 532 49 527 Q 55 560 76 580 L 75 604';
  jacket.push(layer(anLayer('pocket','Карман худи',anLine(profile?pocket:anTranslatePath(pocket,shift*.72,0,v===1?.92:1),2.75,'Двойной шов'))));
  const sx=[1,.94,.33][v],sy=[1,.97,.82][v],printX=profile?-55:shift;
  const print=anLayer('print','Надпись · fordus focus',anWord('fordus',printX,419,sx,sy),anWord('focus',printX+1,456,sx,sy));
  jacket.push(anMapLayers([print],(x,y)=>warp(x*m+printX*(1-m),y))[0]);
  if(opt.pocket){
   flap.push(layer(anLayer('pocketEdge','Край кармана поверх кисти',
    anPaint('M -76 580 Q -56 562 -48 527 Q 0 531 49 527 L 51 602 Q 10 616 -76 604 Z',c.cotton,'Карман'),
    anLine('M -76 605 L -76 580 Q -56 562 -48 527 Q 0 531 49 527 M -76 604 Q -42 614 53 608',2.8,'Край кармана'))))
  }
 }
 const hn=solution.body.head;
 if(rear){
  neck.push(layer(anLayer('neck','Шея со спины',
   anFill('M -69 214 Q -92 284 -36 318 L -35 350 L 36 350 L 36 318 Q 89 278 71 214 Z',c.skin,3.2,'Основание шеи'))));
  hood.push(layer(anLayer('hood','Капюшон со спины',
   anFill('M -92 353 C -92 314 -65 309 0 309 C 66 309 92 314 92 353 Q 57 410 0 410 Q -46 412 -92 353 Z',c.cotton,3.6,'Капюшон'),
   anPaint('M -65 330 Q 0 353 67 330 Q 0 360 -65 330 Z',c.ink,'Складка капюшона')),v===4?1:.93));
 }else{
  const outline=profile?'M -58 383 C -51 328 22 295 71 315 Q 89 322 82 336 C 121 345 112 424 75 416 L 28 368 L -8 374 Z':
   'M -95 356 C -101 308 -52 307 0 307 C 57 307 89 312 92 339 Q 104 344 102 365 L 64 369 L -22 375 L -76 365 Z';
  neck.push(layer(anLayer('hoodBack','Капюшон за шеей',
   anFill(outline,c.cotton,3.45,'Внешний край'),
   !profile&&anFill('M -66 331 Q -11 310 64 327 L 7 385 Z',c.deep,2.6,'Внутри капюшона'),
   profile&&anLine('M 82 336 Q 71 327 40 330',2.35,'Верхний сгиб'))));
  const A=pointM(hn,[1,0],-35*m),B=pointM(hn,[1,0],35*m);
  const p=(x,y)=>anCoord(warp(x,y)),top=A=>anCoord([A[0],A[1]-52]);
  neck.push(anLayer('neck','Шея',
   anFill('M '+p(-35,358)+' Q '+p(-32,315)+' '+top(A)+' L '+top(B)+' Q '+p(31,313)+' '+p(36,356)+' Q '+p(0,387)+' '+p(-35,358)+' Z',c.skin,3.1,'Основание шеи'),
   anPaint('M '+p(-33,313)+' Q '+p(-17,345)+' '+p(1,349)+' Q '+p(14,349)+' '+p(32,329)+' L '+p(31,304)+' Z','#D9916C','Тень от подбородка')));
  if(!profile){
   hood.push(layer(anLayer('shirt','Белая футболка',anFill(anTranslatePath('M -34 351 Q 0 368 34 351 L -1 388 Z',shift*.68,0),c.white,2.6,'Вырез'))));
   const d=v===1?
    'M -93 358 C -80 360 -54 372 -34 389 L -19 385 C -34 365 -55 345 -68 336 M 61 327 C 40 332 -7 363 -19 385 L 1 393 C 39 363 72 350 97 363':
    'M -95 356 C -80 352 -34 371 -20 388 L 1 385 Q -21 350 -65 331 M 63 329 Q 14 361 1 385 L 20 388 Q 65 353 96 356';
   hood.push(layer(anLayer('hood','Капюшон спереди',
    anPaint(d,c.cotton,'Плечи капюшона'),
    anLine(v===1?'M -94 357 Q -66 365 -35 386 M -65 332 Q -34 355 -19 385 Q 8 350 60 327 M 0 385 Q 64 340 97 363':'M -95 355 Q -66 356 -20 386 M -65 331 Q -21 350 1 385 Q 25 351 63 329 M 21 386 Q 62 355 96 355',3.1,'Края капюшона'))));
  }else{
   hood.push(layer(anLayer('hood','Капюшон в профиль',
    anPaint('M -56 385 C -48 343 5 311 60 311 Q 83 316 83 338 L 70 396 Q 35 358 -56 385 Z',c.cotton,'Плечо капюшона'),
    anLine('M -57 382 C -52 342 2 306 61 310 M -46 382 C -16 350 34 347 55 371 M 83 336 Q 71 327 40 330',3.2,'Края капюшона'))));
  }
 }
 return {waist,jacket,neck,hood,flap}
}
