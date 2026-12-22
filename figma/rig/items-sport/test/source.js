function sportCheck(actor,side,n,view=0){
 const mode=actor.endsWith('-r'),id=mode?actor.slice(0,-2):actor;
 const orig=caBlank(id,view);
 if(mode)orig.outfit='resort';
 const rec=uniGripPose(orig,side,n);
 if(params[5]){
  const [upper,lower,span]=params[5].split(',').map(Number);
  const angle=side==='la'?1:-1,t=uniHandPose(rec,side);
  uniAngleBone(rec,side,90-angle*upper,90-angle*lower,hfPairAngle(t),1,span||.82)
 }
 const d=caDress(rec);
 const art=caHeadArt(id,d.q);
 const face=art.layers.map(q=>({...q,paths:uniDPaths(q.paths,d.mat.face)}));
 const layers=d.parts.slice(0,d.first).concat(face,d.parts.slice(d.last+1));
 const item=d.parts.filter(p=>p.propPart===n&&p.handPart===side),hand=d.hands[side];
 const code=actor+' '+side+' '+n+' '+view;
 assert(item.length,code+' missing graphic');
 assert.equal(hand.prop,n,code);
 assert.equal(hand.fingers.length,5,code);
 const p=item.flatMap(z=>z.paths);
 assert(p.every(z=>z.d&&!/undefined|NaN|Infinity/.test(z.d)),code);
 const ball=p.find(z=>z.name==='Силуэт мяча'),grip=p.find(z=>z.name==='Рукоять');
 const [x,y]=d.pins[side+'Grip'];
 const b=hdBounds(cPath((ball||grip).d,offset(0,0)));
 const err=ball?Math.hypot(b.x-x,b.b+ball.w*.5-y):Math.max(0,b.l-x,x-b.r,b.t-y,y-b.b);
 const sides=p.map(z=>hdBounds(cPath(z.d,offset(0,0))));
 const rect=[Math.min(...sides.map(b=>b.l)),Math.min(...sides.map(b=>b.t)),Math.max(...sides.map(b=>b.r)),Math.max(...sides.map(b=>b.b))];
 return {layers,rec,d,err,x,y,rect,item,code,hand,ball}
}
