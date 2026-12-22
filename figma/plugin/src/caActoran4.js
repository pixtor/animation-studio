// Две кости образуют одну непрерывную штанину или рукав. Внутренний сгиб и наружная дуга строятся отдельно.
function anTube(points,radii,leg,part,c,back){
 const [s,e,w]=points,[r0,r1,r2]=radii;
 const u=toUnit(s,e),v=toUnit(e,w),n=[u[1],-u[0]],b=[v[1],-v[0]];
 const side=Math.sign(cross2(u,v))||1,cos=dp(u,v),bend=1-cos;
 const p=(a,b,t,z=0)=>anCoord(add2(pointM(a,b,t),mul2([b[1],-b[0]],z)));
 const line=(dir)=>{
  const outer=side===dir;
  const cr=pointM(e,add2(n,b),dir*r1/Math.max(.57,1+cos));
  const L=Math.min(31,vlen(sub2(s,e))*.24,vlen(sub2(e,w))*.25);
  let x=pointM(e,n,dir*r1),y=pointM(e,b,dir*r1);
  if(!outer)x=y=cr;
  const h=outer?Math.min(r1*1.14,4*r1/3*Math.tan(Math.acos(anLimit(cos,-1,1))/4)):0;
  const a=pointM(s,n,dir*r0),d=pointM(w,b,dir*r2);
  const c0=pointM(a,u,L),c1=pointM(x,u,-L),c2=pointM(y,v,L),c3=pointM(d,v,-L);
  const fold=outer?[pointM(x,u,h),pointM(y,v,-h),y]:null;
  return {a,x,y,d,c0,c1,c2,c3,fold}
 };
 const l=line(-1),r=line(1),path=seq=>seq.map(anCoord).join(' ');
 const lower='M '+anCoord(l.a)+' C '+path([l.c0,l.c1,l.x])+
  (l.fold?' C '+path(l.fold):'')+' C '+path([l.c2,l.c3,l.d])+' Q '+p(w,v,7)+' '+anCoord(r.d)+
  ' C '+path([r.c3,r.c2,r.y])+(r.fold?' C '+path([r.fold[1],r.fold[0],r.x]):'')+' C '+path([r.c1,r.c0,r.a]);
 const cap=' C '+path([pointM(r.a,u,-r0*1.36),pointM(l.a,u,-r0*1.36),l.a])+' Z';
 const paths=[anFill(lower+cap,c,3.55,leg?'Крой штанины':'Рукав с плечом')];
 if(bend>.13){
  const inside=-side,tip=pointM(e,add2(n,b),inside*r1/Math.max(.57,1+cos));
  const h=Math.min(1,bend*1.4);
  paths.push(anPaint('M '+anCoord(tip)+' Q '+path([mix2(tip,e,.45*h),pointM(mix2(tip,e,.75*h),v,-7*h)])+
   ' Q '+path([pointM(mix2(tip,e,.44*h),v,-2.5*h),pointM(tip,v,3.4)])+' Z',anColor.ink,'Складка сгиба'));
 }
 return anLayer(part,leg?'Штанина':'Рукав',...paths)
}
function anTrouser(k,a,z,meta,m,opt){
 const c=anColor,far=meta.depth<0,shade=far?c.darkPants:c.denim;
 const shoe=anPlace(anShoe(k,a,far,opt),m);
 if(opt.folded&&opt.folded[k]){
  const len=dist2(z.s,z.e);
  const thigh=anLayer(k+'Leg','Штанина · согнутое колено',
   anFill('M -44 -15 Q -45 -45 0 -43 Q 45 -44 44 -15 L 37 '+len+' C 37 '+(len+50)+' -37 '+(len+50)+' -37 '+len+' Z',shade,3.55,'Бедро и колено'),
   anPaint('M -17 '+(len-2)+' Q 0 '+(len+7)+' 16 '+(len-5)+' Q 0 '+(len+3)+' -17 '+(len-2)+' Z',c.ink,'Сгиб'));
  const leg=anPlace([thigh],anAt(z.s,ang(sub2(z.e,z.s))-90,[0,0]));
  return a.mode===0?[...shoe,...leg]:[...leg,...shoe]
 }
 const trouser=anTube([z.s,z.e,z.w],[44,37,35],true,k+'Leg',shade,far);
 const turn=ang(sub2(z.w,z.e))-90;
 const cuff=anLayer(k+'Hem','Складка у щиколотки',
  anFill('M -35 -32 C -36 -22 -42 -13 -37 1 Q -37 10 -32 10 Q -3 0 30 14 C 39 15 39 -5 35 -32',shade,3.2,'Подгиб'),
  anPaint('M -27 -12 Q -13 -18 13 -3 Q -14 -14 -27 -12 Z',c.ink,'Складка'));
 return [...shoe,trouser,...anPlace([cuff],anAt(z.w,turn,[0,0]))]
}
function anSleeve(k,a,z,meta,m,opt){
 const c=anColor,far=meta.depth<0,shade=far?c.shade:c.cotton;
 const u=toUnit(z.e,z.w),tip=pointM(z.w,u,-22),theta=ang(u)-90;
 const sleeve=anTube([z.s,z.e,tip],[35,31,29],false,k+'Sleeve',shade,far);
 const hand=anPlace(anHand(k,a,far,opt),m);
 const cuff=anLayer(k+'Cuff','Манжета',
  anFill('M -23 -24 Q -25 -8 -22 1 Q 2 6 22 1 Q 25 -17 23 -24 Q 0 -21 -23 -24 Z',far?c.deep:c.cuff,3,'Трикотаж'));
 const detail=[cuff];if(k==='la')detail.push(anWatch(a,k,far,opt));
 return [sleeve,...hand,...anPlace(detail,anAt(z.w,theta,[0,0]))]
}
