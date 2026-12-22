const TMR_KHAKI={near:'#AC996D',far:'#A28F65',dark:'#88744E',seam:'#594734',rim:'#C4AF7E',ink:'#251D14'}
function tmrBackPocket(G,x,w){
 const c=TMR_KHAKI
 const d='M -26 -2 L 26 -2 L 23 30 L 1 36 L -23 31 Z'
 const shape=s=>ilWarp(s,([u,y])=>[x+u*w,588+y])
 ilP(G,'Задний карман',shape(d),'#A99264',c.seam,1.58)
 ilP(G,'Клапан кармана',shape('M -26 -3 L 26 -3 L 26 5 L 0 11 L -26 6 Z'),'#B59F71',c.seam,1.45)
 ilSolid(G,'Заклёпка',ilOval(x,593,1.83),c.seam)
}
function tmrLegFrame(V,A,b){
 const width=V.edge?1.31:V.oblique?.966:1,dir=V.edge?V.dir:A.screen
 return ([x,y])=>ilNode(b.s,b.a,dir*x*width,y<0?y*width:y*b.lengthA/184)
}
function tmrSeat(V,sol){
 const c=TMR_KHAKI,P=ilLayer('hip','Шорты · таз')
 const project=([x,y])=>ilProj(sol.m[0],ilHome(x*V.dir,y))
 // Обе боковые линии продолжают реальные касательные штанин. В профиле
 // ближайшее бедро даёт передний и задний край, дальняя нога лежит за ним.
 const side=sign=>{
   const k=V.edge?V.near+'l':(sign*(V.back?-1:1)*V.dir===1?'ll':'rl')
   const q=sol.limbs[k],A=ilSide(V,k)
   const frame=tmrLegFrame(V,A,{s:q.s,a:ilUnit(q.s,q.e),lengthA:ilNorm(ilSub(q.s,q.e))})
   const belt=project([V.edge?-7+sign*74:sign*86.5+(V.oblique?(V.back?3:-3):0),566])
   const outside=!V.edge||sign>0
   const c=outside?[[42,-2],[42,21],[45,42],[45,62]]:[[-42,1],[-42,43],[-41,99],[-43,144]]
   const path=c.map(frame)
   const f=V.edge?(outside?.47:.21):.22
   const to=cvEval(path,f),unit=ilUnit(cvEval(path,f-.03),to)
   const ctrl=project([V.edge?-7+sign*73:sign*86+(V.oblique?(V.back?3:-3):0),V.edge?589:577])
   const inner=cvEval([[-42,1],[-42,43],[-41,99],[-43,144]].map(frame),.48)
   return {belt,ctrl,to,neck:ilStep(to,unit,V.edge?-14:-9),inner}
 }
 const a=side(-1),b=side(1),mid=project([V.edge?-6:V.oblique?(V.back?11:-11):0,635])
 const l=ilD('M',a.belt,'C',a.ctrl,a.neck,a.to)
 const across=ilUnit(a.belt,b.belt),span=dp(across,ilSub(b.inner,a.inner))
 let h,segment
 if(!V.edge&&span>5){
  const dx=Math.min(31,span*.33)
  const curve=ilD('C',ilStep(a.inner,across,dx*.32),ilStep(mid,across,-dx*.7),mid,
   'C',ilStep(mid,across,dx*.7),ilStep(b.inner,across,-dx*.32),b.inner)
  h=ilD('L',a.inner,curve,'L',b.to)
  segment=ilD('M',a.inner,curve)
 }else{
  h=ilD('C',ilPoint(a.to,mid,.28),ilStep(mid,across,-26),mid,
   'C',ilStep(mid,across,26),ilPoint(b.to,mid,.28),b.to)
 }
 const r=ilD('C',b.neck,b.ctrl,b.belt)
 const face=ilD('M',a.belt,'C',a.ctrl,a.neck,a.to,h,r,'Z')
 ilSolid(P,'Верх шорт',face,c.near)
 if(segment)ilLine(P,'Шаговый шов',segment,2.02,c.ink)
 ilLine(P,'Переход под ремнём',l+ilD(' M',b.to,r),2.06,c.ink)
 return P
}
function tmrSeatDetails(V,sol){
 const c=TMR_KHAKI,P=ilLayer('shortsTop','Шорты · карманы и швы')
 if(V.back){
  if(V.oblique){
   ilLine(P,'Средний шов','M 28 565 C 30 589 26 616 12 629',1.64,c.seam)
   tmrBackPocket(P,-11,1.03);tmrBackPocket(P,52,.51)
  }else{
   tmrBackPocket(P,-37,.96);tmrBackPocket(P,37,.96)
   ilLine(P,'Средний шов','M 0 568 L 0 632',1.62,c.seam)
  }
 }else if(!V.edge){
  const front=V.oblique?'M -35 569 C -36 597 -29 615 -17 631 M -19 576 C -17 604 -22 610 -27 613 M -22 629 L -17 632 M 48 570 C 50 592 67 599 79 602':
   'M 0 570 L 0 632 M 15 573 C 16 599 13 611 1 613 M -18 631 C -7 629 7 629 19 631 M -50 566 C -59 591 -62 594 -82 602 M 50 566 C 59 591 62 594 82 602'
  ilLine(P,'Ширинка и карманы',front,1.67,c.seam)
 }else ilLine(P,'Карманы','M -46 570 C -45 586 -34 594 -7 602 M 26 584 L 46 578',1.67,c.seam)
 return ilMapLayer(P,p=>ilProj(sol.m[0],ilHome(p[0]*V.dir,p[1])))
}
function tmrBelt(V,sol){
 const c=TMR_KHAKI,B=ilLayer('belt','Шорты · ремень и шлёвки')
 const m=V.edge?-7:V.oblique?(V.back?3:-3):0,w=V.edge?75:88
 const point=([x,y])=>[m+x*w/88,y-6*x*x/7744]
 const band=d=>ilWarp(d,point)
 ilP(B,'Ремень',band('M -88 553 C -78 551 61 551 88 553 L 87 572 C 73 575 -72 575 -87 572 Z'),'#592F28',c.ink,1.95)
 ilLine(B,'Срез',band('M -86 557 C -28 556 41 556 86 557'),1.66,'#8E4B31')
 if(!V.back){
   const x=V.edge?-84:V.oblique?-38:0,k=V.edge?.32:V.oblique?.86:1
   const buckle=p=>band(ilWarp(p,([u,y])=>[x+u*k,562+y]))
   ilP(B,'Пряжка',buckle('M -17 -11 L 16 -11 L 16 12 L -17 12 Z'),'#CAAC73',c.ink,1.84)
   ilP(B,'Середина пряжки',buckle('M -12 -6 L 11 -6 L 11 7 L -12 7 Z'),'#53312A',c.ink,1.22)
   if(!V.edge)ilLine(B,'Язычок',buckle('M 1 0 L 14 0'),2.37,'#D6C08A')
 }
 for(const x of (V.edge?[-57,14,69]:V.back?[-70,3,68]:V.oblique?[-70,7,70]:[-48,48])){
  const d=band(ilD('M',x-4,549,'L',x+4,549,'L',x+5,577,'L',x-5,577,'Z'))
  ilP(B,'Шлёвка',d,c.near,c.seam,1.57)
 }
 return ilMapLayer(B,p=>ilProj(sol.m[0],ilHome(p[0]*V.dir,p[1])))
}
function tmrPatchPocket(G,V,A){
 const c=TMR_KHAKI
 const extent=V.edge?.99:V.oblique?.83:.44
 const x=V.edge?3:V.oblique?22:34
 const px=d=>ilWarp(d,([u,y])=>[x+u*extent,y+84-u*.087])
 ilP(G,'Боковая складка',px('M 18 -12 L 30 -9 L 31 44 L 23 50 L 15 44 Z'),c.dark,c.ink,1.62)
 ilP(G,'Накладной карман',px('M -26 -10 L 23 -10 L 23 48 C 17 51 -18 51 -24 47 Z'),A.far?c.far:'#B29E71',c.ink,1.94)
 ilLine(G,'Встречная складка',px('M -4 1 C -7 19 -6 33 -3 47 M -1 11 C -2 29 -2 38 1 46'),1.45,c.seam)
 ilP(G,'Клапан',px('M -29 -16 L 27 -16 L 24 0 L 0 5 L -28 1 Z'),A.far?c.far:'#B9A578',c.ink,1.9)
 ilLine(G,'Край клапана',px('M -23 -12 L 22 -12'),1.45,c.rim)
 ilSolid(G,'Кнопка',px(ilOval(0,-3,2.1,2.04)),c.seam)
}
function tmrShorts(V,A,k,b,nearThigh){
 const c=TMR_KHAKI,title=A.left?'Левая':'Правая'
 const G=ilLayer(k+'Shorts',title+' штанина · шорты'),bag=ilLayer(k+'Pocket',title+' штанина · карман')
 const mid=V.edge,far=A.far,cloth=far?c.far:c.near

 const cap='M -42 1 C -42 -40 -18 -46 1 -46 C 27 -46 42 -35 42 -2'
 const side='M 42 -2 C 42 21 45 42 45 62 C 45 87 41 118 42 141 C 43 149 45 156 39 159 C 19 165 -23 165 -38 159 C -44 157 -44 152 -43 144 C -41 99 -42 43 -42 1'
 const ink=TMR_KHAKI.ink
 tmFill(G,'Саржа',cap+' '+side.slice(side.indexOf('C'))+' Z',cloth,
   far?{colors:[c.near,c.near,c.far],stops:[0,.31,.78]}:null)
 ilLine(G,'Низ и боковые швы',side,2.06,ink)
 if(nearThigh){
   const pose=ilDelta(ilAngle(b.s,b.e)-90)
   if(Math.abs(pose)>28)ilLine(G,'Задний шов',cap,2.01,ink)
   else if(!mid)ilLine(G,'Боковой шов','M 42 -2 C 42 -12 40 -17 38 -23',2.01,ink)
 }
 const hem='M -42 148 C -16 155 23 154 42 147 C 43 154 43 157 39 159 C 17 165 -20 165 -38 159 C -43 157 -43 153 -42 148 Z'
 ilSolid(G,'Подгиб',hem,far?'#897753':'#9D895C')
 ilLine(G,'Подгиб · шов','M -42 147 C -19 154 18 153 42 146',1.44,c.seam)
 ilLine(G,'Низ · свет','M -40 153 C -21 159 16 161 39 153',1.43,far?c.near:c.rim)
 ilLine(G,'Сгиб ткани','M -34 43 C -30 51 -29 62 -29 66 M -31 139 C -27 142 -13 145 -8 144',1.39,far?c.seam:c.dark)
 if(!far){
   ilLine(G,'Боковой шов',mid?'M 11 17 L 11 68 M 11 134 L 11 150':V.oblique?'M 28 15 L 28 68 M 28 134 L 28 149':
     'M 38 24 L 38 69 M 38 132 L 38 148',1.44,c.seam)
   tmrPatchPocket(bag,V,A)
 }
 return ilOn([G,bag],tmrLegFrame(V,A,b))
}
function tmrLeg(V,sol,k,s,nearThigh){
 const A=ilSide(V,k),q=sol.limbs[k],far=A.far
 const skin=far?tmC.skinFar:tmC.skin,crease=far?'#B66B59':'#D68571'
 const b=ilBand(q,{r:[28.5,29.3,18.3],bulge:[2,-2.3,12,-2.2],start:42})
 const [a,z,j]=ilSegments(b,k,A.left?'Левая нога':'Правая нога',['Бедро','Колено','Голень'],skin,tmC.stroke,2.04)
 const axis=ilUnit([0,0],ilPoint(b.a,b.b,.5)),d=A.screen,at=(x,y)=>ilNode(b.e,axis,d*x,y)
 if(V.back){
  ilLine(j,'Под коленом',ilD('M',at(-14,4),'C',at(-6,0),at(7,0),at(15,4)),1.54,crease)
 }else{
  const arch=V.edge?-V.dir*d:V.oblique?-V.dir*d*.62:0,w=arch*6
  ilLine(j,'Коленная чашечка',ilD('M',at(w-12,-6),'C',at(w-11,4),at(w-7,9),at(w-1,10),'M',at(w+11,-4),'C',at(w+12,1),at(w+10,5),at(w+7,7)),1.56,crease)
 }
 if(b.j>.35){
  const h=b.insidePart.x
  const p=ilPoint(h,b.e,.52)
  ilLine(j,'Внутренний сгиб',ilD('M',h,'C',ilStep(h,b.a,3.8),ilStep(p,b.a,2),p),1.37,crease)
 }
 const heel=ilLayer(k+'Ankle','Голеностоп')
 const n=ilNode(b.w,b.b,-18.3,0),f=ilNode(b.w,b.b,18.3,0)
 const apex=ilD('M',n,'C',ilStep(n,b.b,24),ilStep(f,b.b,24),f)
 ilSolid(heel,'Пятка',apex+' Z',skin);ilLine(heel,'Край пятки',apex,2.07,tmC.stroke)
 return [a,z,j,heel,{...s,shoePart:k},...tmrShorts(V,A,k,b,nearThigh)]
}
