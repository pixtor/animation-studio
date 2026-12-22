function pkKeyMetal(B,right){
 const G=ilLayer('metal','Ключ'),ink=right?'#493525':PK_STEEL
 const edge=right?'#DEAD53':'#A6B8C0',shine=right?'#FFF3A7':'#F7FFFF'
 ilP(G,'Ствол ключа','M -8 16 L 6 16 L 6 39 L 12 39 L 12 49 L 7 50 L 7 56 L 11 56 L 11 63 L 8 63 L 8 69 L 1 74 L -8 68 Z',edge,ink,1.98)
 ilLine(G,'Проточка','M -4 23 L -4 66',2.1,shine)
 ilLine(G,'Паз','M 0 25 L 0 69',1.45,right?'#946127':'#647787')
 const head=right?'M -16 0 L -9 -8 L 10 -8 L 16 0 L 16 13 L 8 22 L -8 22 L -16 13 Z':ilOval(0,7,16,16)
 ilP(G,'Головка',head,edge,ink,1.96)
 ilLine(G,'Фаска','M -11 1 C -7 -6 5 -7 10 -2',1.76,shine)
 ilP(G,'Проушина',ilOval(0,2,5.25),'#443E38',ink,1.37)
 B.paths.push(...ilMapLayer(G,p=>ilStep([right?-10:11,25],ilRot(p,right?27:-22),right?1.06:.92)).paths)
}
function pkKeys(B,F,V){
 const ink=PK_STEEL,metal='#BECDD1'
 const rim=ilOval(0,12,16,16)
 ilLine(B,'Кольцо · край',rim,6.41,ink)
 ilLine(B,'Кольцо',rim,3.54,metal)
 for(const i of [false,true])pkKeyMetal(B,V.screen!==i)
 const tag=ilLayer('tag','Брелок')
 ilP(tag,'Петля','M -6 29 C -7 18 7 18 6 29 L 5 41 L -5 41 Z','#693629',ink,1.82)
 ilP(tag,'Брелок','M -13 38 L -5 31 L 6 31 L 14 38 L 18 75 C 16 86 -14 87 -16 76 Z','#AF3A2D','#3A1815',2.09)
 ilLine(tag,'Кант','M -10 41 L -12 74 C -11 81 12 81 14 74 L 11 42',1.55,'#EC8860')
 pkStud(tag,0,39,2.88)
 if(!V.screen){
   ilP(tag,'Значок',pkStar(0,60,10.47,5.8),'#FFCF61','#612619',1.37)
 }else ilLine(tag,'Строчка','M -7 55 L 8 55 M -7 60 L 8 60 M -7 65 L 3 65',1.46,'#F9B476')
 B.paths.push(...ilMapLayer(tag,p=>ilRot(p,-4-V.turn*5)).paths)
 const arc='M -14 20 C -10 29 8 32 14 20'
 ilLine(F,'Кольцо · лицевая дуга',arc,5.75,ink)
 ilLine(F,'Кольцо · свет',arc,2.89,'#E4F0EC')
 return pkPose(B,F,V,[3.2*V.dir,-1],V.edge?.77:1-Math.abs(V.turn)*.063,(x,y)=>[x-V.turn*y*.063,y])
}
function pkTorch(B,F,V){
 const ink=PK_STEEL,turn=V.turn
 const c='#31475A',shade='#1D3040'
 ilP(B,'Ремешок','M -6 56 C -11 74 -1 85 -12 104 C -21 119 -39 108 -33 97 C -23 77 -14 84 -12 56 Z M -12 79 C -33 95 -32 106 -25 105 C -17 104 -14 93 -12 79 Z','#586A77',ink,1.72)
 ilP(B,'Корпус',pkBox(-15,-58,30,123,6),c,ink,2.19)
 ilSolid(B,'Тень корпуса','M 4 -55 L 14 -52 L 14 58 L 5 60 Z',shade)
 ilLine(B,'Грань','M -9 -50 L -9 55',2.36,'#65798A')
 ilP(B,'Заглушка',pkBox(-17,46,34,17,5),'#283746',ink,1.88)
 ilLine(B,'Рифление','M -11 49 L -11 59 M -6 49 L -6 59 M -1 49 L -1 59 M 4 49 L 4 59 M 9 49 L 9 59',1.37,'#607689')
 ilP(B,'Расширение','M -15 -44 L -26 -63 L -26 -84 L 26 -84 L 26 -63 L 15 -44 C 8 -40 -9 -40 -15 -44 Z',c,ink,2.25)
 ilSolid(B,'Тень под ободом','M 11 -77 L 25 -79 L 25 -63 L 14 -45 L 3 -44 Z',shade)
 ilP(B,'Поясок','M -27 -83 C -13 -75 15 -75 27 -83 L 27 -74 C 17 -69 -14 -68 -27 -74 Z','#EE8A32',ink,1.78)
 ilLine(B,'Насечки','M -23 -64 C -10 -60 8 -60 23 -64 M -20 -58 C -10 -55 10 -55 20 -58',1.56,'#122333')
 const h=6.7*V.top
 pkMetal(B,'Обод',ilOval(0,-84,27,h+1.6),ink,1.95,'#647C8A')
 ilP(B,'Отражатель',ilOval(0,-84,21,h),'#FCE6AB','#573A25',1.54)
 ilSolid(B,'Диод',ilOval(0,-84,7,h*.6),'#FFFDE7')
 if(!V.screen)ilP(B,'Выключатель',ilOval(-turn*7,-35,5.51,6.25),'#ED782F',ink,1.57)
 return pkPose(B,F,V,[-3*V.dir,0],1)
}
function pkMic(B,F,V){
 const ink=PK_STEEL,silver='#A4B8C8',turn=V.turn
 ilP(B,'Рукоять','M -19 -61 C -18 -29 -14 46 -12 65 C -9 70 10 69 12 65 L 19 -61 Z','#374258',ink,2.23)
 ilSolid(B,'Тень','M 6 -54 L 18 -59 L 11 65 L 3 66 Z','#253047')
 ilLine(B,'Металл','M -12 -48 L -8 50',2.45,'#6B8091')
 ilP(B,'Пятка','M -13 51 C -6 53 7 53 14 51 L 13 65 C 4 71 -5 70 -12 65 Z','#1E293A',ink,1.87)
 ilLine(B,'Сигнальная полоса','M -11 56 C -5 58 7 58 12 56',3.3,'#F58C41')
 ilP(B,'Кольцо','M -23 -66 C -11 -60 8 -60 23 -66 L 19 -50 C 11 -46 -10 -46 -19 -50 Z','#566A82',ink,1.9)
 ilLine(B,'Обод','M -19 -52 C -9 -48 8 -48 19 -52',3.96,'#F58C41')
 if(!V.screen){
   ilP(B,'Кнопка',pkBox(-6-7*turn,-43,12,18,4),'#17212D',ink,1.36)
   ilSolid(B,'Индикатор',ilOval(-7*turn,-38.5,2.6),'#6DDCC0')
 }
 pkMetal(B,'Сетка',ilOval(0,-87,33,32.6),ink,2.36,silver)
 ilSolid(B,'Сетка · тень','M 5 -118 C 40 -112 40 -64 8 -56 L -8 -57 C 13 -67 24 -97 5 -118 Z','#73889A')
 const arcs=[]
 for(const n of [-24,-16,-8,0,8,16,24]){
   const w=Math.sqrt(31*31-n*n),z=n*.71
   arcs.push(ilD('M',-w,n,'C',-w*.45,z,w*.45,z,w,n),
     ilD('M',n,-w,'C',z,-w*.45,z,w*.45,n,w))
 }
 const mesh=ilWarp(arcs.join(' '),p=>ilAdd([0,-87],ilRot(p,34+9*turn)))
 ilLine(B,'Решётка',mesh,1.4,'#40556B')
 const band=ilD('M',-33,-89,'C',-14,-85+V.pitch*5,12,-85+V.pitch*5,33,-89,'L',33,-83,'C',10,-79+V.pitch*5,-17,-79+V.pitch*5,-33,-83,'Z')
 pkMetal(B,'Стык сетки',band,ink,1.82,'#879DAB')
 ilLine(B,'Блик','M -24 -102 C -20 -109 -10 -113 -6 -113',2.57,'#E0F0FA')
 return pkPose(B,F,V,[-3*V.dir,0])
}
