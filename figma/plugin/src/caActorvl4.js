// Рубашка переходит от матрицы плеч к талии, от талии к ремню.
function vlShirt(view,sol) {
  const {a,sign}=vlAxis(view),m=sol.m;
  const warp=([x,y])=>{
    const p=[427+x*sign,y],upper=clamp2((y-345)/132),lower=clamp2((y-477)/87);
    return mix2(mix2(proj(m[2],p),proj(m[1],p),upper),proj(m[0],p),lower);
  };
  const path=(name,d,fill,stroke=vlInk,w=2.2)=>vlPath(name,vlMap(d,warp),fill,stroke,w);
  const out=[],side=a===2,quart=a===1||a===3,rear=a>=3;
  const front='M -45 250 C -68 266 -78 275 -93 304 C -93 318 -95 340 -100 363 C -103 387 -102 402 -99 418 C -116 458 -125 504 -106 535 C -93 555 -56 565 -25 568 L -3 514 C 4 543 24 572 34 591 C 66 579 103 547 111 524 C 121 496 112 448 99 418 C 103 399 104 384 102 361 C 99 337 94 310 90 300 C 85 277 68 267 45 250 L 0 324 Z';
  const three='M -41 261 C -51 279 -74 281 -84 305 C -91 324 -92 345 -98 358 C -107 389 -97 405 -98 417 C -113 463 -122 512 -100 541 C -93 552 -80 561 -65 564 L -54 514 C -41 544 -31 573 -14 597 C 21 586 80 549 100 526 C 119 498 110 460 87 420 C 85 406 74 387 74 363 C 76 338 86 319 82 294 C 78 281 68 265 50 248 L 6 277 L -21 326 Z';
  const profile='M -39 268 C -60 300 -75 343 -82 389 C -86 424 -113 444 -117 496 C -121 532 -106 568 -91 598 L -37 558 C 7 552 64 550 81 531 C 94 516 96 483 91 447 C 99 398 110 317 68 256 C 43 245 -19 257 -39 268 Z';
  const back='M -56 254 C -83 269 -90 283 -96 305 C -100 324 -100 342 -106 362 C -103 385 -104 408 -98 425 C -115 462 -120 511 -105 534 C -84 566 79 564 102 538 C 122 515 113 464 97 427 C 103 398 101 380 102 360 C 98 337 97 322 94 304 C 86 281 75 269 54 254 C 28 246 -28 246 -56 254 Z';
  const backQ='M -54 259 C -81 273 -82 285 -86 306 C -93 327 -91 343 -99 366 C -95 398 -92 408 -89 423 C -111 475 -113 520 -92 540 C -62 570 74 563 96 542 C 118 516 106 465 95 427 C 99 399 100 383 103 355 C 98 331 95 306 85 287 C 75 268 53 259 38 250 C 5 246 -34 249 -54 259 Z';
  const outline=side?profile:rear?(quart?backQ:back):quart?three:front;
  if(a<2){
    const shift=quart?-49:0;
    const belly=vlMap('M -28 486 L 40 488 L 54 554 C 17 569 -16 566 -46 550 Z',([x,y])=>[x+shift,y]);
    out.push(vlLayer('belly','Живот',[path('Между полами',belly,vlSkin),path('Пупок',vlOval(shift-2,535,1.8,3.8),'#DB916D','#94553C',1.25)]));
  }
  const main=[path('Полотно',outline,vlBlue,'')];
  if(!side){
    if(quart){
      const cover=rear?'M -59 255 L -70 264 L -66 293 L 66 302 L 79 272 L 53 255 Z':'M -49 255 L -65 273 L -67 309 L -36 318 L -35 291 L -41 262 Z M 50 245 L 70 253 L 83 274 L 72 303 L 30 302 L 6 280 Z';
      main.push(path('Основа воротника',cover,vlBlue,''));
    }
    const line=outline.replace(/^M [^C]+C \S+ \S+ \S+ \S+ (\S+) (\S+)/,'M $1 $2');
    const rest=line.split(' C ');
    main.push(path('Силуэт',rest.slice(0,rear?-2:-1).join(' C '),'',vlInk));
  }
  if(side){
    main.push(path('Тень по боку','M 65 335 L 95 347 C 100 382 93 422 89 448 C 95 485 89 515 79 531 C 59 546 13 551 -29 555 C 14 507 39 418 65 335 Z','#C9D8E3',''));
    main.push(path('Силуэт',outline,''));
    main.push(path('Складка','M -67 427 C -55 422 -37 420 -22 425 C -39 423 -51 423 -67 427 Z','#617581',''));
  }else if(!rear){
    const line=quart?'M -21 326 C -30 364 -32 398 -43 420 C -58 450 -66 484 -54 514':'M 0 324 C -4 354 2 386 -4 420 C -8 461 -10 492 -3 514';
    main.push(path('Планка',line,'',vlInk,1.95));
    const folds=quart?
      'M -79 411 C -68 403 -57 400 -44 401 C -60 403 -68 406 -79 411 Z M -23 403 C -1 403 22 412 39 423 C 20 412 2 408 -23 403 Z M 73 386 C 62 378 59 366 60 357 C 62 369 68 379 73 386 Z M 50 545 C 57 539 62 528 67 523 C 63 532 61 537 50 545 Z':
      'M -66 418 C -49 407 -31 403 -9 403 C -33 405 -51 411 -66 418 Z M 14 403 C 28 401 48 407 64 418 C 47 410 29 405 14 403 Z M -85 537 C -74 548 -64 555 -52 560 C -66 556 -79 550 -85 537 Z M 71 558 C 76 549 87 541 92 532 C 88 543 78 551 71 558 Z';
    main.push(path('Складки на груди',folds,'#5C6E79',''));
  }
  out.push(vlLayer('shirt','Рубашка навыпуск',main));
  if(!rear){
    const pos=side?[[-61,338],[-79,401],[-101,453],[-109,507]]:quart?[[-15,338],[-25,391],[-41,442],[-47,496]]:[[7,338],[7,391],[6,441],[5,496]];
    out.push(vlLayer('buttons','Пуговицы',[path('Серые пуговицы',pos.map(v=>vlOval(v[0],v[1],side?2.7:4.2,4.7)).join(' '),'#ADB4B9','#3A3A3F',1.65)]));
  }
  const collar=[];
  if(side){
    collar.push(path('Отложной воротник','M -44 277 C -33 260 40 233 59 232 C 63 232 69 249 70 257 C 41 257 1 270 -32 305 L -39 281 L -50 304 Z',vlBlue));
  }else if(rear){
    collar.push(path('Стойка','M -58 257 C -54 246 -53 239 -48 236 C -34 229 32 227 47 235 C 53 239 56 246 60 258 C 22 249 -29 250 -58 257 Z',vlBlue));
  }else{
    const low=quart?'M -36 292 C -24 297 -16 297 0 290 L -21 326 Z':'M -19 291 C -7 296 7 296 19 291 L 0 324 Z';
    const fold=quart?'M -38 244 C -53 245 -58 270 -60 302 L -45 285 C -40 278 -31 307 -21 326 C -33 298 -40 278 -38 244 Z M 53 227 C 60 227 65 238 70 253 C 67 265 47 289 32 308 L 16 285 C 7 273 -4 307 -21 326 L 5 277 C 18 265 48 255 53 227 Z':
      'M -43 234 C -51 234 -66 266 -56 304 L -37 286 C -29 277 -14 304 0 324 L -35 264 C -41 253 -45 247 -43 234 Z M 43 234 C 51 234 68 266 57 304 L 38 286 C 30 277 16 304 0 324 L 35 264 C 42 253 46 245 43 234 Z';
    collar.push(path('Майка',low,'#EBD6BA',vlInk,1.8),path('Воротник',fold,vlBlue));
    const shadow=quart?'M 2 298 C 11 281 15 278 28 306 C 16 289 13 286 2 298 Z M -44 286 L -31 307 L -44 294 L -56 301 Z':'M -49 302 C -33 279 -32 280 -15 304 C -29 293 -30 286 -49 302 Z M 48 302 C 33 279 32 280 15 304 C 29 293 30 286 48 302 Z';
    collar.unshift(path('Тень воротника',shadow,'#A7BBC8',''));
  }
  out.push(vlLayer('collar','Воротник рубашки',collar));
  return out;
}
function vlNeck(view,sol) {
  const {a,sign}=vlAxis(view),toHead=sol.m[4],toBase=sol.m[2];
  const px=(m,x,y)=>proj(m,[427+x*sign,y]);
  const topL=px(toHead,a===2?-46:-48,160),topR=px(toHead,a===2?52:46,158);
  const endL=px(toBase,a===2?-26:-42,271),endR=px(toBase,a===2?61:50,271);
  const d='M '+vlPt(topL)+' L '+vlPt(topR)+' C '+vlPt(px(toHead,46,216))+' '+vlPt(px(toBase,a===2?46:37,227))+' '+vlPt(endR)+
    ' C '+vlPt(px(toBase,21,308))+' '+vlPt(px(toBase,-41,309))+' '+vlPt(endL)+
    ' C '+vlPt(px(toBase,-42,241))+' '+vlPt(px(toHead,-42,217))+' '+vlPt(topL)+' Z';
  const out=[vlPath('Шея',d,vlSkin,vlInk,2.2)];
  const shadow=a===2?'M -39 235 C -25 240 -16 228 -5 223 C -12 241 -23 253 -33 253 Z':a===1?'M -42 227 C -13 236 9 225 33 219 C 16 246 -11 267 -40 259 Z':'M -39 218 C -20 232 22 232 39 218 C 28 266 -19 275 -39 231 Z';
  if(a<3)out.push(vlFill('Тень подбородка',vlMap(shadow,([x,y])=>px(toHead,x,y)),'#CD886E'));
  return vlLayer('neck','Шея',out);
}