function aaShoeContacts(v,m,side){
 const pts=anShoeContacts(v,m,side);
 for(let i=1;i<pts.length;i++)pts[i][1]+=4;
 return pts
}
function aaShoe(k,a,far,opt={}){
 const c=aaColor,side=(k==='ll'?1:-1)*a.mirror,f=anFootShape(a.mode,a.mirror,side);
 const d=far?'#DEDDE1':c.shoe,sole=far?'#D8D6D8':c.sole;
 const inner=[
  anFill('M -33 -11 C -40 -3 -46 6 -68 9 Q -98 13 -98 39 L -98 47 Q -97 55 -88 55 Q -45 59 31 54 Q 39 54 39 49 L 38 25 Q 36 4 30 -9 Z',d,3.4,'Верх кеда'),
  anFill('M -98 35 C -63 47 12 35 38 35 L 39 49 Q 39 54 31 54 Q -45 59 -88 55 Q -98 55 -98 47 Z',sole,3.4,'Подошва')
 ];
 if(f.rear){
  inner.push(anLine('M -65 11 Q -48 14 -44 39 M 13 0 Q 24 11 22 35',1.8,'Швы пятки','#625F63'))
 }else{
  inner.push(anLine('M -93 20 C -75 15 -52 23 -43 40 M -46 8 Q -28 19 -22 38 M 26 6 Q 14 15 13 35',1.65,'Крой кеда','#625F63'));
  let laces='';
  for(let j=0;j<3;j++){
   const u=f.profile?-36-j*13:-40-j*8,v=f.profile?-1+j*5:3+j*7.5;
   const lace=f.profile?'M -6 2 Q 0 -4 10 9 Q 12 15 6 14 Q -1 8 -6 9 Q -11 8 -6 2 Z':
    'M -9 0 C -1 -6 29 -5 36 3 Q 38 10 30 9 C 22 5 -1 4 -7 7 Q -16 7 -9 0 Z';
   laces+=' '+anTranslatePath(lace,u,v)
  }
  inner.push(anFill(laces,d,2.1,'Три шнурка'))
 }
 const shoe=anLayer(k+'Shoe',k==='ll'?'Левый кед':'Правый кед',...inner);
 if(opt.soles&&opt.soles[k]&&f.rear){
  shoe.paths.push(anFill('M -94 27 Q -104 53 -75 56 L 18 56 Q 43 57 35 27 C 28 8 -78 8 -94 27 Z','#E1DFDF',2.75,'Поднятая пятка'),
   anLine('M -80 27 L 21 27 M -75 38 L 22 38 M -27 43 L -27 50',1.8,'Рельеф подошвы','#898589'))
 }
 return anMapLayers([shoe],(x,y)=>[120+f.dir*(x<0?x*f.toe/98:x*f.heel/39),120+y])
}
function aaTrousers(k,a,z,meta,m,opt){
 const c=aaColor,far=meta.depth<0,shade=far?c.jeans:c.denim;
 const shoe=anPlace(aaShoe(k,a,far,opt),m);
 if(opt.folded&&opt.folded[k]){
  const parts=anTrouser(k,a,z,meta,m,opt).filter(g=>g.key!==k+'Shoe');
  for(const g of parts)for(const p of g.paths)if(p.fill===anColor.denim||p.fill===anColor.darkPants)p.fill=shade;
  return a.mode===0?[...shoe,...parts]:[...parts,...shoe]
 }
 const pants=anTube([z.s,z.e,z.w],[41,34,32],true,k+'Leg',shade,far);
 pants.name=k==='ll'?'Джинсы · левая штанина':'Джинсы · правая штанина';
 const side=(k==='ll'?1:-1)*(a.mode>2?-1:1),theta=ang(sub2(z.w,z.e))-90;
 const hem=anLayer(k+'Hem','Складки на джинсах',
  anFill('M -32 -44 Q -31 -39 -37 -30 C -43 -21 -31 -15 -35 -6 Q -36 2 -32 6 Q -6 -8 30 8 Q 36 4 34 -5 C 40 -16 38 -24 32 -33 L 32 -43',shade,3.15,'Низ штанины'),
  anPaint('M -33 -28 Q -20 -24 2 -38 Q -16 -22 -33 -25 Z M -22 -12 Q 0 -26 26 -6 Q 4 -20 -22 -12 Z',c.ink,'Сгибы ткани'));
 const knee=anLayer(k+'Knee','Сгиб колена',
  anPaint('M -23 2 Q -8 16 11 15 Q -14 14 -23 2 Z M -21 16 Q -6 25 6 26 Q -12 26 -21 16 Z',c.ink,'Складки у колена'));
 const detail=anPlace([hem],anAt(z.w,theta,[0,0],1,-side));
 if(a.mode===2||a.mode===1&&!far||a.mode===3&&!far){
  const offset=a.mode===2?9:side*24;
  const A=pointM(z.s,[1,0],offset),E=pointM(z.e,[1,0],offset),W=pointM(z.w,[1,0],offset);
  const mid=pointM(W,toUnit(z.w,z.e),24);
  pants.paths.push(anLine('M '+anCoord(A)+' L '+anCoord(E)+' L '+anCoord(mid),1.6,'Продольный шов',c.blue));
 }
 return [...shoe,pants,...anPlace([knee],anAt(z.e,theta,[0,0],1,-side)),...detail]
}
