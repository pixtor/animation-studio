function anGestures(){
 return {free:'Свободная',fist:'Кулак',open:'Ладонь',one:'Один',phone:'Телефон',grip:'Гриф',wheel:'На руле',offer:'Предлагает',watch:'К часам'}
}
function anHand(k,a,far,opt={}){
 const c=anColor,f=far?c.darkSkin:c.skin;
 const g=anHandID(opt,k),left=k==='la',sign=left?-1:1,back=a.mode>2;
 const mirror=sign*(back?-1:1);
 const paths=[];
 const ink=(d,w=2,name='Пальцы')=>paths.push(anLine(d,w,name));
 const fill=(d,name='Ладонь и пальцы')=>paths.push(anFill(d,f,3.35,name));
 let dir=mirror;
 if(g==='free'){
  const profile=a.mode===2;
  if(profile){
   fill('M -20 -6 C -20 17 -38 28 -34 64 C -33 75 -27 86 -20 87 C -18 95 -10 98 -4 95 C 2 103 12 103 14 95 C 22 101 31 94 27 82 C 22 60 35 33 23 14 L 20 -6 Z');
   ink('M -20 87 Q -27 72 -22 55 M -4 95 Q -13 81 -10 57 M 14 95 Q 6 79 9 56',2.2);
  }else if(back){
   fill('M -21 -7 C -17 13 -37 32 -29 62 C -28 73 -18 91 -11 91 Q -5 100 2 94 Q 9 99 14 93 Q 22 85 12 68 L 12 54 C 17 70 36 68 31 54 C 25 43 34 31 21 9 L 21 -7 Z');
   ink('M -11 91 Q -21 74 -19 53 M 2 94 Q -9 76 -6 56 M 14 93 Q 15 89 9 81 L 8 56 M -18 56 Q -4 57 12 54 M 9 35 Q 8 45 14 49');
  }else{
   fill('M -21 -7 C -22 9 -34 31 -28 59 Q -25 78 -16 83 Q -13 89 -7 90 Q 1 98 7 94 C 18 98 20 89 16 81 Q 12 64 15 38 C 16 61 24 68 31 61 C 36 55 30 47 30 33 Q 30 20 21 6 L 21 -7 Z');
   ink('M -16 83 Q -23 71 -23 56 M -7 90 Q -17 73 -16 50 M 7 94 C 0 89 -6 68 -4 51',2.05);
  }
 }else if(g==='open'){
  dir=-sign;
  fill('M -21 -9 C -21 8 -33 12 -35 32 L -55 65 C -62 79 -46 88 -38 76 L -21 52 L -32 92 C -37 108 -19 111 -14 98 L -4 60 L -7 106 C -7 121 11 121 12 106 L 14 60 L 22 95 C 26 111 43 106 40 91 L 32 44 Q 46 61 57 62 C 69 63 72 49 62 43 L 41 25 C 33 17 21 15 21 -9 Z');
  ink('M 33 43 C 17 40 11 31 12 20 M -18 16 Q -6 11 4 12',2.2,'Складки ладони');
 }else if(g==='one'){
  fill('M -20 -9 Q -22 11 -29 24 C -36 32 -33 47 -25 49 Q -25 61 -14 62 Q -10 69 2 65 L 5 103 C 6 121 28 121 29 104 L 29 47 Q 38 29 22 7 L 21 -9 Z');
  ink('M -25 49 Q -13 52 -2 48 M -14 62 Q -1 61 3 55 M 2 65 L 2 48');
  fill('M 25 23 C 13 14 1 14 -6 23 Q -15 39 -5 53 C 1 61 9 58 11 52 L 14 39 Q 21 39 25 35','Большой палец снаружи');
 }else if(g==='phone'){
  fill('M -21 -7 Q -24 9 -32 27 Q -44 43 -30 67 L 18 81 Q 40 55 40 22 Q 32 10 21 -7 Z','Основание кисти');
  const phone=!(opt.items&&opt.items[k]===false);
  if(phone){
   paths.push(anFill('M -22 10 L 28 10 Q 35 10 35 18 L 35 115 Q 35 123 26 123 L -23 123 Q -31 123 -31 115 L -31 19 Q -31 10 -22 10 Z','#514F51',3.3,'Телефон'));
   paths.push(anFill('M -26 94 Q -26 88 -20 88 L -15 88 Q -10 88 -10 94 L -10 112 Q -10 118 -16 118 L -20 118 Q -26 118 -26 112 Z','#353436',1.8,'Камера'));
   paths.push(anPaint(anOval(-18,96,4)+' '+anOval(-18,110,4),c.ink,'Объективы'));
  }
  fill('M 15 0 C 32 4 44 24 44 57 C 44 81 30 89 9 89 C -2 89 -4 77 5 72 C -15 75 -21 64 -12 56 C -28 52 -25 41 -15 38 C -26 34 -23 20 -12 20 Q 15 20 16 10','Пальцы на телефоне');
  ink('M 5 72 C 15 72 26 69 32 62 M -12 56 C 3 59 19 54 24 49 M -15 38 C 1 40 12 38 20 32',2.15);
 }else if(g==='offer'){
  dir=-sign;
  fill('M -20 -7 L -24 15 C -39 30 -39 59 -36 75 C -35 88 -21 89 -17 80 C -16 96 -2 98 3 85 C 7 92 18 89 20 79 Q 27 80 29 74 C 32 59 25 40 36 34 C 44 37 53 44 64 42 C 76 41 75 25 64 24 L 45 18 Q 26 0 20 -6 Z');
  ink('M -17 80 Q -19 59 -15 50 M 3 85 Q 1 61 3 47 M 20 79 Q 18 58 19 49 M 37 34 Q 20 31 11 22');
 }else{
  const grip=g==='grip'||g==='wheel';
  if(grip&&g!=='wheel'&&!(opt.items&&opt.items[k]===false)){
   paths.push(anFill('M -64 33 L 64 33 L 64 54 L -64 54 Z','#494852',2.6,'Гриф'));
   paths.push(anPaint('M -64 36 L 64 36 L 64 41 L -64 41 Z','#777681','Блик на грифе'));
  }
  fill('M -21 -7 C -20 3 -32 10 -35 26 C -39 41 -36 53 -27 55 C -26 64 -15 67 -8 63 Q 2 71 11 65 C 24 68 33 58 33 42 Q 37 23 28 13 L 21 -7 Z','Согнутые пальцы');
  ink('M -27 55 Q -31 45 -25 33 M -8 63 Q -16 48 -11 35 M 11 65 Q 2 53 6 38',2.1);
  if(g==='watch'){
   ink('M 22 27 Q 18 39 25 45',2.15,'Большой палец');
  }else{
   fill('M 32 23 Q 38 35 29 47 C 22 54 12 55 4 50 L -7 43 C -16 35 -7 24 3 27 L 15 31 Q 15 25 19 20','Большой палец снаружи');
  }
 }
 const group=anLayer(k+'Hand',left?'Левая кисть':'Правая кисть',...paths);
 return anMapLayers([group],(x,y)=>[74+x*dir,22+y])
}
function anWatch(a,k,far,opt){
 const c=anColor,back=a.mode>=3,g=anHandID(opt,k);
 const show=g==='watch'||(!back&&!far),cx=a.mode===0?8:0,cy=-5;
 const list=[anFill('M -24 -11 Q -2 -15 24 -11 L 24 5 Q 1 8 -24 5 Z',c.belt,2.7,'Кожаный ремешок')];
 if(show){
  list.push(anFill(anOval(cx,cy,17,17),c.chrome,2.8,'Корпус часов'),anFill(anOval(cx+1,cy,12,12),c.dial,1.9,'Циферблат'));
  list.push(anLine(anTranslatePath('M -6 -3 L 1 0 L 4 -8 M 1 0 L 0 5',cx,cy),2.1,'Стрелки'));
 }else{
  list.push(anFill(anOval(23,cy,5,14),c.chrome,2.25,'Корпус сбоку'));
 }
 return anLayer('watch','Часы · левая рука',...list)
}
