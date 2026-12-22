// Обувь и манжеты в двух независимых системах. Точка вращения — щиколотка.
function ilShoe(V,A,k,opt){
 const c=ilColor,B=ilLayer(k+'Shoe',A.left?'Левый кед':'Правый кед')
 const far=A.far,heel=V.back,sgn=V.edge||V.oblique?V.dir:A.screen
 const fill=far?'#403B38':c.shoe,sole=far?'#B7AAA0':c.sole
 let upper='',bottom='',laces=[],highlight=''
 if(V.edge){
   upper='M -103 30 C -100 5 -72 10 -58 5 C -42 -2 -32 -23 -18 -25 C 3 -27 13 -17 30 -13 C 43 -9 48 7 48 28 C 29 40 -90 39 -103 30 Z'
   bottom='M -103 26 C -78 38 25 31 48 27 C 49 32 49 40 47 42 C 44 49 -89 52 -101 42 C -104 40 -104 33 -103 26 Z'
   laces=['M -65 5 L -59 3 L -52 10 L -57 11 Z','M -52 -1 L -47 -3 L -39 3 L -44 5 Z']
   highlight='M -101 23 C -94 12 -84 11 -67 10 C -82 14 -91 16 -101 23 Z'
 }else if(V.slot===1){
   upper='M -65 31 C -59 12 -52 11 -42 8 C -27 3 -26 -20 -10 -23 C 7 -26 39 -12 40 8 L 41 25 C 25 39 -41 43 -65 31 Z'
   bottom='M -65 28 C -28 40 9 31 41 21 C 42 27 43 34 41 37 C 14 48 -43 53 -64 43 C -66 41 -66 32 -65 28 Z'
   laces=['M -45 8 L -40 3 C -31 2 -23 3 -16 7 L -20 12 C -26 9 -34 7 -45 8 Z','M -38 1 L -34 -4 C -24 -6 -16 -4 -9 0 L -13 5 C -20 1 -28 0 -38 1 Z']
   highlight='M -60 24 C -58 18 -53 13 -40 11 C -48 14 -54 19 -60 24 Z'
 }else if(V.slot===3){
   upper='M -80 18 C -77 3 -63 6 -50 -3 C -32 -16 -2 -32 22 -14 C 37 -7 39 15 39 32 C 25 43 -55 38 -80 18 Z'
   bottom='M -80 15 C -62 24 11 42 39 28 C 41 33 41 42 37 44 C 14 56 -58 36 -77 29 C -81 27 -82 20 -80 15 Z'
   highlight='M -75 13 C -71 11 -60 9 -54 9 C -58 11 -69 15 -75 13 Z M 34 19 C 27 24 6 25 -4 23 C 7 28 25 27 34 19 Z'
   laces=['M -62 4 L -55 1 L -47 5 L -54 7 Z']
 }else{
   upper='M -39 28 C -39 6 -29 -13 -10 -18 C 9 -21 20 -15 30 -4 C 40 5 46 15 46 31 C 35 40 -18 44 -39 28 Z'
   bottom='M -39 26 C -24 36 29 36 46 27 C 47 33 47 42 44 44 C 32 51 -24 50 -38 40 C -40 38 -40 31 -39 26 Z'
   if(!heel)laces=['M -14 5 C -8 3 6 2 17 4 L 20 10 C 12 8 -4 8 -11 10 Z','M -17 -2 C -10 -5 5 -5 13 -3 L 16 2 C 8 1 -7 0 -15 4 Z']
   highlight=heel?'M -32 13 C -18 21 18 21 32 16 C 17 24 -21 24 -32 13 Z':'M 25 12 L 30 12 C 36 14 39 21 40 24 C 34 19 29 17 25 12 Z'
 }
 ilP(B,'Верх',upper,fill,c.ink,2.1)
 ilSolid(B,'Свет',highlight,c.shoeHi)
 if(laces.length)ilP(B,'Шнурки',laces.join(' '),c.laces,c.ink,1.44)
 ilP(B,'Подошва',bottom,sole,c.ink,2.1)
 const lift=ilPerc(opt.soles&&opt.soles[k],0,1)
 if(lift>.06&&!V.edge){
  const y=40-lift*42,h=46-y,rx=V.oblique?39:37,x=V.oblique?-4:3
  const p=ilD('M',x-rx,y+3,'C',x-rx+2,y-2,x+rx-3,y-2,x+rx,y+2,
   'C',x+rx+1,y+h*.59,x+rx-5,45,x+rx-10,46,
   'C',x+15,49,x-19,49,x-rx+9,45,'C',x-rx+1,43,x-rx-1,y+h*.61,x-rx,y+3,'Z')
  ilP(B,'Перекат · низ подошвы',p,'#AC9E94',c.ink,1.72)
  const Y=y+h*.34
  ilLine(B,'Насечки',ilD('M',x-24,Y,'C',x-8,Y+3,x+8,Y+3,x+24,Y,'M',x-18,Y+h*.34,'C',x-8,Y+h*.4,x+7,Y+h*.4,x+18,Y+h*.34),1.27,'#796960')
 }
 return ilMapLayer(B,([x,y])=>[120+x*sgn,120+y])
}
function ilHem(V,A,k,b,fill){
 const c=ilColor,L=ilLayer(k+'Hem',A.left?'Левая штанина · складки':'Правая штанина · складки')
 const near=V.edge||V.oblique,d=near?V.dir:A.screen
 const dy=-b.endY
 const path=ilD('M',-40,dy,'C',-40,dy+16,-36,-41,-40,-34,
  'C',-47,-21,-37,-20,-42,-10,'C',-47,-1,-41,5,-39,8)
 const front=V.back?
  'C -23 15 16 17 30 9 C 33 7 37 6 38 2':
  V.edge?'C -38 -3 -37 -5 -32 -6 C -12 -3 27 20 46 13':
  'C -17 1 11 -14 26 -6 C 32 -5 34 2 36 4'
 const right=ilD('C',V.edge?51:45,-9,36,-21,34,-27,'C',46,-46,40,dy+10,40,dy)
 const D=path+' '+front+' '+right
 ilSolid(L,'Край штанины',D+' Z',fill)
 ilLine(L,'Швы и край',D,2.15)
 const folds=V.back?'M -26 -19 C -14 -20 -3 -26 11 -36 M -5 -6 C 4 -8 19 -12 26 -18':V.edge?
  'M -38 -40 C -34 -45 -33 -49 -30 -54 M 4 -42 C 13 -35 24 -27 34 -23 M -27 -20 C -18 -21 0 -15 14 -9':
  'M -21 -28 C -7 -35 3 -42 16 -47 M -21 -12 C -11 -17 5 -21 20 -15'
 ilLine(L,'Складки',folds,1.73)
 return ilMapLayer(L,p=>ilNode(b.w,b.b,p[0]*d,p[1]<dy-.2?Math.max(p[1],dy):p[1]))
}
function ilLeg(V,sol,k,m,opt){
 const A=ilSide(V,k),q=sol.limbs[k],c=ilColor
 const shade=V.edge&&A.far||V.oblique&&A.far&&Math.abs(q.swing)+Math.abs(q.fold)>6
 const fill=shade?V.edge?c.denimFar:'#A67449':c.denim
 const b=ilBand(q,{r:[V.edge?64:37.5,V.edge?49:39.6,40],bulge:[2.3,.5,-.4,.4],end:68})
 const leg=ilSegments(b,k,A.left?'Левая нога':'Правая нога',['Бедро','Колено','Голень'],fill,c.ink,2.1)
 if(b.j>.11){
  const crease=b.insidePart.x,v=ilUnit(crease,b.e)
  const turn=ilMix(6,23,b.j)*b.turn
  const tip=ilStep(crease,ilRot(v,turn),ilMix(8,37,b.j))
  const flex=ilStep(crease,ilRot(v,turn*.6),ilMix(5,23,b.j))
  const f=ilD('M',crease,'C',ilStep(crease,v,6),flex,tip,
    'C',ilStep(flex,b.a,-2.5),ilStep(crease,v,3),crease,'Z')
  ilSolid(leg[2],'Складка колена',f,c.trouserLine)
 }
 if(!V.oblique&&!V.edge&&b.lengthB<170){
  const z=ilClip((180-b.lengthB)/86)
  const part=leg[2]
  const knee=(x,y)=>ilNode(b.e,b.a,x,y)
  const crease=V.back?ilD('M',knee(-26,-6),'C',knee(-12,-16*z),knee(8,-16*z),knee(25,2),'M',knee(-11,5),'C',knee(-7,1),knee(-2,1),knee(5,2)):
   ilD('M',knee(-34,-4),'C',knee(-30,32*z),knee(23,35*z),knee(34,-4),
    'C',knee(8,21*z),knee(-6,18*z),knee(-34,-4),'Z')
  if(V.back)ilLine(part,'Подколенная складка',crease,1.52,c.trouserLine)
  else{
   ilSolid(part,'Объём согнутого колена',crease,c.denimDim)
   ilLine(part,'Складка под коленом',ilD('M',knee(-31,5*z),'C',knee(-17,28*z),knee(8,23*z),knee(13,21*z)),1.44,c.trouserLine)
  }
 }
 const shoe=ilMapLayer(ilShoe(V,A,k,opt),p=>ilProj(m,p))
 return [shoe,...leg,ilHem(V,A,k,b,fill)]
}
function ilPelvis(V,sol){
 const c=ilColor,P=ilLayer('hip','Брюки · таз')
 const lower=V.edge?'M -68 548 C -68 600 -52 621 -12 627 C 42 636 62 616 62 555 Z':
   'M -68 548 C -65 599 -37 607 0 625 C 42 606 63 593 68 548 Z'
 ilSolid(P,'Таз',lower,c.denim)
 const seam=V.back?'M -4 624 C 0 622 3 622 5 625':V.edge?'':V.oblique?'M -20 570 C -19 582 -18 595 -17 605 M -7 617 C -3 619 -3 623 -1 625':'M 0 573 C 0 584 1 596 0 607'
 if(seam)ilLine(P,'Средний шов',seam,1.58)
 ilSolid(P,'Тень от футболки',V.edge?'M -67 564 C -41 570 30 571 58 565 L 58 581 C 27 586 -34 585 -66 580 Z':'M -68 564 C -37 570 39 570 66 565 L 62 578 C 39 586 -41 586 -63 578 Z',c.denimDim)
 return ilMapLayer(P,([x,y])=>ilProj(sol.m[0],ilHome(x*V.dir,y)))
}
