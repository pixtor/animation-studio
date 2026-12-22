const log={samples:0,paths:0,dimensions:{},maxFloor:0,unique:{},held:0};
for(let code=20;code<=29;code++){
 const drawings=new Set();
 const offer=code>=24&&code<=27;
 for(let v=1;v<=18;v++){
  const p=uniSportItem(code,v),label=code+' · '+v;
  assert.equal(p.preset,offer?'offer':'upright',label);
  assert.equal(p.gesture,offer?'Предлагает':'Гриф');
  assert(p.name&&p.back.length&&Array.isArray(p.front));
  const paths=p.back.concat(p.front);
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(const z of paths){
   assert(z.name&&z.d&&!/undefined|Infinity|NaN|\d+e[-+]\d+/i.test(z.d),label+' '+z.name);
   assert(z.w>=0&&(z.stroke||z.fill));
   if(z.opacity!=null)assert(z.opacity>0&&z.opacity<=1);
   const coords=cPath(z.d,offset(0,0));
   assert(coords.length);
   for(const segment of coords){
    assert(segment.s.length&&segment.s.every(s=>s.flat().every(Number.isFinite)),label+' '+z.name);
    const rim=z.stroke?z.w*.5:0;
    for(const [x,y]of hdPoints(segment,24)){
      minX=Math.min(minX,x-rim);maxX=Math.max(maxX,x+rim);minY=Math.min(minY,y-rim);maxY=Math.max(maxY,y+rim)
    }
   }
   log.paths++
  }
  if(offer){
   assert(Math.abs(maxY)<.025,label+' y='+maxY);
   log.maxFloor=Math.max(log.maxFloor,Math.abs(maxY));
   const lo=code===27?40:140,hi=code===27?53:168;
   assert(-minY>lo&&-minY<hi,label+' '+minY);
   assert(Math.abs(maxX+minX)<.2,label+' '+minX+' '+maxX);
   assert(Math.abs(maxX-minX+minY)<.3,label)
  }else{
   const grip=p.back.find(z=>z.name==='Рукоять');
   assert(grip&&grip.fill);
   const g=hdBounds(cPath(grip.d,offset(0,0)));
   assert(g.l<=-10&&g.r>=10&&g.t<=-52&&g.b>=50,label);
   assert(maxY>50&&maxY<90);
   if(code<=23){
    let high=Infinity;
    for(const z of p.back.filter(z=>!z.opacity)){
     const b=hdBounds(cPath(z.d,offset(0,0)));
     high=Math.min(high,b.t)
    }
    assert(high<=-350&&high>=-415,label+' '+high)
   }
  }
  const key=JSON.stringify(paths);
  assert.equal(key,JSON.stringify(uniSportItem(code,v).back.concat(uniSportItem(code,v).front)));
  drawings.add(key);
  if(v===2)log.dimensions[code]=[minX,maxX,minY,maxY].map(r);
  for(const side of ['Левая','Правая']){
   const t=offer?hfBasePose(p.gesture,v,side):hfHeldChoice(1,v,side);
   const socket=hfSocket(t,true),m=spinM([0,0],-hfNormal(t),socket);
   const hand=uniHandShapes(t);
   assert(hand.h.hand.length===5&&socket.every(Number.isFinite));
   assert(dist2(proj(m,[0,0]),socket)<.001);
   for(const t of paths)assert(!/NaN|undefined|Infinity/.test(uniHandPath(t,m).d));
   log.held++
  }
  log.samples++
 }
 log.unique[code]=drawings.size;assert(drawings.size>=15,code+' '+drawings.size)
}
assert.equal(uniSportItem(19),null);assert.equal(uniSportItem(30),null);
console.log(log)
