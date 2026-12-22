// У всех рукоятей остаётся свободная область под четыре пальца и большой.
// Острие, грани и гарда имеют разную толщину в поперечном сечении.
function uspKnight(B,F,A){
 const ink='#1B1B26',gold='#F4BA58',dark='#AD6C2C',shine='#FFF0A3';
 const blade=ilLayer('steel','Стальной клинок');
 ilP(blade,'Клинок','M 0 -408 L 18 -352 L 25 -124 L 25 -84 L 18 -62 L -18 -62 L -25 -84 L -25 -124 L -18 -352 Z','#D8E6EC',ink,2.7);
 ilSolid(blade,'Плоскость у обуха','M 0 -404 L 17 -351 L 24 -120 L 24 -85 L 17 -64 L 0 -64 Z','#8BA3B9');
 ilSolid(blade,'Заточка','M -2 -395 L -16 -350 L -23 -124 L -23 -86 L -16 -101 L -11 -349 Z','#FFFFFF');
 ilSolid(blade,'Кромка','M 3 -395 L 16.8 -350 L 23.6 -124 L 23.6 -87 L 15 -102 L 10 -345 Z','#CFE0E6');
 ilP(blade,'Желобок','M 0 -356 L 6 -327 L 8 -118 L 0 -92 L -7 -118 L -5 -327 Z','#617E99','#4C6276',1.45);
 ilSolid(blade,'Свет в желобке','M 0 -351 L 5 -327 L 7 -119 L 0 -98 Z','#B7D0E0');
 ilSolid(blade,'Холодный блик','M -16 -298 L -6 -322 L -7 -311 L -16 -285 Z M 7 -281 L 12 -292 L 12.5 -279 L 7 -268 Z M -17 -142 L -9 -162 L -9 -153 L -17 -133 Z','#F9FFFF');
 ilLine(blade,'Риска у основания','M -16 -95 L 0 -76 L 16 -95',1.72,'#61748A');
 uspPlane(B,blade,A,.225);
 uspGrip(B,A,{size:12.8,color:'#35445E',dark:'#192034',tape:'#69869C',cross:true});
 uspRing(B,-59,16,10,gold,dark,shine);
 uspRing(B,48,16,9,gold,dark,shine);
 const guard=ilLayer('guard','Крестовина');
 ilP(guard,'Крестовина','M -10 -78 C -29 -81 -54 -76 -70 -61 L -66 -51 L -57 -52 Q -38 -63 -13 -58 L 13 -58 Q 38 -63 57 -52 L 66 -51 L 70 -61 C 54 -76 29 -81 10 -78 Z',gold,ink,2.55);
 ilSolid(guard,'Скошенная грань','M -68 -61 Q -40 -74 -14 -68 L -13 -59 Q -38 -64 -58 -53 L -65 -53 Z M 68 -61 Q 40 -74 14 -68 L 13 -59 Q 38 -64 58 -53 L 65 -53 Z',dark);
 ilLine(guard,'Свет на крестовине','M -59 -65 C -47 -72 -34 -74 -21 -74 M 26 -74 Q 44 -74 54 -67',2.65,shine);
 ilP(guard,'Гнездо камня','M -18 -80 L 0 -92 L 18 -80 L 16 -60 L 0 -50 L -16 -60 Z',gold,ink,2.45);
 ilP(guard,'Гранат','M -10 -75 L 0 -84 L 10 -75 L 7 -63 L 0 -59 L -8 -64 Z',A.near?'#B93F48':'#467285',ink,1.9);
 ilSolid(guard,'Грани вставки','M 0 -82 L 8 -75 L 0 -71 L -8 -75 Z',A.near?'#FA7970':'#91D5D4');
 ilLine(guard,'Блик на вставке','M -6 -74 L -1 -79',2,'#FFF1C7');
 uspPlane(B,guard,A,.28);
 ilP(B,'Яблоко рукояти',ilOval(0,68,17,15.7),gold,ink,2.46);
 ilSolid(B,'Тень снизу','M 13 61 Q 6 79 -13 74 C -6 86 21 84 13 61 Z',dark);
 const cx=A.dx*9;
 ilP(B,'Розетка на навершии',ilOval(cx,67,Math.max(3,8.4*A.width),9.2),A.near?'#BC4248':'#447288',ink,1.84);
 ilLine(F,'Свет на яблоке','M -13 66 Q -10 59 -6 58',2.69,shine)
}
function uspSabre(B,F,A){
 const ink='#221B22',gold='#E6A953',shadow='#A7642C',light='#FFEFAF';
 const blade=ilLayer('steel','Сабельная сталь');
 ilP(blade,'Изогнутый клинок','M -19 -61 C -16 -197 -32 -301 -105 -389 Q -68 -375 -40 -334 C 3 -273 21 -167 18 -60 Z','#DCE5E9',ink,2.7);
 ilSolid(blade,'Острый край','M -17 -66 C -15 -198 -32 -298 -100 -384 C -41 -327 -7 -222 -9 -71 Z','#FCFFFF');
 ilSolid(blade,'Обух','M -92 -381 C -42 -340 -11 -242 2 -129 L 4 -65 L 17 -62 C 20 -181 -2 -274 -41 -333 Q -63 -364 -92 -381 Z','#8DA5B3');
 ilLine(blade,'Дол','M -78 -366 C -21 -304 2 -203 6 -95',3.11,'#627988');
 ilLine(blade,'Грани стали','M -58 -335 C -36 -305 -23 -269 -16 -235 M -9 -210 Q -3 -181 -2 -157',2.06,'#FFFFFF');
 ilSolid(blade,'Блик металла','M -21 -233 L -10 -254 L -7 -244 L -19 -223 Z M -4 -225 L 0 -233 L 4 -221 L -2 -212 Z','#F6FFFF');
 uspPlane(B,blade,A,.115);
 uspGrip(B,A,{size:13,top:58,bottom:56,color:'#5C3131',dark:'#381E26',tape:'#B57956'});
 uspRing(B,-59,16,10,gold,shadow,light);
 uspRing(B,48,16,12,gold,shadow,light);
 const shell=ilLayer('shell','Защита пальцев');
 ilP(shell,'Дужка эфеса','M -33 -63 C -72 -49 -74 41 -24 62 L -6 66 L -2 54 Q -45 39 -44 -7 Q -43 -48 -25 -51 Z',gold,ink,2.52);
 ilSolid(shell,'Поворот дужки','M -31 -52 C -53 -34 -56 35 -12 54 C -53 45 -68 -30 -31 -55 Z',shadow);
 ilLine(shell,'Свет на дужке','M -48 -45 C -65 -18 -58 19 -48 32 M -42 42 Q -36 50 -30 51',2.48,light);
 uspPlane(A.near?F:B,shell,A,.67);
 const guard=ilLayer('hilt','Латунный эфес');
 ilP(guard,'Чашка эфеса','M -52 -55 Q -42 -78 -12 -80 Q 6 -81 23 -73 Q 34 -70 43 -75 L 47 -69 Q 44 -60 26 -60 Q 3 -57 -9 -54 L -32 -46 Q -52 -43 -52 -55 Z',gold,ink,2.4);
 ilSolid(guard,'Патина на латуни','M -50 -55 Q -27 -59 -9 -65 Q 7 -69 27 -67 Q 36 -65 45 -70 Q 42 -61 27 -61 Q 8 -61 -10 -55 Q -45 -40 -50 -55 Z',shadow);
 ilLine(guard,'Насечка','M -41 -62 Q -30 -74 -6 -75 M 0 -75 Q 9 -75 16 -71',2.29,light);
 ilLine(guard,'Чеканка','M -33 -56 Q -16 -60 -19 -68 M -25 -59 Q -3 -66 -3 -74',1.52,'#96582B');
 ilP(guard,'Головка винта',ilOval(7,-66,4.7),light,ink,1.65);
 uspPlane(B,guard,A,.35);
 ilP(B,'Загнутый набалдашник','M -17 50 Q -2 54 14 49 L 25 61 Q 27 66 21 69 Q 0 73 -18 62 Z',gold,ink,2.45);
 ilSolid(B,'Скругление','M -14 59 Q 2 65 21 62 L 23 66 Q 3 71 -16 61 Z',shadow);
 ilLine(F,'Свет на пяте','M -9 55 L 9 54',2.27,light)
}
function uspGleam(B,F,A){
 const ink='#0D1D34',cyan='#2EEFD3',light='#CAFFF7',violet='#7258AF',shell='#263658';
 const blade=ilLayer('crystal','Световая пластина');
 const outline='M -26 -69 L -27 -198 L -16 -240 L -20 -328 L 6 -414 L 18 -372 L 6 -316 L 25 -268 L 25 -93 L 9 -67 Z';
 for(const [w,opacity]of [[27,.095],[15,.17],[7,.31]]){
  ilLine(blade,'Свечение',outline,w,'#21ECD9');blade.paths[blade.paths.length-1].opacity=opacity
 }
 ilP(blade,'Кристаллический клинок',outline,cyan,'#126975',2.3);
 ilSolid(blade,'Теневая грань','M 4 -405 L -7 -323 L 13 -263 L 13 -133 L 5 -96 L 24 -112 L 24 -267 L 5 -316 L 17 -372 Z','#188BA4');
 ilSolid(blade,'Световая жила','M -20 -115 L -20 -190 L -8 -233 L -14 -324 L 4 -388 L -6 -322 L 0 -231 L -10 -184 L -10 -119 Z','#EAFFFB');
 ilSolid(blade,'Отражение в кристалле','M 3 -202 L 4 -287 L 12 -258 L 10 -220 Z M 3 -110 L 4 -181 L 10 -193 L 9 -134 Z M -16 -303 L -16 -328 L -5 -357 Z',light);
 ilLine(blade,'Линия разлома','M 19 -217 L 19 -260 L 2 -307 M -23 -202 L -14 -236',1.62,'#A7FFF3');
 const sparks='M -38 -304 L -38 -285 M -46 -294 L -30 -294 M 34 -180 L 34 -166 M 28 -173 L 40 -173 M -35 -150 L -35 -126';
 ilLine(blade,'Световые блики',sparks,3.8,'#39D6D8');ilLine(blade,'Сердцевина блика',sparks,1.52,light);
 uspPlane(B,blade,A,.415);
 uspGrip(B,A,{size:13.6,top:57,bottom:56,color:'#303E65',dark:'#152539',tape:'#6989A3',band:14,ink});
 uspRing(B,-59,18,11,shell,'#18273A',cyan,ink);
 uspRing(B,47,17,9,shell,'#18273A',cyan,ink);
 const guard=ilLayer('core','Держатель кристалла');
 ilP(guard,'Оправа','M -20 -52 L -43 -65 L -51 -125 L -29 -110 L -19 -87 L -4 -97 L 9 -84 L 30 -126 L 51 -140 L 39 -70 L 14 -52 Z',shell,ink,2.77);
 ilSolid(guard,'Грань оправы','M -48 -120 L -38 -109 L -31 -79 L -13 -61 L -39 -72 Z M 47 -135 L 38 -119 L 28 -76 L 19 -61 L 36 -72 Z',violet);
 ilLine(guard,'Световоды','M -37 -102 L -32 -83 L -23 -76 M 36 -116 L 28 -86 L 19 -79',2.95,cyan);
 ilP(guard,'Окно накопителя','M -18 -73 L -4 -104 L 16 -75 L 0 -56 Z','#121F3C',ink,2.19);
 ilP(guard,'Парящий осколок','M -11 -74 L -3 -93 L 10 -74 L 0 -62 Z',cyan,light,2.3);
 ilSolid(guard,'Преломление','M -3 -92 L 9 -74 L -1 -70 Z','#168AAD');
 uspPlane(B,guard,A,.39);
 ilP(B,'Балансир','M -15 54 L 15 54 L 18 64 L 8 77 L -9 77 L -18 64 Z',shell,ink,2.57);
 ilLine(F,'Кольцо питания','M -15 59 Q 0 62 15 59',3.24,cyan);
 ilSolid(F,'Сигнальные точки',ilOval(-3.5,68,1.79)+' '+ilOval(3.5,68,1.79),light)
}
function uspWood(B,F,A){
 const ink='#392420',maple='#E8B677',shade='#B97A45',light='#FFE2A4',grain='#A96637';
 const blade=ilLayer('maple','Клён');
 ilP(blade,'Клинок из клёна','M -23 -53 L -22 -315 Q -22 -321 -17 -327 L -5 -348 Q 0 -355 5 -348 L 18 -327 Q 22 -322 22 -316 L 24 -53 Z',maple,ink,2.74);
 ilSolid(blade,'Скруглённая фаска','M -21 -79 L -20 -313 Q -20 -320 -16 -325 L -4 -347 L 0 -341 L -11 -315 L -12 -80 Z',light);
 ilSolid(blade,'Тёмная фаска','M 0 -348 L 16 -325 Q 21 -320 20 -314 L 22 -79 L 12 -79 L 10 -314 Z',shade);
 ilLine(blade,'Продольные волокна','M -6 -301 C -1 -288 -6 -257 -3 -234 C -1 -222 -1 -212 -1 -195 M 5 -249 Q 9 -223 6 -200 M -16 -170 Q -15 -157 -16 -141 M 6 -151 L 6 -109 M -5 -143 Q -4 -125 -6 -111',1.49,grain);
 ilLine(blade,'Сучок','M 2 -321 Q 8 -297 3 -289 Q -1 -298 2 -321 Z M 1 -184 C 7 -172 6 -160 -2 -147 C -10 -158 -6 -176 1 -184 Z',1.46,grain);
 ilSolid(blade,'Сердцевина сучка',ilOval(-1,-166,2.3,6.6),grain);
 ilLine(blade,'Потёртости','M -8 -221 L -9 -205 M -6 -103 L -6 -92 M 5 -200 L 5 -192 M 7 -284 L 7 -277',1.8,light);
 uspPlane(B,blade,A,.37);
 uspGrip(B,A,{size:13,color:'#814A34',dark:'#593023',tape:'#CA8D5E',band:12,ink});
 const guard=ilLayer('wood','Дубовая гарда');
 ilP(guard,'Перекладина','M -62 -75 Q -62 -81 -55 -81 L 56 -81 Q 62 -81 62 -73 L 62 -60 Q 62 -55 54 -55 L -55 -55 Q -62 -55 -62 -61 Z','#CE8A4F',ink,2.65);
 ilSolid(guard,'Ребро гарды','M -60 -64 Q -13 -61 60 -64 L 60 -60 Q 59 -56 52 -56 L -53 -56 Q -60 -56 -60 -61 Z','#96552E');
 ilLine(guard,'Свет на дереве','M -56 -75 L -27 -75 M -20 -75 L -12 -75 M 24 -75 L 54 -75',2.53,light);
 ilP(guard,'Деревянные штифты',ilOval(-12,-68,4.1)+' '+ilOval(12,-68,4.1),light,grain,1.8);
 uspPlane(B,guard,A,.29);
 uspRing(B,46,16,8,shade,grain,light,ink);
 ilP(B,'Округлый торец','M -17 55 Q -12 51 3 53 Q 18 51 18 59 L 17 70 Q 16 75 0 75 Q -17 75 -18 69 Z',maple,ink,2.57);
 ilSolid(B,'Торцевая фаска','M 11 55 Q 17 54 16 61 L 15 70 Q 12 74 1 73 L 8 67 Z',shade);
 ilLine(F,'Полированное дерево','M -13 67 L -13 60 Q -9 57 -4 58',2.41,light)
}
