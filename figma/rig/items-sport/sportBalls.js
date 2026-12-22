// Мячи строятся на сфере радиуса 80. При масштабировании опорой служит
// нижний край внешнего контура с учётом его толщины.
function uspSpinBall(g,yaw){
 const x=Math.cos(yaw),y=Math.sin(yaw);
 return ilMapLayer(g,([a,b])=>[a*x-b*y,a*y+b*x])
}
function uspBasket(g,A){
 const ink='#392027',groove='#B75128',shine='#F98C3D';
 const bow=11*Math.sin(A.yaw+.42)+2*A.tilt,drop=18*Math.cos(A.yaw+.23);
 const lines='M 0 -77 C '+bow+' -51 '+bow+' 43 0 77 M -77 0 C -46 '+drop+' 44 '+drop+' 77 0 '+
  'M -44 -63 C '+(-12+bow)+' -42 '+(-10+bow)+' 38 -44 63 M 44 -63 C '+(11+bow)+' -41 '+(12+bow)+' 39 44 63';
 ilLine(g,'Прессованные канавки',lines,6.6,groove);
 ilLine(g,'Резиновые швы',lines,4.35,ink);
 const dimples=[[-68,-18],[-64,-24],[-67,-27],[-57,-34],[-53,-35],[-57,-40],[37,-42],[46,-36],[26,33],[32,35],[35,31],[11,66],[16,64],[-52,27],[-55,32],[-48,35]];
 ilSolid(g,'Фактура кожи',dimples.map(([x,y])=>ilOval(x,y,1.1)).join(' '),'#C45928');
 ilLine(g,'Отражение на коже','M -64 -10 Q -59 -33 -43 -45 M -43 43 L -34 48 M 17 -38 Q 15 -47 23 -56',1.8,shine);
 return uspSpinBall(g,A.yaw*.82-.41+.13*A.tilt)
}
function uspUnit3(a){
 const m=Math.hypot(...a);return a.map(x=>x/m)
}
function uspDot3(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function uspCross3(a,b){
 return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
}
function uspBallPt(a){
 return ilNum(a[0]*80)+' '+ilNum(a[1]*80)
}
function uspSphereArc(a,b){
 const c=clamp2(uspDot3(a,b),-1,1),theta=Math.acos(c);
 if(theta<1e-6)return ' L '+uspBallPt(b);
 const factor=4*Math.tan(theta*.25)/(3*Math.sin(theta));
 const p=a.map((e,i)=>e+(b[i]-e*c)*factor);
 const q=b.map((e,i)=>e+(a[i]-e*c)*factor);
 return ' C '+uspBallPt(p)+' '+uspBallPt(q)+' '+uspBallPt(b)
}
function uspHorizon(a,b){
 const f=a[2]/(a[2]-b[2]);
 return uspUnit3([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,0])
}
function uspCap(points){
 const out=[];
 let a=points[points.length-1];
 for(const p of points){
  if((p[2]<0)!==(a[2]<0))out.push(uspHorizon(a,p));
  if(p[2]>=0)out.push(p);
  a=p
 }
 if(out.length<3)return '';
 let d='M '+uspBallPt(out[0]);
 for(let i=1;i<=out.length;i++)d+=uspSphereArc(out[i-1],out[i%out.length]);
 return d+' Z '
}
function uspFootball(g,A){
 // Двенадцать пятиугольников усечённого икосаэдра. Швы на соседних
 // шестиугольниках заканчиваются у тех же вершин. Горизонт отсекает тыльную часть.
 const theta=A.yaw-.16,beta=.23+A.tilt*.46,spin=-.19+.23*A.dx;
 const tr=([x,y,z])=>{
  const u=x*Math.cos(theta)+z*Math.sin(theta),w=z*Math.cos(theta)-x*Math.sin(theta);
  const v=y*Math.cos(beta)+w*Math.sin(beta),h=w*Math.cos(beta)-y*Math.sin(beta);
  return [u*Math.cos(spin)-v*Math.sin(spin),u*Math.sin(spin)+v*Math.cos(spin),h]
 };
 const a=1/Math.sqrt(5),v=[tr([0,0,1]),tr([0,0,-1])];
 for(let i=0;i<10;i++){
  const t=-Math.PI*.5+i*Math.PI/5;
  v.push(tr([2*a*Math.cos(t),2*a*Math.sin(t),i%2?-a:a]))
 }
 let seams='',pentagons='';
 for(const [i,p]of v.entries()){
  const vertices=[];
  for(const [j,q]of v.entries()){
   if(Math.abs(uspDot3(p,q)-a)>.0001)continue;
   const start=uspUnit3(p.map((x,n)=>x*2+q[n])),end=uspUnit3(q.map((x,n)=>x*2+p[n]));
   vertices.push(start);
   if(i>=j||start[2]<0&&end[2]<0)continue;
   const l=start[2]>=0?start:uspHorizon(start,end),r=end[2]>=0?end:uspHorizon(start,end);
   seams+='M '+uspBallPt(l)+uspSphereArc(l,r)+' '
  }
  const X=uspUnit3(uspCross3(p,Math.abs(p[2])<.9?[0,0,1]:[0,1,0])),Y=uspCross3(p,X);
  const angle=a=>Math.atan2(uspDot3(a,Y),uspDot3(a,X));
  vertices.sort((a,b)=>angle(a)-angle(b));
  pentagons+=uspCap(vertices)
 }
 ilLine(g,'Швы белых панелей',seams,2.1,'#394052');
 ilP(g,'Пятиугольные вставки',pentagons,'#272D40','#141823',1.92);
 return g
}
function uspVolley(g,A){
 const ink='#203A58',blue='#2573BF',yellow='#F2BD3C',cream='#FFFBEF';
 const top='M 0 0 C 22 -16 25 -48 0 -80 ';
 const outer='C 44.18 -80 80 -44.18 80 0 C 80 14.05 76.31 27.85 69.282 40 ';
 const inner='C 29.07 45.65 2.856 27.05 0 0 Z';
 const wing=ilLayer('panels','Панели мяча');
 ilP(wing,'Синяя панель',top+outer+inner,blue,ink,1.7);
 ilP(wing,'Белая панель','M 11.6 24.9 C 39 1 57 -25 51.42 -61.28 C 69.52 -46.1 80 -23.64 80 0 C 80 14.05 76.31 27.85 69.282 40 C 44.8 43.46 24.1 38.1 11.6 24.9 Z',cream,ink,1.68);
 ilP(wing,'Золотистая панель','M 35.1 38.3 C 52.3 26.4 73 7.1 78.78 -13.89 C 82.02 4.5 78.76 23.77 69.282 40 Q 50 42.8 35.1 38.3 Z',yellow,ink,1.68);
 ilLine(wing,'Отблеск вдоль шва','M 21 -58 Q 29 -41 19 -20',1.36,'#5897D0');
 for(let i=0;i<3;i++)g.paths.push(...uspSpinBall(wing,i*2*Math.PI/3).paths);
 const twist=uspSpinBall(g,A.yaw-.36+A.tilt*.17);
 return ilMapLayer(twist,([x,y])=>{
  const delta=Math.max(0,1-(x*x+y*y)/6400);
  return [x+delta*(7+A.dx*6),y+delta*(-9+A.tilt*6)]
 })
}
function uspTennis(g,A){
 const s=6*A.dx;
 const d='M -40 -64 C '+(12+s)+' -66 '+(24+s)+' -37 6 -13 C -17 14 -60 12 -48 58 M 49 57 C 25 37 22 17 33 0 C 48 -22 70 -21 68 -33';
 ilLine(g,'Канавки',d,13.2,'#9EB739');
 ilLine(g,'Шов сукна',d,9.3,'#FEFFE9');
 return uspSpinBall(g,-.45+A.yaw+.14*A.tilt)
}
function uspBall(B,F,A,code){
 const i=code-24,r=[82,76,73,22][i],s=r/80;
 const ball=ilLayer('ball','Мяч'),detail=ilLayer('panels','Секции'),light=ilLayer('shine','Блики');
 const base=['#ED7A32','#F9F9F0','#F9F6ED','#CBE73D'][i],ink=['#271C21','#1A2130','#19273A','#293627'][i];
 const border=i===3?6.6:2.72;
 const circle=ilOval(0,0,80);
 ilSolid(ball,'Основной цвет',circle,base);
 const panels=[uspBasket,uspFootball,uspVolley,uspTennis][i](detail,A);
 ball.paths.push(...panels.paths);
 ilSolid(ball,'Тень по нижнему краю','M -68 39 C -23 77 57 34 63 -45 C 87 -16 83 29 54 57 C 18 92 -40 84 -68 39 Z',i===0?'#802F24':i===3?'#547132':'#172B46');
 ball.paths[ball.paths.length-1].opacity=i===0?.34:.22;
 ilSolid(ball,'Рефлекс','M 64 41 C 45 71 8 81 -18 74 C 10 76 41 59 64 41 Z',i===1||i===2?'#E2EDF3':'#FFE5AC');
 ball.paths[ball.paths.length-1].opacity=.52;
 ilLine(ball,'Силуэт мяча',circle,border,ink);
 ilLine(light,'Мягкий свет','M -62 -23 Q -51 -51 -22 -62',i===3?9:5.7,'#FFFFFF');
 light.paths[light.paths.length-1].opacity=i===1?.36:.52;
 if(i!==3){
  ilLine(light,'Искра на коже','M -55 -24 Q -52 -32 -47 -37',2.4,'#FFFFFF');
  light.paths[light.paths.length-1].opacity=.68
 }
 const move=([x,y])=>[x*s,(y-80-border*.5)*s];
 B.paths.push(...ilMapLayer(ball,move,s).paths);
 // На маленьком мяче большой палец может дойти до блика.
 // В этом случае отражение должно оставаться позади пальцев.
 const glints=i===3?B:F;
 glints.paths.push(...ilMapLayer(light,move,s).paths)
}
