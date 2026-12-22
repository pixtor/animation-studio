// Цепочка опирается на плечи и ложится на вырез майки.
function emrChain(d){
 const {t}=emrProfile(d);
 const chain=[
  'M 388 229 C 390 251 408 322 427 334 C 445 320 458 253 468 228',
  'M 384 229 C 385 261 399 315 414 334 C 429 317 452 252 462 229',
  'M 411 235 C 387 265 368 307 355 337',
  'M 378 235 C 395 254 454 248 465 233',
  'M 386 232 Q 428 260 468 232'
 ][t];
 const p=[
  emrLine('Контур цепочки',chain,EMR.ink,6.12),
  emrLine('Звенья',chain,'#C6BBA3',3.3),
  emrLine('Свет на звеньях',chain,'#F1E8CA',.82)
 ];
 const x=[427,414,355,427,427][t],y=t===2?337:334;
 const xy=([px,py])=>emrPoint(d,2,px,py);
 const metal=emrLayer('emrNecklace','Цепочка',emrCurve(p,xy),emrPoint(d,2,427,248));
 if(t>=3)return [metal];
 const pendant=[
  emrPath('Кольцо','M -8 16 C -11 2 -7 -3 0 -3 C 9 -3 11 4 8 16 L 4 15 C 6 6 5 1 0 1 Q -5 1 -4 15 Z','#DAD8C8',EMR.ink,1.78),
  emrPath('Голубая эмаль','M -8 13 Q -4 11 8 13 Q 10 17 17 21 L 19 26 Q 19 29 15 29 Q 0 27 -14 29 Q -19 30 -19 25 Q -18 21 -10 18 Z','#61A1B7',EMR.ink,2.1),
  emrLine('Отблеск эмали','M -11 21 Q -5 17 1 18','#CAE8EB',2.2),
  emrPath('Золотой медальон','M -5 26 Q 0 21 5 26 C 7 28 5 31 8 36 C 12 43 7 50 0 50 C -8 50 -11 43 -8 36 Q -6 33 -5 26 Z','#FFC263',EMR.ink,2.1),
  emrLine('Кант','M -7 37 Q 0 40 7 37','#A65F2E',1.8),
  emrFill('Блик','M -4 40 Q -1 39 -1 42 Q -1 45 -4 45 Q -7 43 -4 40 Z','#FFF1BE')
 ];
 const fn=([px,py])=>xy([x+(t===2?.41:.87)*px,y+py*.95]);
 return [metal,emrLayer('emrPendant','Медальон с эмалью',emrCurve(pendant,fn),xy([x,y]))]
}
