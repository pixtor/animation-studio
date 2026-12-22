// Пятипалые кисти Влада, часы на его левой руке.
function vlGestures() {
  return {free:'Свободная',fist:'Кулак',open:'Ладонь',spread:'Ладонь вниз',one:'Один',grip:'Гриф',phone:'Телефон',
    run:'Кисть в беге',bottle:'Бутылка',pad:'Геймпад',receipt:'Длинный чек',wallet:'Кошелёк'};
}
function vlFreeHand(profile) {
  const d='M -24 -2 C -27 13 -34 39 -33 60 C -32 78 -30 91 -21 101 C -18 105 -15 107 -11 106 C -5 116 2 118 8 113 C 18 123 26 116 23 107 C 32 107 34 99 30 88 C 25 77 19 65 18 52 C 23 66 23 82 35 80 C 44 79 42 70 40 61 C 37 50 38 36 34 25 C 31 15 26 5 24 -2';
  const lines='M -11 107 C -18 95 -20 81 -19 68 C -16 88 -12 95 -7 104 Z M 8 113 C 0 101 -5 85 -5 66 C -2 82 3 98 12 111 Z M 23 107 C 15 97 10 82 9 65 C 12 77 16 91 26 105 Z M 16 58 C 16 48 15 41 13 40 C 19 39 20 47 20 55 Z';
  const hand=[vlPath('Кисть',d,vlSkin,vlInk,2.7),vlFill('Пальцы',lines)];
  if(!profile)return hand;
  const edge='M -24 -2 C -28 15 -38 29 -37 66 C -36 84 -33 100 -24 105 C -20 107 -17 106 -15 105 C -11 113 -4 117 2 114 C 5 113 6 111 6 109 C 13 116 23 113 21 102 C 29 104 33 98 29 88 C 25 75 28 67 31 54 C 35 36 31 18 24 -2';
  const folds='M -15 106 C -20 95 -21 78 -18 64 C -18 82 -15 96 -11 105 Z M 6 110 C 0 101 -3 83 0 69 C 0 84 4 100 9 109 Z M 21 102 C 16 94 14 82 17 70 C 17 81 20 93 24 101 Z';
  return [vlPath('Тыльная сторона',edge,vlSkin,vlInk,2.7),vlFill('Пальцы',folds)];
}
function vlOpenHand() {
  const d='M -24 -2 C -25 6 -33 16 -34 34 C -35 47 -43 73 -48 88 C -52 103 -42 109 -36 99 L -21 65 L -26 113 C -27 128 -12 128 -10 116 L -4 68 L 0 123 C 2 136 16 133 16 120 L 14 66 L 25 106 C 28 120 43 116 40 102 L 32 60 C 30 54 31 51 35 53 C 42 57 47 72 56 70 C 67 67 60 51 50 34 C 43 21 26 16 24 -2';
  const folds='M 34 56 C 25 45 12 39 14 20 C 17 37 26 38 36 50 Z M -23 53 C -12 55 6 53 12 50 C 9 56 -9 59 -23 53 Z';
  return [vlPath('Раскрытая ладонь',d,vlSkin,vlInk,2.7),vlFill('Складки ладони',folds)];
}
function vlIndexHand() {
  const d='M -24 -2 C -29 12 -46 20 -41 47 C -38 58 -33 65 -26 64 C -20 77 -14 77 -7 75 C 3 88 12 86 14 80 L 16 127 C 17 141 37 141 38 127 L 36 67 C 45 53 43 23 31 15 C 27 9 25 4 24 -2';
  const lines='M -26 65 C -28 60 -27 52 -26 45 C -23 53 -24 60 -22 66 Z M -7 75 C -8 69 -8 60 -3 54 C -5 61 -4 73 -3 75 Z';
  const bent='M 34 68 C 24 83 11 80 6 68 C 2 58 2 42 14 40 C 23 39 27 45 27 52';
  const thumb='M -36 32 C -36 46 -20 55 -9 58 C 1 61 10 54 7 45 C 5 35 -7 27 -17 26';
  return [vlPath('Указательный палец',d,vlSkin,vlInk,2.7),vlFill('Согнутые пальцы',lines),vlPath('Средний палец',bent,vlSkin,vlInk,2.6),vlPath('Большой палец',thumb,vlSkin,vlInk,2.7)];
}
function vlFist(key) {
  const d='M -24 -2 C -30 13 -43 25 -43 43 C -43 60 -34 75 -23 74 C -20 81 -9 85 -2 80 C 3 87 15 87 20 80 C 27 83 36 80 39 70 C 42 58 45 37 37 23 C 31 12 25 5 24 -2';
  const f='M -23 74 C -27 67 -28 50 -26 43 C -24 55 -22 66 -19 75 Z M -2 81 C -5 71 -6 52 -5 41 C -2 50 -1 70 2 80 Z M 20 81 C 19 72 18 57 15 44 C 21 50 23 64 24 80 Z';
  const paths=[vlPath('Костяшки',d,vlSkin,vlInk,2.7),vlFill('Четыре пальца',f)];
  if(!key)paths.push(vlPath('Большой палец','M 34 22 C 44 31 46 51 37 56 C 29 61 16 57 3 55 C -10 53 -8 37 4 36 C 14 34 23 38 23 32',vlSkin,vlInk,2.7));
  return paths;
}
function vlGrip(kind,sx) {
  const out=[vlPath('Основание ладони','M -24 -2 C -32 10 -40 19 -40 47 C -40 74 -28 84 0 86 C 28 89 46 67 46 45 C 46 21 26 13 24 -2',vlSkin,vlInk,2.7)];
  if(kind==='phone')out.push(vlPath('Телефон','M -37 43 L -37 131 C -37 140 -34 144 -26 144 L 27 144 C 36 144 39 140 39 131 L 39 43 C 39 34 36 31 27 31 L -26 31 C -34 31 -37 34 -37 43 Z','#383637',vlInk,2.7),
    vlFill('Камера',vlOval(-23,131,7),'#141518'),vlFill('Блик',vlOval(-21,129,2),'#DEDFE7'));
  if(kind==='bottle')out.push(...vlXf(vlBottle(),vlTm([0,47],-90*sx)));
  const d='M -40 34 C -44 51 -43 75 -26 75 C -22 75 -20 73 -18 69 C -13 82 -3 84 3 75 C 8 83 19 86 24 75 C 37 85 48 70 44 46 C 40 27 23 24 14 22';
  const seams='M -18 69 C -20 55 -19 45 -16 38 C -16 49 -15 60 -14 70 Z M 3 75 C 0 62 0 48 4 37 C 5 50 5 63 7 76 Z M 24 75 C 25 62 24 49 20 36 C 27 47 30 62 28 77 Z';
  if(kind==='phone')out.push(vlPath('Пальцы','M -32 10 C -47 23 -49 63 -38 96 C -32 111 -21 107 -23 93 C -17 94 -14 87 -17 73 C -11 71 -11 57 -16 50 C -9 48 -10 36 -18 29',vlSkin,vlInk,2.9),
    vlFill('Сгибы','M -23 93 L -32 75 L -19 91 Z M -17 73 L -29 57 L -14 70 Z M -16 50 L -27 42 L -15 47 Z'),
    vlPath('Большой палец','M 35 18 C 48 28 49 61 44 73 C 40 82 28 79 28 67 C 29 51 20 43 20 34',vlSkin,vlInk,2.7));
  else out.push(vlPath('Согнутые пальцы',d,vlSkin,vlInk,2.7),vlFill('Сгибы',seams));
  return out;
}
function vlRunningHand(){
  const d='M -24 -2 C -26 18 -33 29 -33 44 L -29 84 C -27 94 -16 97 -12 90 C -10 103 1 101 5 96 C 9 104 20 101 22 94 C 29 99 39 94 36 83 L 31 51 C 37 61 47 61 49 53 C 53 41 31 25 24 -2';
  const lines='M -12 91 C -15 82 -17 62 -15 54 C -15 68 -11 85 -9 91 Z M 5 96 C 1 86 -1 61 1 53 C 2 72 5 89 8 95 Z M 22 95 C 18 80 20 64 18 57 C 22 63 22 82 25 94 Z M 31 53 C 29 47 29 42 23 37 C 30 39 33 46 34 52 Z';
  return [vlPath('Кисть на махе',d,vlSkin,vlInk,2.75),vlFill('Пальцы',lines)];
}
function vlBottle() {
  const d='M -24 67 L -24 -29 C -24 -42 -11 -51 -11 -61 L -10 -105 C -15 -108 -15 -115 -9 -115 L 10 -115 C 15 -115 15 -109 11 -105 L 12 -61 C 12 -48 25 -45 25 -29 L 25 67 C 24 74 -23 74 -24 67 Z';
  return [vlPath('Стеклянная бутылка',d,'#77410C',vlInk,2.4),
    vlFill('Стекло','M -8 -104 L 8 -104 L 8 -65 L -8 -64 Z','#985E1C'),
    vlLine('Горлышко','M -10 -107 L 11 -107 M -11 -98 L 11 -98 M -10 -81 L 10 -81 M -10 -66 L 10 -66',1.8,'#2E1307'),
    vlFill('Тёмная грань','M 15 -44 C 21 -36 21 -33 22 -24 L 22 64 C 18 68 -10 68 -18 66 C 2 66 13 65 15 62 Z','#4B2605'),
    vlLine('Отблеск','M -6 -99 L -6 -68 M -17 -34 L -17 -27 M -17 48 L -17 63',3.3,'#BC8B47')];
}
function vlReceipt() {
  const sheet='M -29 -3 C 14 -14 48 -2 41 10 L 26 11 C 15 89 41 117 11 187 C -5 233 -13 262 16 257 C 49 251 69 282 44 304 C 30 314 -7 319 -31 312 C -59 301 -50 272 -35 263 C -69 256 -67 224 -48 176 C -19 103 -51 66 -29 -3 Z';
  const lines=[];
  for(let i=0;i<20;i++){
    const y=16+i*11,off=y<60?-5:y<118?0:y<171?-(y-118)*.26:-16-(y-171)*.28;
    lines.push('M '+(-19+off)+' '+y+' L '+(2+off)+' '+(y+1)+' M '+(8+off)+' '+(y+1)+' L '+(16+off)+' '+(y+1));
  }
  return [vlPath('Кассовый чек',sheet,'#FFF5E7',vlInk,2.6),
    vlLine('Строки чека',lines.join(' '),1.25,'#BCA892'),
    vlLine('Завиток','M -35 263 C -6 250 8 294 -25 304 M -18 313 L 40 299 M -12 290 L 44 280 M -10 301 L 47 290 M 27 9 C 31 5 35 5 40 9',1.7,'#785F48')];
}
function vlWallet(){
  const d='M -71 0 C -74 -14 -67 -19 -44 -26 L 41 -44 C 60 -49 77 -42 78 -34 L 78 39 C 77 48 69 50 61 52 L 2 72 C -7 75 -13 72 -22 69 L -64 54 Z';
  return [vlPath('Кожаный кошелёк',d,'#6D4D3D',vlInk,2.8),
    vlPath('Внутренняя сторона','M -66 -9 C -58 -20 36 -43 64 -40 C 84 -38 67 -29 56 -26 L 0 -7 C -10 -3 -12 4 -14 8 C -40 7 -67 1 -66 -9 Z','#372720',vlInk,1.8),
    vlPath('Купюры','M -52 -2 L 30 -32 L 54 -31 L 53 -25 L -22 6 L -52 1 Z','#EEEAD2',vlInk,1.7),
    vlLine('Края купюр','M -42 2 L 43 -32 M -32 5 L 52 -31',1.4,'#87795F'),
    vlPath('Синяя карта','M 5 -1 L 68 -21 L 68 2 L 5 23 Z','#679CDA',vlInk,1.7),
    vlPath('Вторая карта','M 5 10 L 68 -10 L 68 7 L 5 26 Z','#F2B75F',vlInk,1.7),
    vlLine('Карманы','M -67 -9 C -66 2 -43 5 -14 8 C -10 6 -6 -1 4 -5 L 73 -33 M -14 8 L -10 71 M 3 19 L 73 -5',2.4),
    vlLine('Строчка','M -57 7 L -22 12 L -18 65 M 7 28 L 69 6 L 69 41 L 8 61 Z',1,'#BC8B5C')];
}
function vlPadHand(){
  const d='M -24 -2 C -37 14 -50 37 -42 53 C -40 58 -36 59 -33 59 C -32 69 -27 73 -19 70 C -14 81 -5 81 0 73 C 6 84 19 88 22 78 C 27 68 11 49 15 42 C 20 34 46 40 42 62 C 40 72 54 74 59 64 C 71 32 40 15 24 -2';
  const lines='M -33 59 C -33 52 -31 48 -30 42 C -30 49 -29 55 -30 61 Z M -19 70 C -19 66 -16 54 -18 47 C -13 52 -15 68 -16 71 Z M -1 74 C 1 69 1 54 0 48 C 4 56 5 67 2 75 Z';
  return [vlPath('Хват за рукоятку',d,vlSkin,vlInk,2.8),vlFill('Пальцы',lines),vlFill('Ноготь',vlOval(15,73,4,7),'#FDD3B3')];
}
function vlController(sol) {
  const r=sol.limbs.ra.w,l=sol.limbs.la.w,mid=centroid2(r,l);
  const ang0=ang(sub2(l,r)),width=clamp2(dist2(r,l)/177,.8,1.23);
  const d='M -72 22 C -68 6 -66 -28 -52 -32 C -29 -36 30 -35 52 -32 C 68 -29 68 8 72 22 C 72 34 55 38 49 30 L 36 15 C 27 9 -27 9 -36 15 L -49 30 C -57 38 -73 34 -72 22 Z';
  const paths=[vlPath('Корпус',d,'#EEEFEF',vlInk,2.6),
    vlPath('Вставка','M -43 -3 C -19 -8 -24 -33 0 -33 C 24 -33 24 -8 43 -3 L 35 15 C 23 10 -23 10 -35 15 Z','#2A2928',vlInk,1.9),
    vlPath('Сенсорная панель','M -26 -33 L 26 -33 L 22 -12 C 21 -8 16 -8 13 -8 L -14 -8 C -18 -8 -21 -9 -22 -12 Z','#F4F4F4',vlInk,1.5),
    vlPath('Джойстики',vlOval(-23,2,9)+' '+vlOval(23,2,9),'#484545',vlInk,1.7),
    vlLine('Крестовина','M -42 -24 L -42 -7 M -50 -15 L -34 -15',4.5,'#2A2928'),
    vlFill('Кнопки',[vlOval(43,-23,3),vlOval(43,-7,3),vlOval(35,-15,3),vlOval(51,-15,3)].join(' '),'#484545'),
    vlLine('Индикатор','M -6 -6 L 6 -6',1.75,'#297DE4')];
  return vlLayer('gamepad','Геймпад',vlXf(paths,vlTm(mid,ang0,width,width)));
}
function vlHand(view,k,gesture='free',theta=0) {
  const {a,sign}=vlAxis(view),right=k==='ra',palm=['open','phone'].includes(gesture);
  const sx=gesture==='run'&&a!==0&&a!==4?-sign:(right?1:-1)*(palm?-1:1)*(a>2&&!palm&&(gesture==='free'||gesture==='run')?-1:1);
  let paths;
  switch(gesture) {
    case 'open':paths=vlOpenHand();break;
    case 'spread':paths=vlOpenHand().slice(0,1);break;
    case 'one':paths=vlIndexHand();break;
    case 'fist':paths=vlFist(false);break;
    case 'run':paths=vlRunningHand();break;
    case 'receipt':paths=vlXf(vlReceipt(),vlTm([0,65],-theta*sx)).concat(vlFist(true));break;
    case 'wallet':paths=vlXf(vlWallet(),vlTm([12,58],-theta*sx,.91,.91)).concat(vlFist(true));break;
    case 'pad':paths=vlPadHand();break;
    case 'phone':case 'grip':case 'bottle':paths=vlGrip(gesture,sx);break;
    default:paths=vlFreeHand(a===2);
  }
  return [vlLayer('hand'+k, (right?'Правая':'Левая')+' кисть',vlXf(paths,vlTm([74,22],0,sx,1)))];
}
function vlWatch(view,t,gesture){
  const {a,sign}=vlAxis(view);
  const theta=ang(sub2(t.w,t.e))-90,m=vlTm(pointM(t.w,toUnit(t.w,t.e),6),theta);
  const strap='M -23 -8 C -17 -10 16 -11 23 -9 C 25 -5 25 4 23 8 C 13 10 -13 10 -22 8 C -25 4 -25 -4 -23 -8 Z';
  const paths=[vlPath('Ремешок',strap,'#4D483C',vlInk,2.3)];
  if(a<3||a===3&&sign>0) {
    const shift=a===0?11:a===1?6:a===2?-2:10;
    const face='M -13 -10 C -12 -15 -9 -15 -4 -15 L 8 -15 C 13 -15 14 -11 14 -6 L 14 8 C 14 13 11 15 6 15 L -7 15 C -11 15 -13 11 -13 7 Z';
    const mx=vlTm([shift,0],0,a===0?.89:1,1);
    paths.push(...vlXf([vlPath('Корпус',face,'#413E37',vlInk,2.2),vlPath('Оливковый циферблат','M -8 -7 C -8 -10 -5 -10 -2 -10 L 6 -10 C 9 -10 9 -7 9 -4 L 9 6 C 9 9 7 9 5 9 L -6 9 C -8 9 -8 6 -8 4 Z','#798965',vlInk,1.7)],mx));
  }else paths.push(vlLine('Пряжка','M -12 -8 L -12 8 M 9 -8 L 9 8',1.8,'#2E2B26'));
  return vlLayer('watch','Часы · левая рука',vlXf(paths,m));
}