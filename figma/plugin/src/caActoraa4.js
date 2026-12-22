// Мягкий край букле. Высота петель постоянна по длине кости, фактура движется вместе с тканью.
function aaPuff(d,sign=1,amount=3.35){
 const tokens=d.split(' ');let p=[0,0],result='',j=0;
 for(let i=0;i<tokens.length;){
  const cmd=tokens[i++],read=()=>[+tokens[i++],+tokens[i++]];
  if(cmd==='M'){p=read();result+=' M '+anCoord(p);continue}
  if(cmd==='Z'){result+=' Z';continue}
  const a=p,b=read(),q=cmd==='L'?null:read(),w=cmd==='C'?read():null;
  const end=w||q||b;
  const evalPoint=t=>{
   if(cmd==='L')return mix2(a,b,t);
   const p=mix2(a,b,t),r=mix2(b,q,t);
   if(cmd==='Q')return mix2(p,r,t);
   return mix2(mix2(p,r,t),mix2(r,mix2(q,w,t),t),t)
  };
  const n=Math.max(1,Math.round((dist2(a,evalPoint(.5))+dist2(evalPoint(.5),end))/16));
  for(let m=1;m<=n;m++){
   const to=evalPoint(m/n),mid=evalPoint((m-.5)/n);
   const ctrl=pointM(mid,left2(toUnit(p,to)),sign*amount*(1+Math.sin(j*3.8)*.21));
   result+=' Q '+anCoord(ctrl)+' '+anCoord(to);p=to;j++;
  }
 }
 return result.trim()
}
function aaTufts(points,far=false){
 const strokes=[
  'M -6 0 Q -5 5 -1 1 Q 2 6 6 2',
  'M -5 2 Q -3 -2 0 0 Q 1 -4 5 -3',
  'M -5 1 Q 1 4 0 -3 M 0 0 Q 3 -2 6 3',
  'M -4 -2 Q -4 3 0 0 Q 0 4 4 3',
  'M -4 2 Q -2 -1 1 0 Q 0 -3 4 -4'
 ];
 let d='';
 for(let i=0;i<points.length;i++){
  const p=points[i],shape=strokes[(i*3+Math.floor(i/3))%5];
  d+=' '+anTranslatePath(shape,p[0],p[1],i%2===0?.85:-1,(i%3===0?-1:1)*.92)
 }
 return d?anLine(d.trim(),1.7,'Завитки букле',far?'#49454D':aaColor.tuft):null
}
function aaRibbedCuff(k,far){
 const c=aaColor;let d='';
 for(let n=-18;n<=18;n+=9)d+=' M '+n+' -23 L '+n+' -1';
 return anLayer(k+'Cuff','Трикотажная манжета',
  anFill('M -24 -28 Q -27 -14 -24 0 Q 2 4 23 0 Q 27 -12 24 -28 Q 0 -21 -24 -28 Z',far?'#545155':c.rib,3.2,'Манжета'),
  anLine(d,1.6,'Резинка',c.ribLine))
}
function aaSleeve(k,a,z,meta,m,opt){
 const c=aaColor,far=meta.depth<0&&!(opt.front&&opt.front[k]),shade=far?c.dark:c.cotton;
 const u=toUnit(z.e,z.w),tip=pointM(z.w,u,-23),theta=ang(u)-90;
 const sleeve=anTube([z.s,z.e,tip],[35,33,31],false,k+'Sleeve',shade,far);
 sleeve.name=k==='la'?'Левый рукав из букле':'Правый рукав из букле';
 sleeve.paths[0].d=aaPuff(sleeve.paths[0].d,1,4.15);
 const arm=toUnit(z.s,z.e),shoulder=pointM(z.s,arm,-13);
 const bend=1-dp(arm,u);
 if(bend>.22&&sleeve.paths.length>1){
  const side=Math.sign(cross2(arm,u))||1;
  const from=pointM(z.e,left2(add2(arm,u)),side*33/Math.max(.57,2-bend));
  const axis=toUnit(from,z.e),n=left2(axis);
  const scale=Math.min(1,bend*1.7);
  const crease='M 0 0 Q 7 -6 15 -2 Q 19 -4 24 -1 Q 20 -2 15 1 Q 8 -2 0 3 Z M 9 10 Q 19 5 24 11 Q 18 9 9 13 Z';
  sleeve.paths[1].d=anMapPath(crease,(x,y)=>pointM(pointM(from,axis,scale*x),n,scale*y*side));
 }
 const pattern=[pointM(shoulder,left2(arm),12),pointM(shoulder,left2(arm),-10)];
 for(const pair of [[z.s,z.e],[z.e,tip]]){
  const [A,B]=pair,axis=toUnit(A,B),perp=left2(axis);
  if(dist2(A,B)<34)continue;
  for(let i=0;i<7;i++){
   const h=i%2===0?-14:12,t=.1+i*.12;
   const dr=3*Math.sin(i*2.7+(k==='la'?2:1));
   pattern.push(pointM(mix2(A,B,t),perp,h+dr))
  }
 }
 if(pattern.length)sleeve.paths.push(aaTufts(pattern,far));
 const cap=[aaRibbedCuff(k,far)];
 if(k==='la')cap.push(anWatch(a,k,far,opt));
 const hand=aaHand(k,a,far,opt);
 if(opt.steam&&anHandID(opt,k)==='coffee'&&!(opt.items&&opt.items[k]===false)){
  const steam=anLayer(k+'Steam','Пар от кофе',anPaint('M -1 124 C 16 144 -26 151 -4 177 Q -2 180 3 184 C -9 168 5 160 8 151 Q 14 137 -1 124 Z M 17 123 Q 29 136 17 147 Q 11 158 18 164 C 6 160 7 147 13 140 Q 20 134 17 123 Z','#D7D5D5','Завитки пара'));
  hand.push(...anMapLayers([steam],(x,y)=>[74+(k==='la'?x:-x),22+y]))
 }
 return [sleeve,...anPlace(hand,m),...anPlace(cap,anAt(z.w,theta,[0,0]))]
}
