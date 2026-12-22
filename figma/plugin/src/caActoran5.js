// Локальная подошва имеет три точки опоры. Поворот обуви меняет точку контакта через кинематику.
function anFootShape(v,m,side){
 const rear=v>2,profile=v===2;
 const dir=v===0?-side*m:v===4?side*m:m;
 const toe=[66,side>0?62:78,88,side>0?69:56,47][v];
 const heel=[34,36,39,39,47][v];
 return {dir,toe,heel,rear,profile}
}
function anShoeContacts(v,m,side){
 const f=anFootShape(v,m,side);
 return [[0,0],[f.dir*(f.heel-f.toe)*.48,53],[f.dir*(f.heel-8),50],[-f.dir*(f.toe-10),51]]
}
function anShoe(k,a,far,opt={}){
 const c=anColor,f=anFootShape(a.mode,a.mirror,(k==='ll'?1:-1)*a.mirror);
 const d=far?'#D7D5D8':c.shoe,sole=far?'#D0CCCE':c.sole;
 const inner=[
  anFill('M -31 -7 C -37 2 -45 9 -67 12 C -87 15 -98 25 -98 41 L -98 45 Q -98 51 -90 51 Q -43 56 31 51 Q 39 51 39 45 L 38 31 Q 37 10 29 -6 Z',d,3.55,'Верх кеда'),
  anFill('M -98 35 C -63 44 14 40 38 35 L 39 45 Q 39 51 31 51 Q -43 56 -90 51 Q -98 51 -98 45 Z',sole,3.1,'Белая подошва')
 ];
 if(f.rear){
  inner.push(anLine('M -42 10 Q -52 13 -54 38 M 26 10 Q 32 19 29 36',1.45,'Швы пятки','#8C888D'));
 }else{
  inner.push(anLine('M -54 9 Q -37 7 -26 16 M -64 12 Q -52 12 -40 20',2.2,'Шнуровка'));
  if(f.profile)inner.push(anLine('M -77 14 Q -64 18 -59 38 M 24 11 Q 15 21 15 37',1.35,'Боковые швы','#8E8B92'));
 }
 const shoe=anLayer(k+'Shoe',k==='ll'?'Левый кед':'Правый кед',...inner);
 const lift=opt.soles&&opt.soles[k]||0;
 if(lift&&f.rear){
  shoe.paths.push(anFill('M -90 26 Q -98 51 -73 55 L 22 55 Q 44 56 33 28 C 28 7 -77 7 -90 26 Z','#DDDADD',2.8,'Подошва в движении'));
  shoe.paths.push(anLine('M -79 27 L 21 27 M -78 38 L 22 38 M -27 43 L -27 48',1.85,'Канавки','#85818A'));
 }
 return anMapLayers([shoe],(x,y)=>[120+f.dir*(x<0?x*f.toe/98:x*f.heel/39),120+y])
}
