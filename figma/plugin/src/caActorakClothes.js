// Капюшон, шнурки и карман следуют трём опорам позвоночника. Форма
// проймы и складки рукавов зависят от фактических осей плеча и локтя.
function akHoodie(V,sol){
  const c=akWear
  const lining=ilLayer('lining','Подкладка капюшона'),neck=ilLayer('neck','Шея')
  const torso=ilLayer('hoodie','Худи'),waist=ilLayer('waist','Пояс худи')
  const hood=ilLayer('hood','Капюшон'),pocket=ilLayer('pocket','Карман худи')
  const cloth=p=>ilGarmentPoint(sol,p,V.dir)
  const map=(layer,fn=cloth)=>ilMapLayer(layer,fn)
  const stitch=(layer,name,path,w=1.8)=>ilLine(layer,name,path,w,c.ink)
  const fabric=(layer,name,path,color=c.jersey)=>ilP(layer,name,path,color,c.ink,2.1)
  const shift=V.oblique?-25:0
  if(!V.back){
    const outside=V.edge?
      'M -63 318 C -52 295 8 250 42 254 C 63 254 70 263 70 279 C 93 284 99 337 84 346 L -65 346 Z':
      'M -94 318 C -98 294 -90 285 -76 279 C -77 257 -60 255 -36 254 C -12 253 22 252 42 254 C 64 255 74 260 75 279 C 89 285 97 296 95 315 L 87 353 L -87 353 Z'
    fabric(lining,'Капюшон',outside)
    const inner=V.edge?'M -44 307 C -24 284 26 261 54 269 C 59 282 9 316 -46 327 Z':
      'M -54 267 C -42 255 29 256 54 267 C 45 280 14 304 0 315 C -26 301 -50 279 -54 267 Z'
    fabric(lining,'Изнанка',inner,c.lining)
  }
  const neckPath='M -29 219 C -27 266 -27 286 -29 314 L 0 326 L 29 314 C 29 281 29 248 28 219 Z'
  fabric(neck,'Шея',neckPath,c.skin)
  ilSolid(neck,'Тень от подбородка',V.edge?
    'M -26 230 L 25 230 C 23 254 6 266 -26 277 Z':
    'M -26 230 L 26 231 L 26 260 C 13 282 -8 285 -26 271 Z',c.shadow)
  const neckPoint=p=>{
    const lead=V.edge?-12:shift*.48
    const base=ilProj(sol.m[3],ilHome(p[0]*V.dir,p[1]))
    return ilPoint(base,cloth([p[0]+lead,p[1]]),ilSmooth(p[1],228,306))
  }

  const top=V.edge?'M -59 313 C -23 294 24 289 66 333':V.back?
    'M -81 302 C -48 272 50 273 81 302':
    ilD('M -81 302 C -59 302 -44 311',shift,313,'C 18 306 58 297 81 302')
  const sides=V.edge?
    'C 73 389 61 448 69 498 C 73 528 67 544 55 551 L -72 552 C -86 543 -89 527 -84 504 C -77 463 -79 378 -59 313':
    'C 88 346 84 420 95 495 C 99 515 96 538 82 549 L -82 549 C -100 534 -98 513 -94 491 C -86 447 -85 360 -81 302'
  fabric(torso,'Силуэт',top+' '+sides+' Z')
  const belt=V.edge?'M -74 548 C -44 551 21 550 56 546 L 55 570 C 36 574 -44 577 -72 573 Z':
    'M -85 548 C -36 551 31 551 85 548 L 84 571 C 48 575 -49 575 -84 571 Z'
  fabric(waist,'Нижняя резинка',belt,c.rib)
  if(V.edge){
    fabric(hood,'Капюшон в профиль','M -59 317 C -33 303 5 285 47 263 C 63 257 68 269 70 279 C 89 286 94 321 85 347 C 74 350 60 333 49 324 C 27 306 -11 318 -59 327 Z')
  }else if(V.back){
    fabric(hood,'Капюшон на спине','M -88 306 C -98 291 -85 279 -75 270 C -68 249 -46 252 -30 255 C -12 258 11 258 32 254 C 53 250 70 253 75 270 C 91 281 96 292 88 306 C 76 331 35 361 0 363 C -37 362 -73 331 -88 306 Z')
    stitch(hood,'Залом','M -68 289 C -37 311 31 313 68 289')
  }else{
    const open=ilD('M -54 268 C -53 281',shift-14,296,shift,315,'C',shift+14,299,'55 276 54 268')
    ilSolid(hood,'Складка',open+' L 72 287 L 87 301 L 70 335 L -79 335 L -87 301 Z',c.jersey)
    stitch(hood,'Вырез',open,2.1)
    stitch(hood,'Складки капюшона',ilD('M -84 301 C -72 301',shift-30,319,shift-9,325,'M 86 301 C 68 301',shift+39,318,shift+9,325),2)
  }
  if(!V.back){
    const cords=V.edge?[-64]:[shift-(V.oblique?14:22),shift+(V.oblique?18:22)]
    for(const x of cords){
      const offset=V.edge?-9:V.oblique?-4:0
      const path=ilD('M',x-3,318,'C',x-3,312,x+3,312,x+3,318,
        'L',x+offset+3,402,'C',x+offset+3,408,x+offset-3,408,x+offset-3,402,'Z')
      ilP(hood,'Шнурок',path,c.cord,c.ink,1.9)
      stitch(hood,'Наконечник',ilD('M',x+offset-3,395,'L',x+offset+3,395),1.5)
    }
    const front='M -50 451 L 50 451 C 57 468 69 494 80 512 C 79 525 77 537 72 548 C 33 550 -33 550 -72 548 C -77 537 -79 525 -80 512 C -69 494 -57 468 -50 451 Z'
    const side='M -79 451 L -55 451 C -50 467 -25 492 -20 512 C -22 530 -25 542 -27 549 L -76 549 C -88 536 -86 509 -82 491 Z'
    const quarter='M -79 451 L 21 451 C 28 468 40 494 52 512 C 51 525 49 537 44 548 C 12 550 -54 550 -80 548 C -85 537 -87 525 -88 512 C -85 494 -81 468 -79 451 Z'
    fabric(pocket,'Карман-кенгуру',V.edge?side:V.oblique?quarter:front)
  }
  return {lining:map(lining),neck:map(neck,neckPoint),torso:[map(torso),map(waist)],hood:map(hood),pocket:map(pocket)}
}

function akShoulder(V,A,sol,k,b,fill){
  const L=ilLayer(k+'Shoulder',(A.left?'Левое':'Правое')+' плечо')
  const s=A.screen,o=s>0?b.y.u:b.x.u,i=s>0?b.x.u:b.y.u
  const at=(x,y)=>ilNode(b.s,b.a,x*s,y)
  const side=ilGarmentPoint(sol,[s*(V.oblique?70:78),302])
  const raised=ilClip((.72-b.a[1])/.84)
  const top=V.edge?ilD('M',i,'C',at(-33,-39),at(35,-39),o):
    ilD('M',side,'C',ilStep(side,[s,0],19+raised*11),ilStep(o,b.a,-41),o)
  const root=ilPoint(at(-31,11),ilGarmentPoint(sol,[s*(V.oblique?69:80),386]),ilClip(raised*2.7))
  const seam=ilD('C',ilStep(i,b.a,-13),ilPoint(i,root,.77),root)
  const closing=V.edge?' Z':ilD('L',i,seam,'L',side,'Z')
  ilSolid(L,'Покат плеча',top+' '+closing,fill)
  ilLine(L,'Внешний контур',top,2.1,akWear.ink)
  if(!V.edge)ilLine(L,'Пройма',ilD('M',i,seam),1.8,akWear.ink)
  const lo=ilPoint(i,o,.03),hi=ilPoint(o,i,.03)
  ilSolid(L,'Стык с рукавом',ilD('M',ilStep(lo,b.a,-2),'L',ilStep(hi,b.a,-2),
    'L',ilStep(hi,b.a,2),'L',ilStep(lo,b.a,2),'Z'),fill)
  return L
}

function akCuff(A,k,b,fill){
  const c=akWear,L=ilLayer(k+'Cuff',(A.left?'Левая':'Правая')+' манжета')
  const bottom='M -33 -45 C -35 -36 -34 -27 -24 -22 C -13 -18 13 -18 24 -22 C 32 -26 35 -35 33 -45'
  ilSolid(L,'Низ рукава',bottom+' Z',fill)
  ilLine(L,'Залом у манжеты',bottom,2.1,c.ink)
  ilP(L,'Трикотаж','M -24 -22 C -14 -25 14 -25 24 -22 L 23 -4 C 11 -2 -12 -2 -23 -4 Z',c.rib,c.ink,2.1)
  ilSolid(L,'Складка','M -28 -33 C -19 -42 -4 -43 6 -39 C -7 -41 -17 -38 -28 -33 Z',c.ink)
  return ilMapLayer(L,p=>ilNode(b.w,b.b,p[0],p[1]*b.endY/45))
}

function akHem(V,A,k,b,fill){
  const c=akWear,L=ilLayer(k+'Hem',(A.left?'Левая':'Правая')+' штанина · низ')
  const edge=V.edge?
    'C -24 -13 8 2 38 5 C 42 5 43 2 43 -2':
    V.back?'C -17 11 20 12 37 6 C 42 5 42 3 42 0':
    'C -16 -12 11 -9 36 2 C 41 4 41 0 42 -4'
  const shape=ilD('M -40 -77 C -42 -65 -51 -60 -46 -45 C -44 -39 -40 -38 -41 -32 C -44 -21 -42 -7 -36',V.edge?-10:V.back?5:-3)
    +' '+edge+' C 46 -20 37 -30 42 -38 C 53 -51 42 -63 40 -77'
  ilSolid(L,'Низ джинсов',shape+' Z',fill)
  ilLine(L,'Внешний шов',shape,2.1,c.ink)
  const fold=V.back?'M -34 -24 C -20 -10 8 -10 33 -20 M -4 -44 C 13 -40 26 -41 35 -48':
    'M -32 -37 C -18 -47 1 -43 28 -32 M -32 -15 C -20 -27 10 -22 29 -15 M 8 -70 C 14 -60 24 -55 32 -53'
  ilLine(L,'Складки на щиколотке',fold,1.66,c.ink)
  return ilMapLayer(L,p=>ilNode(b.w,b.b,p[0]*(V.edge||V.oblique?V.dir:A.screen),p[1]<0?p[1]*b.endY/77:p[1]))
}
function akLeg(V,sol,k,m,opt){
  const c=akWear,A=ilSide(V,k),q=sol.limbs[k],fill=A.far?c.denimFar:c.jeans
  const b=ilBand(q,{r:[V.edge?58:42,V.edge?50:43,40],bulge:[2,-3.4,2.5,-1],end:77})
  const [a,z,j]=ilSegments(b,k,A.left?'Левая нога':'Правая нога',['Бедро','Колено','Голень'],fill,c.ink,2.12)
  const inner=ilPoint(b.x.u,b.y.u,.025),outer=ilPoint(b.y.u,b.x.u,.025)
  ilSolid(a,'Стык пояса',ilD('M',ilStep(inner,b.a,-2),'L',ilStep(outer,b.a,-2),
    'L',ilStep(outer,b.a,2),'L',ilStep(inner,b.a,2),'Z'),fill)
  const d=V.edge||V.oblique?V.dir:A.screen
  const knee=(x,y)=>ilNode(b.e,b.a,x*d,y)
  if(V.back){
    const pocket='M -28 13 L 27 13 L 25 57 L 3 65 L -26 57 Z'
    ilLine(a,'Задний карман',ilWarp(pocket,p=>ilNode(b.s,b.a,p[0]*d,p[1])),1.86,c.seam)
  }
  if(!V.edge){
    const path=ilD('M',knee(-21,3),'C',knee(-7,12+b.j*5),knee(13,11+b.j*5),knee(25,1))
    ilLine(j,'Линия колена',path,1.62,c.seam)
  }else{
    const edge=d>0?b.y:b.x
    const seam=ilD('M',ilPoint(edge.u,b.s,.3),'C',ilPoint(edge.ca,b.s,.24),ilPoint(edge.cb,b.e,.28),ilPoint(edge.x,b.e,.26),
      'M',ilPoint(edge.y,b.e,.26),'C',ilPoint(edge.cc,b.e,.26),ilPoint(edge.cd,b.w,.21),ilPoint(edge.v,b.w,.21))
    ilLine(j,'Боковой шов',seam,1.4,c.seam)
  }
  const shoe=ilMapLayer(akShoe(V,A,k,opt),p=>ilProj(m,p))
  return [shoe,a,z,j,akHem(V,A,k,b,fill)]
}
function akHips(V,sol){
  const c=akWear,L=ilLayer('hip','Джинсы · верх')
  const panel=V.edge?'M -62 561 C -62 608 -30 620 -4 624 C 39 623 54 606 54 561 Z':
    'M -78 555 C -79 597 -51 612 0 615 C 51 612 79 597 78 555 Z'
  ilSolid(L,'Таз',panel,c.jeans)
  if(!V.back){
    const seam=V.edge?'M -62 596 C -44 588 -39 583 -35 568':
      V.oblique?'M -30 570 L -27 615 M -18 570 C -17 593 -17 601 -27 602 M -42 613 L -12 615 M 50 570 C 55 584 62 590 77 594':
      'M -8 571 L -7 614 M 10 573 C 12 596 8 600 -6 601 M -20 612 C -10 615 10 615 20 612 M -61 572 C -62 581 -69 587 -81 590 M 61 572 C 62 581 69 587 81 590'
    ilLine(L,'Застёжка и карманы',seam,1.6,c.seam)
  }
  return ilMapLayer(L,p=>ilProj(sol.m[0],ilHome(p[0]*V.dir,p[1])))
}
