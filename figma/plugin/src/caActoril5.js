// Белая подпись и две восьмёрки на груди. Рисунок поворачивается вместе с тканью.
function ilSignature(V,sol){
 const L=ilLayer('logo','Принт · 88'),c=ilColor
 if(V.back)return L
 const white=(name,d,w=3.62)=>ilLine(L,name,d,w,c.print)
 if(V.edge){
   if(V.dir===1){
    white('Росчерк','M -64 356 C -71 356 -74 359 -65 364 M -66 374 L -73 372 M -72 384 L -63 380 M -73 391 C -51 380 -49 383 -42 385 L -70 396',2.4)
    white('Восьмёрки','M -55 354 C -53 364 -79 389 -57 379 C -41 370 -67 364 -63 357 C -61 353 -58 352 -56 354 M -40 353 C -46 365 -65 389 -45 382 C -31 376 -52 362 -50 357 C -49 353 -44 351 -41 354',2.8)
   }else{
    white('Подпись','M 37 359 C 27 347 21 357 25 364 C 32 373 47 375 40 381 C 35 386 27 384 27 375 M 36 353 L 46 374 M 50 354 L 45 390 M 62 364 C 57 354 52 358 52 368 C 53 383 62 385 65 375 C 67 368 64 361 61 360 M 68 374 L 70 381',3.08)
    white('Росчерк','M 49 396 C 55 390 67 388 71 388 M 60 396 L 72 392',2.52)
   }
   return ilMapLayer(L,([x,y])=>ilGarmentPoint(sol,[x*.87,y]))
 }
 white('Подпись','M -43 363 C -47 355 -56 351 -59 356 C -65 366 -35 370 -35 378 C -35 386 -55 385 -55 374 M -45 351 L -33 372 M -20 355 L -32 389 M -14 364 C -19 357 -23 365 -23 371 C -23 377 -19 380 -16 380 C -9 380 -7 367 -11 362 C -13 358 -16 360 -16 363 M -6 364 C -4 354 5 358 5 368 C 6 380 -6 386 -7 368 M 8 354 L 10 379 M 5 352 C 9 354 22 357 22 361 C 21 367 11 367 9 367 C 17 371 24 375 29 379')
 white('Восьмёрки','M 43 352 C 36 359 30 371 27 377 C 26 382 38 382 41 378 C 44 373 27 366 27 359 C 28 353 35 350 39 353 M 58 352 C 50 365 44 373 44 379 C 44 384 58 381 57 376 C 55 371 43 364 42 358 C 42 353 49 350 53 354')
 white('Росчерк','M -26 395 C -12 386 16 384 31 389 C 16 390 3 393 -4 396',2.86)
 ilSolid(L,'Брызги',[[36,391,1.52],[37,395,.83],[56,384,1.05],[56.6,387,.64],[-52,386,1.1],[-51,389,.66],[-57,368,.86]].map(([x,y,r])=>ilOval(x,y,r)).join(' '),c.print)
 return ilMapLayer(L,([x,y])=>ilGarmentPoint(sol,[x*(V.slot?.795:1)-(V.slot?5.5*V.dir:0),y]),V.slot?.93:1)
}
function ilNeck(V,sol){
 const c=ilColor,N=ilLayer('neck','Шея'),d=V.dir
 const throat=V.back?'M -30 289 C -23 291 21 292 30 288':V.edge?'M -30 289 C -16 288 14 271 32 267':V.oblique?'M -30 273 C -28 296 12 295 30 271':'M -30 273 C -24 295 23 295 30 273'
 const neck='M -31 196 C -28 225 -31 255 -30 '+(V.back||V.edge?'289':'273')+' '+throat.slice(throat.indexOf('C'))+' C 30 252 30 230 30 194 Z'
 ilP(N,'Шея',neck,c.skin,c.ink,2.1)
 if(!V.back)ilSolid(N,'Тень от бороды',V.edge?'M -29 206 L 10 209 C 2 242 -8 264 -29 270 Z':V.oblique?'M -29 204 L 29 209 L 29 240 C 16 261 -8 275 -29 273 Z':'M -29 213 L 29 213 L 29 266 C 12 278 -10 278 -29 266 Z',c.skinDim)
 const fn=p=>ilPoint(ilProj(sol.m[3],ilHome(p[0]*d,p[1])),ilGarmentPoint(sol,p,d),ilSmooth(p[1],212,266))
 return ilMapLayer(N,fn)
}
function ilTee(V,sol){
 const c=ilColor,L=ilLayer('shirt','Футболка · корпус')
 const prior=V.edge?'M -30 289 C -16 288 13 271 32 267':V.back?'M -30 271 C -15 269 15 269 30 271':V.oblique?'M -30 273 C -28 296 12 295 30 271':'M -30 273 C -24 295 23 295 30 273'
 const side=V.edge?' C 53 293 66 325 67 358 C 67 444 71 503 71 565 C 71 581 -80 579 -82 566 C -81 457 -81 359 -30 289 Z':V.oblique?
  ' C 49 283 80 290 72 350 C 66 411 70 470 70 566 C 70 580 -74 580 -77 566 C -77 490 -78 397 -77 350 C -77 296 -54 286 -30 '+(V.back?'271':'273')+' Z':
  ' C 58 283 88 297 75 351 C 78 423 82 491 82 565 C 82 578 -82 577 -82 565 C -82 488 -79 427 -75 351 C -89 299 -54 282 -30 '+(V.back?'271':'273')+' Z'
 const hem=V.edge?'M 67 358 C 67 444 71 503 71 565 C 71 581 -80 579 -82 566 C -81 457 -81 359 -30 289':V.oblique?
  'M 72 350 C 66 411 70 470 70 566 C 70 580 -74 580 -77 566 C -77 490 -78 397 -77 350':
  'M 75 351 C 78 423 82 491 82 565 C 82 578 -82 577 -82 565 C -82 488 -79 427 -75 351'
 ilSolid(L,'Ткань',prior+side,c.cotton)
 ilLine(L,'Вырез',prior,2.08)
 ilLine(L,'Боковые швы и край',hem,2.15)
 const d=sol.m[2],bend=Math.atan2(d[1][0],d[0][0])/ilRad
 if(Math.abs(bend)>4){
  const crease='M 69 493 C 51 501 37 504 12 506 C 35 504 62 496 69 493 Z M 63 529 C 48 533 39 534 22 533 C 47 533 54 529 63 529 Z'
  ilSolid(L,'Складка при наклоне',ilWarp(crease,([x,y])=>[x*Math.sign(bend*V.dir),y]),c.ink)
 }
 return ilMapLayer(L,p=>ilGarmentPoint(sol,p,V.dir))
}
function ilSleeve(V,A,sol,k,b){
 const c=ilColor,S=ilLayer(k+'Sleeve',(A.left?'Левый':'Правый')+' рукав'),shade=ilLayer(k+'Shade','Тень рукава')
 const {s,a}=b,t=A.screen,away=A.far&&V.edge
 const angle=Math.abs(ilDelta(ilAngle(b.s,b.e)-90-b.j*4))
 const scale=V.edge?1.12:V.oblique&&A.near?1.065:1
 const w=30*scale,q=Math.min(b.lengthA*.7,86)
 const at=(x,y)=>ilNode(s,a,t*x,y)
 const outer=at(w,q-4),c1=at(w*.56,q+1),c2=at(-w*.54,q+4.4),inner=at(-w,q+2.6)
 const n=ilGarmentPoint(sol,[t*(V.edge&&A.near?32:29),V.edge&&A.near?267:V.back?271:273])
 const out=at(w*.83,6),el=at(w*.98,Math.max(14,q*.41))
 const reach=ilSmooth(angle,34,132)
 const r=ilPoint(n,at(w*.95,-35),.71)
 const f=ilPoint(out,at(w*.98,-16),.21)
 const cap=ilD('M',n,'C',r,f,el,'C',at(w,q*.53),at(w,q*.8),outer)
 const cuff=ilD('C',c1,c2,inner)
 const z=at(-w*.79,ilMix(14,-2,reach))
 const inset=ilD('C',at(-w*.96,q*.83),at(-w*.94,q*.47),z)
 const seam=ilGarmentPoint(sol,[t*(V.edge?4:60),345])
 const capD=cap+' '+cuff+' '+inset+ilD(' L',seam,'L',ilPoint(n,at(-w*.86,18),.57),'Z')
 const dim=away||A.far&&V.oblique
 ilSolid(S,'Ткань',capD,away?c.cottonFar:c.cotton)
 const highlight=ilD('M',n,'C',r,f,el,'C',at(w,q*.53),at(w,q*.8),outer,
  'L',at(w-6,q-3),'C',at(w-9,q*.52),at(w-4,q*.42),at(w-8,q*.27),
  'C',at(w-14,0),ilStep(r,a,5),ilStep(n,a,4),'Z')
 if(!away&&angle<82)ilSolid(S,'Плечо · свет',highlight,c.cottonHi)
 ilLine(S,'Силуэт',cap+' '+cuff+' '+inset+(angle>37&&!V.edge?ilD(' L',ilPoint(z,seam,.28)):''),2.1)
 if(away){
   S.paths.length=0
   const oc=ilD('M',at(w*.65,-12),'C',at(w+3,0),at(w,q*.64),outer)
   ilP(S,'Дальний рукав',oc+' '+cuff+' '+inset+ilD(' L',at(-w*.42,-12),'Z'),c.cottonFar,c.ink,2)
 }
 const ws=22
 ilSolid(shade,'Тень',ilD('M',at(ws,q-10),'L',at(ws,q+6),'C',at(12,q+9),at(-13,q+10),at(-ws,q+9),'L',at(-ws,q-9),'Z'),dim?c.skinDim:'#D68A69')
 return {sleeve:S,shade}
}
