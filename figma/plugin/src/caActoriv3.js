// Все кисти рисуются от запястья. Четыре пальца и большой, отдельно видимые перекрытия.
function ivGestures(){
  return {free:'Свободная',fist:'Кулак',open:'Ладонь',one:'Показывает',
    offer:'Ладонь вверх',listen:'Прислушивается',grip:'Гриф',phone:'Телефон',
    key:'Ключ от машины',tool:'Гаечный ключ',cloth:'Тряпка'};
}
function ivFreeHand(profile) {
  const d='M -24 -2 C -27 13 -34 39 -33 60 C -32 78 -30 91 -21 101 C -18 105 -15 107 -11 106 C -5 116 2 118 8 113 C 18 123 26 116 23 107 C 32 107 34 99 30 88 C 25 77 19 65 18 52 C 20 65 22 80 31 79 C 38 78 38 70 36 61 C 35 50 36 36 33 25 C 31 15 26 5 24 -2';
  const lines='M -11 107 C -18 95 -20 81 -19 68 C -16 88 -12 95 -7 104 Z M 8 113 C 0 101 -5 85 -5 66 C -2 82 3 98 12 111 Z M 23 107 C 15 97 10 82 9 65 C 12 77 16 91 26 105 Z M 16 58 C 16 48 15 41 13 40 C 19 39 20 47 20 55 Z';
  const hand=[ivPath('Кисть',d,ivSkin,ivInk,4.2),ivFill('Пальцы',lines)];
  if(!profile)return hand;
  const edge='M -24 -2 C -28 15 -38 29 -37 66 C -36 84 -33 100 -24 105 C -20 107 -17 106 -15 105 C -11 113 -4 117 2 114 C 5 113 6 111 6 109 C 13 116 23 113 21 102 C 29 104 33 98 29 88 C 25 75 28 67 31 54 C 35 36 31 18 24 -2';
  const folds='M -15 106 C -20 95 -21 78 -18 64 C -18 82 -15 96 -11 105 Z M 6 110 C 0 101 -3 83 0 69 C 0 84 4 100 9 109 Z M 21 102 C 16 94 14 82 17 70 C 17 81 20 93 24 101 Z';
  return [ivPath('Тыльная сторона',edge,ivSkin,ivInk,4.3),ivFill('Пальцы',folds)];
}
function ivOpenHand(cup) {
  const d='M -24 -2 C -25 6 -33 16 -34 34 C -35 47 -43 73 -48 88 C -52 103 -42 109 -36 99 L -21 65 L -26 113 C -27 128 -12 128 -10 116 L -4 68 L 0 123 C 2 136 16 133 16 120 L 14 66 L 25 106 C 28 120 43 116 40 102 L 32 60 C 30 54 31 51 35 53 C 42 57 47 72 56 70 C 67 67 60 51 50 34 C 43 21 26 16 24 -2';
  const c='M -24 -2 C -33 10 -36 38 -34 55 L -37 87 C -37 100 -27 105 -21 99 C -22 117 -5 122 -1 109 C 2 127 18 124 19 110 C 27 119 35 110 35 93 L 34 58 C 38 64 43 72 49 73 C 59 74 62 65 56 55 C 43 34 28 24 24 -2';
  const folds='M 34 56 C 25 45 12 39 14 20 C 17 37 26 38 36 50 Z M -23 53 C -12 55 6 53 12 50 C 9 56 -9 59 -23 53 Z';
  const seams=' M -21 101 C -21 92 -22 80 -19 66 C -18 76 -16 91 -17 101 Z M -1 110 C -2 96 -3 78 0 62 C 2 74 3 95 3 111 Z M 19 111 C 16 96 16 83 18 67 C 20 86 21 96 23 109 Z';
  return [ivPath('Раскрытая ладонь',cup?c:d,ivSkin,ivInk,4.2),ivFill('Складки ладони',folds+(cup?seams:''))];
}
function ivIndexHand() {
  const d='M -24 -2 C -28 6 -39 30 -39 50 C -39 67 -29 74 -23 71 C -20 81 -10 84 -5 79 C -1 86 7 85 11 80 L 11 126 C 11 141 31 141 32 126 L 33 73 C 40 72 43 64 41 49 C 38 26 26 13 24 -2';
  const lines='M -23 71 C -25 61 -26 52 -22 47 C -21 59 -20 65 -19 73 Z M -5 80 C -8 71 -8 57 -4 53 C -4 64 -3 73 -1 81 Z M 10 80 C 8 70 10 59 13 52 C 13 61 14 68 14 81 Z';
  return [ivPath('Указательный палец',d,ivSkin,ivInk,4.3),ivFill('Согнутые пальцы',lines),ivPath('Большой палец','M 40 47 C 43 61 40 70 34 73 C 26 76 23 66 23 55 C 23 51 21 46 19 45',ivSkin,ivInk,4)];
}
function ivOfferHand() {
  return [ivPath('Ладонь','M -24 -2 C -30 13 -46 15 -52 30 C -61 49 -46 55 -41 44 C -38 38 -33 36 -29 39 C -23 43 -35 58 -36 78 C -37 98 -24 105 -18 97 C -12 111 -3 113 4 104 C 9 113 24 109 26 100 C 33 105 42 102 42 86 C 42 64 43 38 34 19 C 30 12 26 7 24 -2',ivSkin,ivInk,4.1),
    ivFill('Пальцы','M -18 97 C -21 87 -19 71 -14 62 C -15 73 -17 86 -14 98 Z M 4 104 C -1 94 0 77 4 67 C 4 83 4 95 8 105 Z M 26 100 C 22 89 21 76 25 68 C 26 79 26 91 30 101 Z M -32 39 C -22 31 -15 24 -13 14 C -13 27 -17 35 -28 44 Z M -17 59 C -1 63 17 61 29 54 C 22 65 3 68 -17 59 Z')];
}
function ivFist(key) {
  const d='M -24 -2 C -30 13 -43 25 -43 43 C -43 60 -34 75 -23 74 C -20 81 -9 85 -2 80 C 3 87 15 87 20 80 C 27 83 36 80 39 70 C 42 58 45 37 37 23 C 31 12 25 5 24 -2';
  const f='M -23 74 C -27 67 -28 50 -26 43 C -24 55 -22 66 -19 75 Z M -2 81 C -5 71 -6 52 -5 41 C -2 50 -1 70 2 80 Z M 20 81 C 19 72 18 57 15 44 C 21 50 23 64 24 80 Z';
  const paths=[ivPath('Костяшки',d,ivSkin,ivInk,4.3),ivFill('Четыре пальца',f)];
  if(!key)paths.push(ivPath('Большой палец','M 34 22 C 44 31 46 51 37 56 C 29 61 16 57 3 55 C -10 53 -8 37 4 36 C 14 34 23 38 23 32',ivSkin,ivInk,4.1));
  return paths;
}
function ivKey(angle) {
  const ring=ivOval(0,0,17),teeth='M -7 60 L -7 84 L -11 92 L -7 96 L -11 102 L -5 108 L -5 119 L 1 124 L 8 115 L 5 106 L 9 98 L 6 90 L 8 83 L 8 60 Z';
  return ivXf([ivLine('Кольцо ключа',ring,8),ivLine('Сталь',ring,3.8,'#EDEDED'),
    ivPath('Лезвие',teeth,'#D6D6D6',ivInk,3.6),ivLine('Канавка','M 0 65 L 0 97',1.8,'#696867'),
    ivPath('Брелок','M -22 29 C -22 13 -17 11 1 11 C 20 11 23 15 23 30 L 23 53 C 23 63 17 65 0 65 C -17 65 -22 64 -22 54 Z','#2A2929',ivInk,4),
    ivLine('Отверстие','M -6 21 C -2 23 2 23 6 21',4,'#EEEEEE')],ivTm([25,80],angle,1));
}
function ivWrench() {
  const d='M -62 -12 C -91 -39 -113 -8 -113 8 L -93 4 C -86 9 -85 21 -91 26 L -111 32 C -98 50 -73 46 -63 24 C -58 12 -51 11 -43 11 L 52 11 C 76 11 76 31 94 31 C 134 31 134 -31 94 -31 C 76 -31 76 -11 52 -11 L -43 -11 C -52 -11 -58 -9 -62 -12 Z';
  let hole='';
  for(let i=0;i<24;i++)hole+=(i?' L ':'M ')+ivPt(add2([94,0],rot2([i%2===0?18:15,0],i*15)));
  return [ivPath('Гаечный ключ',d,'#C6C5C6',ivInk,4.1),ivLine('Штамповка','M -64 -10 C -55 -2 -54 12 -63 24 M 71 -20 C 65 -10 65 10 71 20 M -43 0 L 48 0',2.2,'#777373'),
    ivPath('Накидная головка',hole+' Z','#FFFEFD',ivInk,3.7)];
}
function ivGrip(kind) {
  const out=[ivPath('Основание ладони','M -24 -2 C -32 10 -40 19 -40 47 C -40 74 -28 84 0 86 C 28 89 46 67 46 45 C 46 21 26 13 24 -2',ivSkin,ivInk,4.1)];
  if(kind==='tool')out.push(...ivXf(ivWrench(),ivTm([0,44],0,1.05,1.05)));
  if(kind==='phone')out.push(ivPath('Телефон','M -37 43 L -37 131 C -37 140 -34 144 -26 144 L 27 144 C 36 144 39 140 39 131 L 39 43 C 39 34 36 31 27 31 L -26 31 C -34 31 -37 34 -37 43 Z','#383637',ivInk,4),
    ivFill('Камера',ivOval(-23,131,7),'#141518'),ivFill('Блик',ivOval(-21,129,2),'#DEDFE7'));
  const d='M -40 34 C -44 51 -43 75 -26 75 C -22 75 -20 73 -18 69 C -13 82 -3 84 3 75 C 8 83 19 86 24 75 C 37 85 48 70 44 46 C 40 27 23 24 14 22';
  const seams='M -18 69 C -20 55 -19 45 -16 38 C -16 49 -15 60 -14 70 Z M 3 75 C 0 62 0 48 4 37 C 5 50 5 63 7 76 Z M 24 75 C 25 62 24 49 20 36 C 27 47 30 62 28 77 Z';
  if(kind==='phone')out.push(ivPath('Пальцы','M -32 10 C -47 23 -49 63 -38 96 C -32 111 -21 107 -23 93 C -17 94 -14 87 -17 73 C -11 71 -11 57 -16 50 C -9 48 -10 36 -18 29',ivSkin,ivInk,3.9),
    ivFill('Сгибы','M -23 93 L -32 75 L -19 91 Z M -17 73 L -29 57 L -14 70 Z M -16 50 L -27 42 L -15 47 Z'),
    ivPath('Большой палец','M 35 18 C 48 28 49 61 44 73 C 40 82 28 79 28 67 C 29 51 20 43 20 34',ivSkin,ivInk,4));
  else out.push(ivPath('Согнутые пальцы',d,ivSkin,ivInk,4.2),ivFill('Сгибы',seams));
  return out;
}
function ivCloth() {
  const d='M -52 108 C -36 77 0 40 28 34 C 52 30 62 38 60 60 C 54 100 57 142 47 178 C 40 203 18 200 11 173 C -13 183 -21 172 -18 152 C -49 156 -71 144 -52 108 Z';
  return [ivPath('Ткань',d,'#64CEC3',ivInk,4.1),ivFill('Тень на ткани','M 31 65 C 4 86 -9 129 -16 151 C -11 125 -12 85 31 65 Z M 11 172 L 31 134 C 43 155 26 169 11 172 Z','#4EB2AB'),ivLine('Складка','M 9 173 C 16 162 44 139 33 131 C 22 117 23 91 33 68 M -18 152 C -19 118 -6 91 13 81',3)];
}
function ivHand(view,k,gesture='free',theta=0) {
  const {a}=ivAxis(view);
  const right=k==='ra',palm=['open','listen','offer','phone'].includes(gesture);
  const sx=(right?1:-1)*(palm?-1:1)*(a>2&&!palm&&gesture==='free'?-1:1);
  let paths;
  switch(gesture){
    case 'open':case 'listen':paths=ivOpenHand(gesture==='listen');break;
    case 'one':paths=ivIndexHand();break;
    case 'offer':paths=ivOfferHand();break;
    case 'key':paths=ivKey(-theta*sx).concat(ivFist(true));break;
    case 'cloth':paths=ivXf(ivCloth(),ivTm([0,55],-theta*sx,1,1,[0,55])).concat(ivFist(true));break;
    case 'fist':paths=ivFist(false);break;
    case 'phone':case 'grip':case 'tool':paths=ivGrip(gesture);break;
    default:paths=ivFreeHand(a===2);
  }
  return [ivLayer('hand'+k, (right?'Правая':'Левая')+' кисть',ivXf(paths,ivTm([74,22],0,sx,1)))];
}
function ivChain(t) {
  const angle=keepAngle(ang(sub2(t.w,t.e))-90,t.thetaEnd,.38),m=ivTm(t.w,angle);
  const rings=[],links=[];
  for(let i=-2;i<=2;i++){
    const c=[i*10.4,i*i*1.6-2];
    const d=ivMap(ivOval(0,0,i===-2||i===2?5:6,3.7),v=>proj(ivTm(c,i*19),v));
    rings.push(d);
    if(i<2)links.push('M '+ivPt(add2(c,[3,0]))+' L '+ivPt([c[0]+7,(i+1)*(i+1)*1.6-2]));
  }
  const d=rings.join(' '),join=links.join(' ');
  return ivLayer('chain','Серебряная цепочка · правая рука',ivXf([
    ivLine('Звенья',d,6),ivLine('Серебро',d,2.7,'#F9FAF8'),
    ivLine('Перемычки',join,5.7),ivLine('Блики',join,2.6,'#FDFDFD')],m));
}