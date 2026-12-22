// Плечо и предплечье соединены общей опорой локтя. Длина между суставами
// задаёт форму мышцы, радиусы запястья и локтя остаются постоянными.
function emrArm(d,k,exposed){
 const {v,t}=emrProfile(d),a=d.sol.limbs[k];
 const L=dist2(a.s,a.e),F=dist2(a.e,a.w);
 const far=emrFar(d,k),left=k==='la';
 const side=(left?1:-1)*(t>=3?-1:1);
 const upper=emrAxes(a.s,a.e,side),fore=emrAxes(a.e,a.w,side);
 const reach=clamp2(L/110,.45,1.04),down=clamp2(F/123,.32,1.08);
 const skin=far?'#975837':EMR.skin,line=EMR.ink,crease=far?'#703B2A':'#713723';
 const name=left?'Левая':'Правая';
 const size=far?.879:t===2?1.045:1;
 const top=-43*size,wide=38*size;
 const edge='M '+(-31*size)+' '+(-15*size)+' C '+(-26*size)+' '+(top-6)+' '+(13*size)+' '+(top-10)+' '+(28*size)+' '+(-28*size)+
  ' C '+(38*size)+' '+(-18*size)+' '+wide+' '+(5*reach)+' '+(wide-2)+' '+(26*reach)+
  ' C '+(wide+7)+' '+(47*reach)+' 27 '+(L-24*reach)+' 25.7 '+(L-4)+
  ' C 26 '+(L+13)+' 17 '+(L+25)+' 0 '+(L+25)+
  ' C -18 '+(L+25)+' -26 '+(L+14)+' -25.3 '+L+
  ' C -25.6 '+(L-23*reach)+' '+(-39*size)+' '+(67*reach)+' '+(-35.5*size)+' '+(42*reach)+
  ' C '+(-40*size)+' '+(18*reach)+' '+(-37.3*size)+' 1 '+(-31*size)+' '+(-15*size)+' Z';
 const paths=[
  emrPath('Дельтовидная мышца и плечо',edge,skin,line,2.52),
  emrFill('Тень под плечом','M -28 '+(18*reach)+' Q -21 '+(41*reach)+' -4 '+(45*reach)+' Q -23 '+(45*reach)+' -28 '+(18*reach)+' Z',far?'#844929':EMR.skinShade),
  emrLine('Линия бицепса','M -18 '+(55*reach)+' Q -11 '+(65*reach)+' -11 '+(82*reach),crease,1.95)
 ];
 if(t===3||t===4)paths[2]=emrLine('Линия трицепса','M -15 '+(48*reach)+' Q -4 '+(55*reach)+' -6 '+(74*reach),crease,1.76);
 const shoulder=emrLayer(k+'-upper',name+' рука · плечо',emrMap(paths,upper.frame),a.s);
 if(!far&&exposed){
  const shape=shoulder.paths[0];
  const edge=emrShoulderEdge(shape.d,exposed);
  shape.stroke='none';shape.w=0;
  shoulder.paths.push(emrLine('Наружный контур плеча',edge,line,2.52))
 }
 const elbow='M -25 0 C -28 '+(19*down)+' -32 '+(30*down)+' -30 '+(45*down)+
  ' C -28 '+(65*down)+' -19.3 '+(F-19*down)+' -17.3 '+(F+2)+
  ' Q 0 '+(F+14)+' 17.4 '+(F+2)+
  ' C 18 '+(F-20*down)+' 29 '+(64*down)+' 29.5 '+(42*down)+
  ' C 30 '+(31*down)+' 28 '+(17*down)+' 25.4 0';
 const bridge=' C 25 -15 12 -23 0 -23 C -13 -23 -25 -12 -25 0 Z';
 const wrist=[
  emrFill('Предплечье',elbow+bridge,skin),
  emrLine('Контур предплечья',elbow,line,2.45),
  emrLine('Ямка локтя','M -15 2 Q -6 -1 4 2',crease,1.94)
 ];
 const fold=normalizeDeg(ang(fore.v)-ang(upper.v))*side;
 if(Math.abs(fold)>30)wrist[2]=emrLine('Локтевой сгиб',fold>0?'M 22.9 1 Q 18 -13 7 -14':'M -23 2 Q -19 -12 -6 -13',line,1.9);
 if(Math.abs(fold)>78)wrist[2]=emrLine('Контур сгиба',fold>0?'M 25.2 .3 C 24 -14 14 -23 -1 -23':'M -25 .5 C -25 -12 -14 -23 0 -23',line,2.24);
 const lower=emrLayer(k+'-lower',name+' рука · предплечье',emrMap(wrist,fore.frame),a.e);
 const joining=emrLayer(k+'Cuff',name+' рука · запястье',emrMap([
  emrFill('Стык с кистью','M -15 -10 Q -3 -20 15 -11 L 15 3 Q -1 16 -15 3 Z',EMR.skin)
 ],emrBasis(a.w,fore.n,fore.v)),a.w);
 const out=[shoulder];
 if(left&&v<=4)out.push(emrLion(d,upper,a,reach));
 out.push(lower);
 return {layers:out,joining}
}
function emrLion(d,axes,joint,reach){
 // Грива, уши, надбровья, нос и скулы составляют один рисунок на левом плече.
 // Вращение проецирует его на видимую часть дельтовидной мышцы.
 const {v}=emrProfile(d),ink='#613520',pale='#804529';
 const mane='M -20 -21 L -26 -23 Q -19 -29 -12 -28 L -17 -33 L -5 -31 L 2 -35 L 1 -31 Q 15 -34 21 -27 L 17 -27 Q 26 -20 27 -12 L 24 -13 Q 31 -4 28 6 L 25 3 L 26 15 L 21 13 L 18 23 L 14 20 Q 15 28 5 31 L 7 28 L 1 36 L -6 30 L -4 34 L -16 24 L -15 27 L -23 15 L -26 18 L -27 4 L -30 6 Q -31 -4 -26 -13 L -28 -15 Z';
 const face='M -14 -15 Q -20 -22 -23 -17 Q -25 -12 -19 -9 M 11 -16 Q 17 -23 21 -19 Q 23 -16 19 -11 M -15 -11 Q -2 -22 13 -14 C 18 -7 18 1 13 8 Q 11 15 4 19 Q -4 23 -10 17 Q -15 14 -16 9 Q -21 -2 -15 -11 Z';
 const muzzle='M -10 1 Q -5 -3 0 2 Q 6 -4 10 3 Q 11 8 7 10 Q 3 12 0 9 Q -4 13 -9 9 Q -13 7 -10 1 Z M -6 11 Q -1 16 6 11';
 const paths=[
  emrLine('Грива',mane,ink,1.82),emrLine('Лев · морда и уши',face,ink,1.64),
  emrLine('Скулы и пасть',muzzle,ink,1.53),
  emrFill('Нос','M -4 2 Q 0 0 4 2 Q 4 4 0 6 Q -4 5 -4 2 Z',ink),
  emrLine('Надбровья и глаза','M -12 -7 Q -8 -8 -4 -5 M 4 -5 Q 8 -9 11 -7 M -8 -5 L -7 -4 M 7 -5 L 8 -4 M 0 6 L 0 9',ink,2.1),
  emrLine('Штрихи гривы','M -22 -3 Q -25 2 -22 9 M 22 -6 Q 26 3 21 7 M -13 21 L -7 25 M 4 25 Q 10 24 11 20 M -10 -23 Q -2 -24 2 -27 M 9 -21 L 14 -22',pale,1.6)
 ];
 const rx=[.65,.867,1,.862,.55][v],dx=[12.3,5,0,6.1,14.4][v];
 const fn=([x,y])=>{
  const u=x*rx+dx;
  const px=u-.00011*u*u*u;
  const py=14*reach+y*(.9+.08*reach)+.002*px*px;
  return proj(axes.frame,[px,py])
 };
 return emrLayer('laLion','Левое плечо · татуировка льва',emrCurve(paths,fn),joint.s)
}
