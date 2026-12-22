// Белые кеды Кореша. Отдельные рант, верх, носок и накладка на подъёме.
function tmShoe(V,A,k,opt){
 const c=tmC,S=ilLayer(k+'Shoe',A.left?'Левый кед':'Правый кед')
 const sign=V.edge||V.oblique?V.dir:A.screen
 const fill=A.far?c.shoeFar:c.shoe
 let shape,sole,seam,tongue
 if(V.edge){
   shape='M -114 36 C -111 12 -94 13 -81 11 C -60 7 -43 -21 -24 -22 C -4 -21 24 -19 40 -9 C 45 4 48 18 47 35 C 6 44 -64 50 -114 36 Z'
   sole='M -114 35 C -91 43 23 38 47 32 C 49 43 48 51 44 53 C 20 57 -87 60 -109 53 C -116 51 -116 44 -114 35 Z'
   seam='M -74 12 C -63 19 -58 17 -54 26 M -47 14 L -29 38 M -22 -4 C -17 13 4 14 7 37'
   tongue='M -79 10 C -66 5 -34 -19 -22 -19 L -12 -9 C -30 -1 -48 14 -62 20 C -75 22 -83 16 -79 10 Z M -72 8 C -71 15 -66 15 -58 11 L -19 -11'
 }else if(V.slot===1){
   shape='M -78 38 C -72 13 -59 17 -49 9 C -32 -8 -33 -28 -15 -25 C 3 -23 20 -17 31 -10 C 40 -5 43 19 43 32 C 28 45 -47 56 -78 38 Z'
   sole='M -78 35 C -45 43 -2 39 42 25 C 43 36 44 42 41 45 C 8 55 -55 62 -76 50 C -80 48 -80 42 -78 35 Z'
   seam='M -60 16 C -54 22 -35 24 -20 20 C -10 18 -9 29 -6 37 M -7 4 C -4 12 13 16 16 31 M 24 -4 C 28 6 32 14 32 28'
   tongue='M -51 11 C -40 6 -30 -17 -22 -18 L 5 -11 C -7 3 -17 13 -30 20 C -44 21 -54 17 -51 11 Z M -46 10 C -44 15 -40 15 -31 14 L -4 -10'
 }else if(V.slot===3){
   shape='M -82 25 C -80 7 -72 9 -58 4 C -39 -1 -29 -16 -19 -22 C -1 -28 30 -15 39 4 C 42 14 44 29 44 38 C 25 52 -48 47 -82 25 Z'
   sole='M -82 23 C -69 27 18 47 44 35 C 47 45 45 52 42 54 C 16 62 -63 46 -81 36 C -83 34 -84 30 -82 23 Z'
   seam='M -21 -10 C -29 6 -41 17 -43 34 M -12 7 C -17 14 -18 25 -17 38 M 26 -6 C 33 4 34 25 32 38'
   tongue='M -66 7 C -58 15 -48 12 -33 -4 M -51 17 L -29 -1'
 }else{
   shape='M -35 39 C -36 14 -30 -13 -14 -18 C 9 -26 22 -20 35 1 C 43 15 56 13 56 37 C 39 51 -24 51 -35 39 Z'
   sole='M -35 36 C -22 44 46 41 56 35 C 59 42 58 51 53 53 C 38 59 -11 59 -33 49 C -36 47 -36 41 -35 36 Z'
   seam=V.back?'M -21 7 L -19 39 M 29 2 L 31 39 M 40 14 L 49 36':'M 40 16 C 30 28 10 16 0 25 C -5 29 -6 37 -6 41 L -6 53 M -22 40 L -20 29 C -15 23 -10 18 -8 12'
   if(!V.back)tongue='M -18 -6 L 18 -10 C 20 -1 26 6 34 14 C 29 24 11 24 2 22 C -4 18 -13 3 -18 -6 Z M -10 -3 C -2 10 0 16 6 18 M 13 -3 L 22 15'
 }
 ilP(S,'Верх',shape,fill,c.stroke,2.1)
 ilP(S,'Рант',sole,A.far?'#E9E4E1':c.sole,c.stroke,2.13)
 ilLine(S,'Сшивка верха',seam,1.42,c.shoeSeam)
 if(tongue)ilP(S,'Язычок',tongue,fill,c.shoeSeam,1.52)
 const lift=ilPerc(opt.soles&&opt.soles[k],0)
 if(lift>.06&&!V.edge){
  const y=43-lift*42,w=V.oblique?39:41,x=V.oblique?-6:11
  const p=ilD('M',x-w,y+3,'C',x-w+2,y-2,x+w-3,y-2,x+w,y+2,
   'C',x+w,53,x+w-4,56,x+1,56,'C',x-w,56,x-w+1,49,x-w,y+3,'Z')
  ilP(S,'Низ подошвы',p,'#E5E1DE',c.stroke,1.71)
  const Y=y+(56-y)*.34
  ilLine(S,'Протектор',ilD('M',x-24,Y,'C',x-8,Y+3,x+8,Y+3,x+24,Y,'M',x-18,Y+7,'C',x-8,Y+10,x+7,Y+10,x+18,Y+7),1.25,'#B3A9A3')
 }
 return ilMapLayer(S,p=>[120+sign*p[0],120+p[1]])
}
function tmPantsHem(V,A,k,b,fill){
 const c=tmC,L=ilLayer(k+'Hem',(A.left?'Левая':'Правая')+' штанина · край')
 const dy=-72
 const low=V.back?
  'C -24 13 12 15 27 7 C 30 5 31 4 33 0':
  V.edge?'C -25 -19 14 6 38 7 C 43 7 46 6 46 3':
  'C -16 -9 5 -18 22 -11 C 27 -9 30 -6 32 -4'
 const path=ilD('M',-37.6,dy,'C',-37,-59,-44,-55,-38,-41,
  'C',-34,-31,-29,-29,-34,-23,'C',-38,-21,-33,1,-29,V.back?5:V.edge?-12:-1)
  +' '+low+ilD(' C',45,-23,34,-23,36,-31,'C',47,-48,42,-53,39,-60,'C',37,-64,37,-67,37.6,dy)
 ilSolid(L,'Край',path+' Z',fill);ilLine(L,'Швы',path,2)
 const seam=V.back?'M -33 -2 C -10 4 15 5 33 -3':V.edge?'M -29 -17 C -3 -20 7 1 43 -3':
  'M -31 -7 C -18 -16 7 -24 35 -12'
 ilLine(L,'Подгиб',seam,1.36,c.denimInk)
 const fold=V.back?'M -19 -40 C 0 -35 12 -30 27 -30 M -12 -23 C 0 -20 10 -21 16 -23':
  'M -25 -45 C -8 -50 12 -55 23 -62 M -15 -31 C 3 -40 22 -43 25 -36 M -17 -20 C -5 -25 12 -27 17 -22'
 ilLine(L,'Складки',fold,1.52,c.denimInk)
 return ilMapLayer(L,p=>ilNode(b.w,b.b,p[0]*(V.edge||V.oblique?V.dir:A.screen),p[1]<0?p[1]*b.endY/72:p[1]))
}
function tmWeave(layer,s,e,w,side,shade){
 const c=tmC,l=ilNorm(ilSub(e,s)),u=ilUnit(s,e)
 if(l<70)return
 const path=[]
 for(let i=0;i<17;i++){
   const x=((19*i)%37-18)*w*.043
   const y=((11*i+5)%19)*l/27+.05*l
   const point=(dx,t)=>ilNode(s,u,side*(x+dx),y+t)
   path.push(ilD('M',point(0,0),'L',point(-.48,(i%3+1)*4.5),'M',point(1.7,-1),'L',point(1.5,2.3)))
 }
 ilLine(layer,'Фактура денима',path.join(' '),.64,shade?'#2F415E':'#3B4D6B')
}
function tmLeg(V,sol,k,m,opt){
 const c=tmC,A=ilSide(V,k),q=sol.limbs[k]
 const shade=A.far&&Math.abs(q.swing)+Math.abs(q.fold)>4
 const fill=shade?c.denimFar:c.denimNear
 const b=ilBand(q,{r:[V.edge?62:42,V.edge?50:38,37.6],bulge:[2,-1.7,4.6,-.87],end:72})
 const [a,z,j]=ilSegments(b,k,A.left?'Левая нога':'Правая нога',['Бедро','Колено','Голень'],fill,c.stroke,2.1)
 const d=V.edge||V.oblique?V.dir:A.screen
 const edge=d>0?b.y:b.x
 const y=ilPoint(b.y.v,b.x.v,.5)
 tmWeave(a,b.s,b.e,34,d,shade);tmWeave(z,b.e,y,31,d,shade)
 const seam=ilD('M',ilPoint(edge.u,b.s,.16),'C',ilPoint(edge.ca,b.s,.12),ilPoint(edge.cb,b.e,.16),ilPoint(edge.x,b.e,.14),
  'M',ilPoint(edge.y,b.e,.14),'C',ilPoint(edge.cc,b.e,.12),ilPoint(edge.cd,y,.16),ilPoint(edge.v,y,.15))
 ilLine(j,'Боковая строчка',seam,1.15,shade?'#344761':'#435577')
 const aK=(x,y)=>ilNode(b.e,b.a,x*d,y)
 const h=12+ilClip((160-b.lengthB)/86)*15
 const fold=ilD('M',aK(-24,-3),'C',aK(-16,h),aK(9,h-2),aK(21,3))
 ilLine(j,'Сгиб колена',fold,1.52,c.denimInk)
 const shoe=ilMapLayer(tmShoe(V,A,k,opt),p=>ilProj(m,p))
 return [shoe,a,z,j,tmPantsHem(V,A,k,b,fill)]
}
function tmHips(V,sol){
 const c=tmC,P=ilLayer('hip','Джинсы · таз')
 const lower=V.edge?'M -62 561 C -62 603 -31 628 -3 632 C 42 633 51 611 52 562 Z':'M -78 550 C -81 611 -38 625 -2 632 C 39 623 83 610 78 554 Z'
 ilSolid(P,'Таз',lower,c.denimNear)
 const seam=V.back?'M -42 626 C -16 632 15 633 43 627':V.edge?'':V.oblique?'M -26 575 C -27 604 -22 623 -12 629 M -30 625 L -12 631 M -10 575 L -10 601 M 53 584 C 60 596 67 599 76 602':
  'M -1 576 L -1 632 M 15 578 C 17 608 12 618 0 616 M -21 633 C -8 630 8 630 20 633 M -67 579 C -68 593 -78 599 -83 601 M 67 579 C 68 593 78 599 83 601'
 if(seam)ilLine(P,'Швы',seam,1.65,c.denimInk)
 return ilMapLayer(P,p=>ilProj(sol.m[0],ilHome(p[0]*V.dir,p[1])))
}
