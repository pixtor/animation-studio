// Худи. Капюшон, горловина и спинка двигаются с грудным отделом.
function tmNeck(V,sol){
 const c=tmC,N=ilLayer('neck','Шея'),d=V.dir
 const path=V.back?'M -40 204 C -38 235 -38 261 -41 285 L 41 285 C 39 252 41 229 40 204 Z':
  'M -38 204 C -36 238 -36 276 -37 328 L 38 329 C 36 284 38 231 36 204 Z'
 ilP(N,'Шея',path,c.skin,c.stroke,2)
 if(!V.back)ilSolid(N,'Тень от подбородка',V.edge?'M -35 216 L 5 205 C 1 257 -17 271 -35 278 Z':V.oblique?'M -35 214 L 36 214 L 36 237 C 16 269 -10 284 -35 290 Z':'M -35 207 L 35 207 L 35 268 C 17 298 -15 295 -35 272 Z',c.skinDim)
 const fn=p=>ilPoint(ilProj(sol.m[3],ilHome(p[0]*d,p[1])),ilGarmentPoint(sol,p,d),ilSmooth(p[1],230,284))
 return ilMapLayer(N,fn)
}
function tmHood(V,sol){
 const c=tmC,h=ilLayer('hood','Капюшон'),a=ilLayer('lining','Подкладка капюшона')
 if(V.edge){
   ilP(h,'Капюшон','M -58 332 C -68 316 -53 304 -30 289 C -3 274 42 259 63 259 C 78 258 85 270 82 291 C 108 311 101 358 78 357 C 72 357 67 347 58 336 C 42 316 19 307 2 308 C -17 308 -44 320 -58 332 Z',c.hood,c.stroke,2.1)
 }else if(V.back){
   ilP(h,'Капюшон со спины','M -83 303 C -85 295 -81 287 -74 281 C -75 262 -66 257 -48 259 C -12 264 13 266 46 260 C 70 256 73 264 74 280 C 83 287 86 295 82 305 C 73 330 38 361 3 363 C -25 365 -67 331 -83 303 Z',c.hood,c.stroke,2.14)
   ilSolid(h,'Складка капюшона','M -51 289 C -16 303 14 304 49 289 C 21 306 -19 307 -51 289 Z',c.hoodSeam)
 }else{
   const rear='M -86 308 C -91 299 -82 285 -74 282 C -77 259 -64 255 -38 254 C -12 253 20 251 47 255 C 68 257 75 264 75 282 C 84 288 89 302 86 312 L 83 343 L -82 345 Z'
   const inner='M -54 266 C -45 256 43 257 55 266 C 69 277 22 292 0 317 C -18 302 -65 281 -54 266 Z'
   ilP(a,'Подкладка',rear,c.hood,c.stroke,2.05)
   ilP(a,'Изнанка',inner,c.hoodInner,c.stroke,1.8)
   const left=V.oblique?'M -53 265 C -61 274 -43 287 -17 313':'M -54 266 C -63 275 -26 293 0 317'
   const right=V.oblique?'C 4 293 70 278 57 264':'C 26 295 66 275 55 266'
   const open=left+' '+right
   ilSolid(h,'Край выреза',open+' L 71 303 L 77 351 L -72 351 L -72 307 Z',c.hood)
   ilLine(h,'Вырез',open,2.06)
   const seams=V.oblique?'M -69 303 C -63 311 -45 321 -31 325 M 72 303 C 47 302 9 321 0 325':'M -79 303 C -59 313 -35 324 -15 328 M 79 303 C 60 313 38 322 17 328'
   ilLine(h,'Сгибы',seams,1.92)
 }
 const project=p=>ilGarmentPoint(sol,p,V.dir)
 return [ilMapLayer(a,project),ilMapLayer(h,project)]
}
function tmTorso(V,sol){
 const c=tmC,T=ilLayer('hoodie','Худи · корпус'),B=ilLayer('waist','Пояс худи')
 const top=V.edge?'M -63 336 C -4 287 54 290 68 340':V.back?'M -76 304 C -39 282 44 283 76 304':'M -76 304 C -44 316 -28 333 -2 324 C 27 319 51 310 76 304'
 const sides=V.edge?' C 75 407 64 481 72 522 C 77 547 71 566 56 569 L -72 568 C -99 563 -97 547 -93 517 C -90 455 -89 379 -63 336 Z':
  ' C 90 322 95 350 91 379 C 90 415 89 477 95 514 C 100 543 97 551 86 560 C 88 574 86 575 83 580 L -82 580 C -86 576 -88 570 -85 559 C -102 546 -95 531 -93 510 C -89 472 -89 419 -88 382 C -91 340 -89 319 -76 304 Z'
 ilSolid(T,'Ткань',top+sides,c.hood)
 const edge=V.edge?'M 68 340 C 75 407 64 481 72 522 C 77 547 71 566 56 569 M -72 568 C -99 563 -97 547 -93 517 C -90 455 -89 379 -63 336 L -58 326':
  'M 91 379 C 90 415 89 477 95 514 C 100 543 97 551 86 560 M -85 559 C -102 546 -95 531 -93 510 C -89 472 -89 419 -88 382'
 ilLine(T,'Бока',edge,2.12)
 if(V.edge)ilLine(T,'Внутри капюшона','M -46 322 C -24 311 44 277 68 340',1.84)
 else if(!V.oblique)ilLine(T,'Проймы','M -88 396 C -92 388 -93 378 -93 373 M 90 396 C 93 389 94 376 94 372',1.46,c.hoodLine)
 const belt=V.edge?'M -85 563 C -69 567 39 566 61 562 C 65 579 61 584 58 585 C 26 589 -73 589 -81 585 C -85 583 -85 577 -85 563 Z':
  'M -86 559 C -68 567 67 566 86 560 C 90 579 87 582 81 583 C 55 588 -55 589 -81 582 C -89 580 -89 575 -86 559 Z'
 ilP(B,'Резинка по низу',belt,c.hood,c.stroke,2.04)
 const seam=V.edge?'M -84 563 C -66 566 42 565 60 562':'M -83 559 C -67 567 66 566 84 560'
 ilLine(B,'Сгиб',seam,2.8,c.hood)
 ilLine(B,'Внутренний шов',seam,1.32,c.hoodSeam)
 const b=sol.m[2],turn=Math.atan2(b[1][0],b[0][0])/ilRad
 if(Math.abs(turn)>4.8){
  const fold='M 77 486 C 56 503 33 514 -5 518 C 30 518 61 504 77 486 Z'
  ilSolid(T,'Складка на талии',ilWarp(fold,p=>[p[0]*Math.sign(turn)*V.dir,p[1]]),c.hoodLine)
 }
 return ilOn([T,B],p=>ilGarmentPoint(sol,p,V.dir))
}
function tmSleeve(V,A,sol,k,b,fill){
 const c=tmC,L=ilLayer(k+'Shoulder',(A.left?'Левое':'Правое')+' плечо')
 const s=A.screen,a=b.a
 const facing=V.edge&&A.near
 const n=ilGarmentPoint(sol,V.edge?[V.dir*63,339]:[s*(V.oblique?70:78),303])
 const o=s>0?b.y.u:b.x.u,i=s>0?b.x.u:b.y.u
 const at=(x,y)=>ilNode(b.s,a,x*s,y)
 if(V.edge){
  const path=ilD('M',i,'C',at(-34,-35),at(31,-31),o)
  ilSolid(L,'Покат плеча',path+' Z',fill)
  ilLine(L,'Шов',path,1.67,c.hoodLine)
  if(facing)ilLine(L,'Задний край',ilD('M',at(31,2),'C',at(32,9),at(32,17),o),1.98)
 }else{
  const path=ilD('M',n,'C',ilPoint(n,at(23,-36),.72),at(31,-18),o)
  ilSolid(L,'Окат',path+ilD(' L',i,'L',ilGarmentPoint(sol,[s*54,362]),'Z'),fill)
  ilLine(L,'Силуэт',path,2.12)
  const seamt=ilD('M',i,'C',at(-35,14),at(-39,2),at(-39,-5))
  ilLine(L,'Складка рукава',seamt,1.48,c.hoodLine)
 }
 ilSolid(L,'Стык с рукавом',ilD('M',ilStep(ilPoint(i,o,.045),a,-.9),'L',ilStep(ilPoint(o,i,.045),a,-.9),'L',ilStep(ilPoint(o,i,.045),a,1.4),'L',ilStep(ilPoint(i,o,.045),a,1.4),'Z'),fill)
 return L
}
function tmCuff(V,A,k,b,fill){
 const c=tmC,L=ilLayer(k+'Cuff',(A.left?'Левая':'Правая')+' манжета')
 const y=-48
 const path=ilD('M',-32,y,'C',-32,y+8,-27,-30,-24,-27,
   'C',-19,-20,-26,-9,-18,-3,'C',-11,-1,12,-2,18,-3,
   'C',25,-9,20,-21,23,-25,'C',31,-29,32,-35,32,y,'Z')
 ilSolid(L,'Низ рукава',path,fill)
 ilLine(L,'Край',path.slice(0,-2),2.02)
 ilLine(L,'Резинка','M -21 -24 C -12 -30 9 -30 22 -24',1.72,c.hoodSeam)
 ilSolid(L,'Залом','M -28 -32 C -26 -37 -23 -40 -18 -43 C -22 -39 -23 -35 -24 -30 Z M 21 -34 C 25 -38 26 -41 27 -46 C 27 -39 26 -35 21 -34 Z',c.hoodLine)
 const near=b.endY/48
 return ilMapLayer(L,p=>ilNode(b.w,b.b,p[0],p[1]*near))
}
function tmArm(V,sol,k,m,opt){
 const c=tmC,A=ilSide(V,k),q=sol.limbs[k],g=ilGesture(opt,k)
 const b=ilBand(q,{r:[32,35.8,32],bulge:[2.6,-.9,6.6,8.5],start:42,end:48})
 const fill=A.far&&!(opt.layers&&opt.layers[k]==='front')?c.hoodFar:c.hood
 const [a,z,j]=ilSegments(b,k,A.left?'Левая рука':'Правая рука',['Рукав','Локоть','Предплечье'],fill,c.stroke,2.08,false)
 const fold=b.insidePart.x,d=ilUnit(fold,b.e)
 if(b.j>.11){
  const tip=ilStep(fold,ilRot(d,27*b.turn),ilMix(14,32,b.j))
  ilSolid(j,'Сгиб',ilD('M',fold,'C',ilStep(fold,d,13),ilStep(tip,b.a,2),tip,'C',ilStep(tip,b.a,-2.5),ilStep(fold,d,7),fold,'Z'),c.hoodSeam)
 }else{
  const m=A.screen
  const p=ilD('M',ilNode(b.e,b.a,-34*m,6),'C',ilNode(b.e,b.a,-17*m,-3),ilNode(b.e,b.a,-12*m,-16),ilNode(b.e,b.a,-11*m,-28))
  ilLine(j,'Складка локтя',p,1.52,c.hoodSeam)
 }
 const arm=tmSleeve(V,A,sol,k,b,fill),cuff=tmCuff(V,A,k,b,fill)
 const hand=ilOn(tmHand(V,A,k,g),p=>ilProj(m,p))
 const root=ilLayer(k+'Base','Запястье')
 const axis=ilRot([0,1],q.thetaEnd)
 const skin=A.far&&!['quiet','cup','type','offer'].includes(g)?c.skinFar:c.skin
 ilSolid(root,'Стык запястья',ilD('M',ilNode(b.w,b.b,-17,-14),'L',ilNode(b.w,b.b,17,-14),'L',ilNode(b.w,axis,15.9,-3),'L',ilNode(b.w,axis,15.9,11),'L',ilNode(b.w,axis,-15.9,11),'L',ilNode(b.w,axis,-15.9,-3),'Z'),skin)
 for(const side of [-1,1]){
  const u=ilNode(b.w,b.b,side*16,-11),top=ilNode(b.w,axis,side*16,-3)
  const part=ilD('M',u,'C',ilStep(u,b.b,7),ilStep(top,axis,-3),top)
  ilLine(root,'Край запястья',part,1.9,c.stroke)
 }
 const watch=A.left?[tmDial(V,A,k,b,g)]:[]
 return {upper:[a,arm],lower:[z,j,root,...hand,cuff,...watch],A,g}
}
