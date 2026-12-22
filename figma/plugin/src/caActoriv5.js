// Автомобиль на груди остаётся ориентирован так же, как на ткани.
function ivPrint(view,m) {
  const {a,sign}=ivAxis(view);
  if(a>2)return [];
  const c='#090908',red='#750B20',w='#FEEABE';
  const car=[
    ivFill('Дальние колёса',ivOval(-19,23,11,14)+' '+ivOval(50,27,11,13),c),
    ivPath('Кузов','M -69 12 L -68 -5 L -47 -34 C -42 -43 17 -41 26 -39 C 32 -37 39 -23 45 -13 C 58 -10 70 -8 71 -2 L 70 27 C 70 34 31 35 15 34 L -57 29 C -68 27 -69 24 -69 12 Z',red,c,2.4),
    ivPath('Окна','M -56 -10 L -43 -32 L -26 -33 L -30 -10 Z M -24 -10 L -19 -33 L -9 -33 L -2 -10 Z M -3 -33 C 4 -34 17 -35 25 -33 L 38 -13 L 5 -10 Z','#82AFCA',c,2.3),
    ivLine('Двери и капот','M -29 -8 C -31 1 -31 11 -30 25 M -2 -10 C -5 1 -5 12 -5 26 M 7 -9 L 27 -3 M 6 -10 L 45 -13 M -41 15 L -3 17',2.1,c),
    ivLine('Ручки','M -49 -2 L -43 -2 M -24 -1 L -18 -1',3,c),
    ivPath('Зеркало','M -18 -9 C -18 -16 -12 -16 -7 -12 C -5 -11 -5 -7 -6 -7 L -17 -7 Z','#292626',c,1.9),
    ivFill('Радиатор','M 20 9 C 20 4 22 -1 28 -1 L 68 -1 C 73 -1 74 7 72 16 L 21 18 Z',c),
    ivLine('Решётка','M 33 2 L 60 2 M 34 7 L 59 7 M 33 11 L 60 11',1.8,'#393939'),
    ivPath('Фары',ivOval(28,7,5.5,6.1)+' '+ivOval(66,6,5.1,6),w,c,1.6),
    ivPath('Бамперы','M -72 13 L -59 14 L -60 22 L -72 21 C -74 19 -74 15 -72 13 Z M 17 17 L 72 14 C 76 14 76 23 72 23 L 18 26 C 14 26 14 19 17 17 Z','#2A2928',c,2),
    ivLine('Арки','M -67 13 C -62 3 -50 -1 -43 13 M -2 17 C 3 6 14 4 19 16',1.9,c),
    ivPath('Шины',ivOval(-55,24,12.5,15)+' '+ivOval(8,28,12.7,15),'#252423',c,2.3),
    ivFill('Диски',ivOval(-55,24,7.3,9)+' '+ivOval(8,28,7.7,9.3),'#B5B4B4')
  ];
  const pos=[427+[3,-18,-56][a]*sign,434];
  return [ivLayer('print','Принт · бордовая машина',ivXf(car,relMatrix(m,ivTm(pos,0,[1,.91,.416][a],a===2?.86:.98)),a===2?.78:1))];
}
function ivShirt(view,sol,opt) {
  const {a,sign}=ivAxis(view),m=sol.m;
  const front='M -99 605 C -108 594 -102 448 -100 408 C -100 376 -108 353 -86 337 C -55 315 51 310 85 336 C 109 356 103 384 102 413 C 101 451 112 584 106 605 C 82 618 -58 620 -99 605 Z';
  const quart='M -91 604 C -98 562 -100 456 -92 400 C -87 366 -83 345 -67 336 C -39 320 44 311 79 334 C 102 350 108 394 104 431 C 101 480 126 582 114 604 C 73 622 -55 619 -91 604 Z';
  const prof='M -97 607 C -103 595 -101 472 -90 422 C -80 373 -69 353 -52 341 C -26 324 27 321 52 339 C 87 365 86 415 88 452 C 89 494 99 569 98 604 C 75 617 -63 621 -97 607 Z';
  const shirt=a===2?prof:a%2?quart:front;
  const warp=([x,y])=>{
    const p=[427+x*sign,y],t=clamp2((y-413)/127),h=clamp2((y-540)/62);
    return mix2(mix2(proj(m[2],p),proj(m[1],p),t),proj(m[0],p),h);
  };
  const out=[ivLayer('shirt','Голубая футболка',[ivPath('Полотно',ivMap(shirt,warp),ivBlue,ivInk,4)])];
  if(a===2) {
    out[0].paths.push(ivFill('Тень на боку',ivMap('M 21 388 C 52 407 79 437 85 459 C 88 493 98 571 96 603 C 70 612 -7 617 -53 612 L -40 531 C -7 531 12 452 21 388 Z',warp),'#90BADB'),
      ivLine('Складка',ivMap('M -71 592 C -60 587 -41 589 -26 593',warp),1.9,'#6895B7'));
  }
  if(opt.emblem!==false)out.push(...ivPrint(view,m[2]));
  return out;
}
function ivNeck(sol) {
  const pivot=sol.body.head,base=sol.body.chest,axis=toUnit(pivot,base);
  const a=ivTm(pivot,ang(axis)-90);
  return ivLayer('neck','Шея',ivXf([ivPath('Шея','M -46 -38 L 46 -38 L 42 21 C 24 48 -24 48 -42 21 Z',ivSkin,ivInk,3.8)],a));
}