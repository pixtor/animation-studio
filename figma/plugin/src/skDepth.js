function skDepthFold(g,k,sol){
 const root=g.reg[k],m=g.meta.limbs[k],limb=sol.limbs[k],old=skOn(root,'relief-'+k);
 const front=m.role['Ракурс']==='Анфас',back=m.role['Ракурс']==='Сзади';
 const amount=front||back?skFade(-(limb.deltaA+limb.deltaB),14,105):0;
 if(amount<.003||m.split||m.role['Сгиб']!=='Прямая'){
  if(old)old.remove();return
 }
 const w=104,tag='relief-'+k,col='#0F1123',line='#0B0C17';
 const art=old||skMark(skRect(root,'Колено · складки в глубину',0,0,w,w),tag);
 if(!old){
  const vector=(name,path,paint)=>skVector(art,name,path,skPaint(paint));
  if(front){
   vector('Под коленом','M 18 53 C 27 82 75 82 86 55 C 86 65 84 78 79 86 C 61 95 36 90 23 79 C 21 71 19 63 18 53 Z','#181C32').opacity=.65;
   vector('Перегиб ткани','M 19 49 C 29 71 57 74 75 62 C 63 74 29 80 20 57 Z','#1D2139');
   vector('Передний край колена','M 15.8 48.5 C 19 84 81.5 84 87.6 50 C 84.4 87.5 20.1 89.2 15.8 48.5 Z',line);
   vector('Залом на колене','M 17 34 C 28 40 41 41 50 38.5 C 40 43.5 27 42.8 17 34 Z',col)
  }else{
   vector('Тень у подколенной ямки','M 26 45 C 38 38 64 40 84 49 C 68 47 45 52 28 60 Z','#191D33');
   vector('Верхний залом','M 17 49 C 35 38.5 59 38.5 85 48 C 58 41 36 42.5 17 49 Z',line);
   vector('Складка под коленом','M 32 60 C 44 50 67 46 81 49 C 63 49 47 54 32 60 Z',col);
   vector('Нижний залом','M 44 59 C 51 59 72 64 79 70 C 68 65 55 63 44 59 Z',col)
  }
  art.locked=true
 }
 const local=inLocal(g.top,root,limb.e),mirror=front?m.reflection:-m.reflection;
 const mat=spinM([52,52],limb.fold*.45,local);
 art.relativeTransform=mirror<0?relMatrix(mat,[[-1,0,104],[0,1,0]]):mat;
 art.opacity=Math.min(1,amount*.99);
}