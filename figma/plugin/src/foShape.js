function foSourceKey(key,q){
 const [v,i]=foFields(key);if(i||!q.rock||!['Спереди','Сзади'].includes(v))return key;
 const t=foValues(q,key).turn;
 const phase=t<=-12?'Вынос':t<=-4?'Касание':t<(v==='Сзади'?6:9)?'Опора':t<(v==='Сзади'?21:28)?'Перекат':'Подъём';
 return v+'|'+phase
}
function foDepth(o,params){
 const {v,i,p,turn,flex,tip}=params,{b,l,heel,toe}=o;
 const rear=v==='Сзади',head=v==='Спереди',flat=!rear&&!head,roll=turn!==0;
 const a=flex*DEG,z=tip*DEG;
 let dh=0,dt=0,dx=0;
 if(roll){
   const f=Math.max(turn,0),u=Math.max(-turn,0);
   const from=rear?169:158;
   const H=from-(rear?.61:.69)*f+(rear?.54:.75)*u;
   const T=rear?164+1.31*f-.7*u:176+1.54*f-2.03*u;
   dh=H-heel[1];dt=T-toe[1];dx=(rear?mix1(157,131,foSmooth(f,0,20)):136-.31*f-.14*u)-toe[0]
 }
 const amount=flat||i>=3&&i<=5?-l*(1-Math.cos(a)):(rear?-.50:-.60)*l*Math.sin(a)-.17*l*(1-Math.cos(a));
 const small=flat?-l*.46*(1-Math.cos(z)):(rear?-.31:-.39)*l*Math.sin(z);
 return (p0,name='')=>{
   const [x,y]=p0;
   if(!name&&x===120&&y===120)return p0;
   if(flat){
    const t=foSmooth(y,137,219);
    return [x+(x-b[0])*Math.sin(a)*.026*t,y+amount*t+small*foSmooth(y,169,220)]
   }
   if(rear){
    if(i===0||i>5){
     const w=foSmooth(x,136,157)*foSmooth(y,116,151)*(i>5?1-foSmooth(y,153,176):1),r0=foSmooth(y,84,heel[1]);
     return [x+dx*w,y+dh*r0*(1-w)+(dt+amount*.36+small*.25)*w]
    }
    const a0=i===1?150:heel[1]-4,b0=toe[1],t=foCut(y,a0,b0);
    const adjust=roll?(i===2?(params.model==='court'?-1.24:1.75):params.model==='court'?-.75:0):0;
    const step=clamp2(dt-dh+amount*(i===1?.46:.81)+small*.59+adjust,-.57*(b0-a0),.7*(b0-a0));
    return [x+dx*t*.44,y+dh*foSmooth(y,68,a0)+step*t]
   }
   if(/^(Пятка|Рант на пятке|Опора под пяткой)$/.test(name)&&i!==6)return [x,y+dh*foSmooth(y,102,heel[1])];
   const lo=i===6?80:Math.min(107,b[1]-l*1.16),hi=toe[1]-(i===6?7:12);
   const move=clamp2(dt+(amount+small)*(i===6?.47:.93),-.43*(hi-lo),.46*(hi-lo));
   if(i===6&&/протектор|Протектор|Опора под|^Пятка/.test(name)){
     const u=foCut(y,126,174);
     return [x+dx*(1-u),y+move*(1-u)+(dh-(roll&&params.model==='court'?1.2:.54)*(roll?1:0))*u]
   }
   const t=foSmooth(y,lo,hi);
   return [x+dx*t,y+move*t]
 }
}
function foPlan(q,key){
 const source=foSourceKey(key,q),pr=foValues(q,key),[v,i]=foFields(source),o=foBones(v,i);
 const fn=pr.depth?foDepth(o,{...pr,i,model:q.model}):foLateral(o,pr);
 const point=(p,t)=>fn(p,t),H=point(o.heel,'Пятка'),T=point(o.toe,'Мысок'),B=point(o.b),D=point(pointM(o.b,o.d,o.l*.61)),E=point(pointM(o.b,o.d,o.l*.91));
 if(pr.depth)return {source,pr,fn,o,H,T,B,D:mix2(B,T,.42),E:mix2(B,T,.76)};
 return {source,pr,fn,o,H,T,B,D,E}
}
function foWarpCurve(paths,fn){
 const out=[];
 for(const a of paths){
  const dst={a:fn(a.a),s:[],z:a.z};
  function plot(c,level){
    const first=c[0],last=c[c.length-1],s=fn(first),t=fn(last);
    let p0,p1;
    if(c.length===2){
     const u=sub2(t,s);
     if([.25,.5,.75].every(f=>dist2(fn(mix2(first,last,f)),pointM(s,u,f))<.035)){dst.s.push([s,t]);return}
     p0=mix2(first,last,1/3);p1=mix2(first,last,2/3)
    }else{p0=c[1];p1=c[2]}
    const deriv=(p,v,w)=>pointM(w,sub2(fn(mix2(p,v,.002)),w),500);
    const q=[s,deriv(first,p0,s),deriv(last,p1,t),t];
    if(level<6&&[.25,.5,.75].some(f=>dist2(fn(cvEval(c,f)),cvEval(q,f))>.081)){
      const [x,y]=cSplit(c,.5);plot(x,level+1);plot(y,level+1)
    }else dst.s.push(q)
  }
  for(const c of a.s)plot(c,0);
  out.push(dst)
 }
 return out
}
function foShapeData(v,warp){
 return v.paths.map(p=>({windingRule:p.rule,data:cData(foWarpCurve(p.s,t=>warp(t,v.name)))}))
}
function foSamples(vs){
 const sole=vs.filter(z=>/Рант|рант|Тесьма подошвы|^Подошва|^[Пп]ротектор|^Ободок протектора|Защита мыска|^Край протектора$|^Открытый край/.test(z.name)&&z.visible);
 const points=[];
 const chosen=sole.length?sole:vs.filter(z=>z.visible&&z.name==='Верх');
 for(const z of chosen)for(const p of z.paths)for(const a of p.s)for(const c of a.s){
   const N=clamp2(Math.ceil(c.reduce((sum,v,i)=>sum+(i?dist2(c[i-1],v):0),0)/3.3),3,44);
   for(let j=0;j<N;j++)points.push([cvEval(c,j/N),z.name,z.rim||0])
 }
 return points
}
function foLand(plan,cloud,sz=0,adjust=0){
 const {fn,o,pr,H,T}=plan;
 const pts=cloud.map(([t,tag,rad])=>[fn(t,tag),rad,t]);
 const base=pts.length?pts:[ [H,0,o.heel],[T,0,o.toe] ];
 let peak=-1e4,peakX=0;
 for(const [p,w] of base)if(p[1]+sz*w>peak){peak=p[1]+sz*w;peakX=p[0]}
 // Пятка и носок — материальные точки подошвы. Выбираем их до поворота ступни.
 function nearest(origin,desired){
  let top=1e9,res=desired;
  for(const [pt,rad,src] of base){
   const err=dist2(origin,src);
   if(err<top){top=err;res=[pt[0],pt[1]+sz*rad]}
  }
  return top<=14?res:desired
 }
 const h=nearest(o.heel,H),t=nearest(o.toe,T);
 if(pr.i===0&&!pr.depth&&pr.v==='Профиль'){
  t[1]=mix1(t[1],peak,1-foSmooth(peak-t[1],2,5));
  h[1]=mix1(h[1],peak,1-foSmooth(peak-h[1],2,5))
 }
 if(pr.p>0&&pr.i===0)t[1]=mix1(t[1],peak,foSmooth(pr.p,0,6)*(1-foSmooth(peak-t[1],6,10)));
 if(pr.p<0&&pr.i===0)h[1]=mix1(h[1],peak,foSmooth(-pr.p,0,6)*(1-foSmooth(peak-h[1],6,10)));
 if(pr.i===0&&(pr.v==='Спереди'||pr.v==='Сзади')){
  // Соседние проекции меняют видимую часть ранта. Ось опоры должна оставаться на той же продольной линии.
  if(pr.v==='Спереди'){h[0]=101;t[0]=135}else{h[0]=120;t[0]=149}
 }
 const c=[peakX,peak+adjust];
 return {h,t,c,peak}
}
function foProject(p,m){
 const x=p[0]-120,y=p[1]-120;
 return [m[0]*x+m[1]*y,m[2]*x+m[3]*y]
}
function foOrigin(p,m){return add2(FO_A,foProject(p,m))}
function foReflect(v,side){return (v===0?side==='rl':v===4?side==='ll':v>4)?-1:1}
function foViewFor(v,side){
 return v===0?'Спереди':v===4?'Сзади':FO_V[side==='rl'?(8-v)%8:v]
}
