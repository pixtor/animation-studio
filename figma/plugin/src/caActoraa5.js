function aaGestures(){
 return {free:'Свободная',fist:'Кулак',open:'Ладонь',one:'Один',phone:'Телефон',grip:'Гриф',strap:'Ремень сумки',coffee:'Кофе',offer:'Предлагает',watch:'К часам'}
}
function aaHand(k,a,far,opt={}){
 const id=anHandID(opt,k),left=k==='la',c=aaColor,skin=far?'#E4A97F':c.skin;
 if(opt.pockets){
  const hand=anLayer(k+'Hand',left?'Левая кисть · в кармане':'Правая кисть · в кармане',
   anFill('M -22 -8 Q -28 10 -24 50 Q -2 51 22 45 Q 28 24 24 10 L 21 -8 Z',skin,3.2,'Видимая часть ладони'),
   anLine('M 12 27 Q 16 32 15 42',2.2,'Основание большого пальца'));
  return anMapLayers([hand],(x,y)=>[74+(left?-x:x),22+y])
 }
 if(id!=='coffee'&&id!=='strap'){
  const base=anHand(k,a,far,opt);
  for(const g of base)for(const p of g.paths)if(p.fill===anColor.skin||p.fill===anColor.darkSkin)p.fill=skin;
  return anMapLayers(base,(x,y)=>[x,22+(y-22)*1.045])
 }
 const mirror=left?1:-1;
 if(id==='strap'){
  const hand=anLayer(k+'Hand',left?'Левая кисть · держит ремень':'Правая кисть · держит ремень',
   anFill('M -22 -7 Q -25 6 -33 15 C -39 31 -31 60 -19 61 C -12 64 -9 61 -6 58 Q 4 69 11 60 Q 21 65 25 54 Q 38 55 35 42 C 33 32 26 30 30 20 Q 27 9 20 -7 Z',skin,3.2,'Пальцы на ремне'),
   anLine('M -6 58 Q -14 46 -11 31 M 11 60 Q 4 49 6 32 M 25 54 Q 20 48 19 34',2,'Костяшки'),
   anFill('M -28 18 C -32 27 -32 49 -20 56 Q -10 60 -9 50 L -12 34 Q -7 25 0 23',skin,2.4,'Большой палец'));
  return anMapLayers([hand],(x,y)=>[74+x*mirror,22+y]);
 }
 const palm=anLayer(k+'Hand',left?'Левая кисть · за стаканом':'Правая кисть · за стаканом',
  anFill('M -22 -7 C -26 11 -41 18 -33 47 C -21 77 17 75 37 61 Q 50 53 45 39 Q 34 8 21 -7 Z',skin,3.1,'Основание ладони'));
 const object=anLayer(k+'Cup','Стакан кофе',
  anFill('M -14 11 Q 7 6 35 11 L 46 95 L -24 95 Z','#FFFBF2',3.1,'Стакан'),
  anFill('M -19 36 Q 8 30 40 36 L 44 75 Q 9 69 -22 75 Z','#C2956B',2.4,'Картонная манжета'),
  anLine('M -13 40 L -16 71 M -6 39 L -8 70 M 1 39 L 0 70 M 8 38 L 8 70 M 16 39 L 17 70 M 25 39 L 27 70 M 32 40 L 35 70',1.45,'Рифление','#946745'),
  anFill('M -28 94 Q 9 89 49 94 L 49 101 L 44 103 L 43 114 Q 9 120 -21 114 L -22 103 L -28 101 Z','#FFFCF6',2.8,'Крышка'),
  anLine('M -21 103 Q 7 98 44 103 M -19 114 Q 7 109 40 114',1.7,'Кромка крышки'));
 const fingers=anLayer(k+'Fingers','Хват стакана',
  anFill('M -29 18 Q -15 20 -13 25 Q -11 27 -13 31 Q -4 33 -6 42 Q -1 49 -6 56 C 2 65 -5 76 -16 74 Q -29 74 -37 68 C -46 65 -43 53 -39 50 Q -46 40 -38 35 Q -42 29 -36 24 Q -35 17 -29 18 Z',skin,3.1,'Пальцы'),
  anLine('M -39 50 Q -28 56 -6 56 M -38 35 Q -20 42 -6 42 M -36 24 Q -26 31 -13 31',2,'Сгибы'),
  anFill('M 42 39 Q 52 62 44 69 C 34 77 26 66 29 59 Q 32 51 39 52',skin,2.7,'Большой палец'));
 const list=opt.items&&opt.items[k]===false?[palm,fingers]:[palm,object,fingers];
 return anMapLayers(list,(x,y)=>[74+x*mirror,22+y])
}
