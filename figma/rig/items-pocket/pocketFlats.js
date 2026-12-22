function pkPhone(B,F,V){
 const ink=PK_STEEL,t=V.turn
 const shift=d=>ilWarp(d,p=>[p[0]-t*5,p[1]+1])
 ilP(B,'Борт чехла',pkBox(-36,-88,72,148,11),'#167985',ink,2.13)
 ilP(B,'Силикон',shift(pkBox(-35,-89,70,147,10)),'#42D3C0',ink,1.96)
 ilLine(B,'Свет на чехле',shift('M -31 -57 L -31 -76 C -31 -83 -28 -85 -21 -85 L 11 -85 M -31 40 L -31 46 C -31 51 -27 54 -21 54'),1.86,'#BCFFF1')
 if(V.edge){
   for(const [y,h]of [[-59,14],[-36,15],[3,21]])ilP(B,'Кнопки',pkBox(-14,y,28,h,5),'#246973',ink,1.5)
   ilLine(B,'Срез','M 22 -75 L 22 48',1.72,'#C9FFF6')
 }else if(!V.screen){
   const x=-19-t*5
   ilP(B,'Камера',pkBox(x-12,-81,27,42,7),'#286872',ink,1.94)
   for(const y of [-70.8,-51]){
    pkMetal(B,'Оправа',ilOval(x-1,y,8.52),ink,1.64,'#94CEC8')
    ilP(B,'Объектив',ilOval(x-1,y,6.35),'#132332','#142334',1.22)
    ilSolid(B,'Линза',ilOval(x-2,y-1.6,3.54),'#345D79')
    ilSolid(B,'Блик',ilOval(x-3.8,y-2.42,1.91),'#D5FFFF')
   }
   ilP(B,'Вспышка',ilOval(x+20.4,-72,3.71),'#FFF3BA','#355154',1.66)
   ilSolid(B,'Микрофон',ilOval(x+20.4,-60,1.86),ink)
   ilLine(B,'Полоса на чехле',shift('M -24 42 L 12 42 M -24 47 L -8 47'),1.6,'#208F8A')
 }else{
   ilP(B,'Стекло',shift(pkBox(-31,-85,62,139,8)),'#122733',ink,1.75)
   ilSolid(B,'Экран',shift(pkBox(-28,-81,56,131,5)),'#225D76')
   ilSolid(B,'Заставка',shift('M -28 -57 C -6 -37 12 -46 28 -65 L 28 17 C 14 32 -9 16 -28 7 Z'),'#258E9A')
   ilSolid(B,'Волна',shift('M -28 -15 C -13 -4 5 -19 28 -33 L 28 24 C 2 44 -15 13 -28 22 Z'),'#49BEAF')
   ilSolid(B,'Входящее сообщение',shift('M -17 -55 L 9 -55 C 16 -55 16 -42 9 -42 L -12 -42 L -22 -39 L -20 -44 C -23 -48 -22 -55 -17 -55 Z'),'#EBFBF5')
   ilSolid(B,'Ответ',shift('M -3 -34 L 16 -34 C 22 -34 22 -27 19 -24 L 21 -18 L 11 -21 L -3 -21 C -10 -21 -10 -34 -3 -34 Z'),'#FFF0A2')
   ilLine(B,'Строки',shift('M -15 -48 L 7 -48 M -1 -27 L 15 -27'),2.12,'#48757B')
   ilSolid(B,'Динамик',shift(pkBox(-10,-81,20,5,2.4)),ink)
   ilLine(B,'Полоса жестов',shift('M -8 45 L 8 45'),1.98,'#D6FFFF')
 }
 const center=V.screen?-2+2*t:-12*V.dir*V.flat
 return pkPose(B,F,V,[center,0],V.screen?.82:V.flat,(x,y)=>[x,y+V.pitch*x*.16])
}
function pkWallet(B,F,V){
 const ink='#342017',seam='#5E3220',edge='#E0A465',flip=V.turn
 const slab=V.edge?.41:V.flat
 const tr=d=>ilWarp(d,p=>[p[0]+flip*4,p[1]+flip*1.6])
 ilP(B,'Задняя стенка',tr(pkBox(-62,-45,124,91,9)),'#67371F',ink,2.28)
 ilP(B,'Купюры','M -53 -34 L -50 -55 L 26 -49 L 29 -28 Z','#A3C589','#34462F',1.95)
 ilLine(B,'Банкнотная рамка','M -47 -43 L -46 -50 L 15 -45',1.68,'#517344')
 ilP(B,'Карта',pkBox(-8,-57,59,25,4),'#396E9D','#162C44',1.86)
 ilLine(B,'Полоса карты','M -5 -49 L 49 -49',4.04,'#1C3A5C')
 ilP(B,'Отделение',pkBox(-61,-42,123,89,9),'#A65E37',ink,2.14)
 ilSolid(B,'Сгиб','M -60 -32 C -60 -39 -57 -41 -47 -41 L -47 46 C -57 46 -60 42 -60 35 Z','#884524')
 ilLine(B,'Двойная строчка','M -44 -36 L 48 -36 C 53 -36 56 -34 56 -30 L 56 34 C 56 38 53 41 48 41 L -44 41 M -54 -29 L -54 33',1.44,edge)
 ilLine(B,'Сгиб кожи','M -46 -40 L -46 45',1.44,seam)
 if(V.screen){
   ilP(B,'Карман для карты','M -44 -20 L 30 -28 L 30 18 C 6 29 -20 29 -44 31 Z','#814529',seam,1.61)
   ilP(B,'Пропуск',pkBox(-37,-28,57,38,4),'#E8C697',ink,1.66)
   ilSolid(B,'Фотография',pkBox(-32,-23,17,20,2),'#916C53')
   ilLine(B,'Строки','M -10 -21 L 14 -21 M -10 -14 L 9 -14 M -10 -7 L 13 -7',1.83,'#905435')
   ilP(B,'Нижний кармашек','M -44 9 L 29 -3 L 30 29 L -44 36 Z','#AF663E',seam,1.56)
 }else{
   ilP(B,'Хлястик','M -61 -13 L -28 -13 C -18 -13 -15 -7 -15 0 C -15 7 -18 13 -28 13 L -61 13 Z','#8A4828',ink,1.95)
   ilLine(B,'Край застёжки','M -56 -9 L -31 -9 M -55 9 L -31 9',1.38,edge)
   ilP(B,'Оправа кнопки',ilOval(-28,0,6.8),'#6C3D26',ink,1.54)
   pkStud(B,-28,0,4.52)
 }
 if(V.screen)return pkPose(B,F,V,[-4,0],.72,(x,y)=>[y,x*-1+y*V.pitch*.1])
 return pkPose(B,F,V,[-38*V.dir*slab,0],slab,(x,y)=>[x,y+x*(.027+V.pitch*.18)*V.dir])
}
function pkCash(B,F,V){
 const shift=V.screen?1:-1,scale=V.edge?.51:V.flat
 const ink='#233827',line='#3F7950',sand='#F6CF67'
 const box=(n,w=0)=>pkBox(-64+w,-36+n+w,128-2*w,67-2*w,2)
 ilP(B,'Стопка',box(16),'#81A76D',ink,2.18)
 for(let n=13;n>0;n-=4){
   const d=n%3===0?ilWarp(box(n),p=>[p[0]+1.7*V.turn,p[1]]):box(n)
   ilP(B,'Купюра',d,'#D8E9AF','#446941',1.52)
 }
 ilP(B,'Верхняя купюра',box(0),'#B5D99A',ink,2.06)
 ilP(B,'Рамка',box(0,5),'#DFF1BB',line,1.6)
 const x=-34*V.dir
 ilP(B,'Печать',ilOval(x,-3,19,21),'#79AF78',line,1.71)
 ilP(B,'Звезда',pkStar(x,-3,14,7.6,shift*9),'#F3EFAD',line,1.77)
 for(const i of [-52,52]){
   ilSolid(B,'Уголки',ilOval(i,-23,3.68)+' '+ilOval(i,19,3.68),line)
 }
 ilP(B,'Перевязь',pkBox(-8,-37,24,85,1),sand,'#995F25',1.66)
 ilP(B,'Торец перевязи',pkBox(-8,31,24,17,1),'#D79741','#995F25',1.51)
 ilLine(B,'Светлый край','M -4 -32 L -4 26',1.58,'#FFF0B7')
 if(V.screen)ilLine(B,'Насечки','M -5 1 L 13 1 M -5 6 L 13 6 M -5 11 L 13 11',1.52,'#B78337')
 if(V.screen)return pkPose(B,F,V,[-7,0],.74,(x,y)=>[y,x*-1+y*V.pitch*.12])
 return pkPose(B,F,V,[-41*V.dir*scale,0],scale,(x,y)=>[x-V.turn*y*.05,y+x*(V.turn*.055+V.pitch*.11)])
}
