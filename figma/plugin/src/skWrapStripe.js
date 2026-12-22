function skStripeFrame(base,m,j,angle,origin,side,pre,delA,delB){
 const turn=Math.abs(angle);
 if(turn<51||m.split||!['Прямая','Опущена'].includes(m.role['Сгиб']))return base;
 const label=m.design['Ракурс'],leg=m.leg,s=Math.sign(angle);
 const dex=leg?{'Анфас':-24,'Три четверти':-15.5,'Сзади ¾':14.3,'Сзади':24,'Профиль':0}:{'Анфас':-20,'Три четверти':-9.6,'Профиль':3.3,'Сзади ¾':9,'Сзади':17.2,'Три четверти · дальняя':13.5,'Сзади ¾ · дальняя':-13.5};
 if(!Object.prototype.hasOwnProperty.call(dex,label))return base;
 const depth=s*dex[label],profile=label==='Профиль';
 if(depth<(leg?-5:-11))return base;
 const axis=mul2(left2(j.sum),s);
 const inside=skJointTurn(j,angle);
 const start=profile&&leg?108:leg?57:68,finish=profile&&leg?151:leg?138:133;
 const strength=skFade(turn,start,finish);
 if(strength<.001)return base;
 const boost=profile&&!leg?2.3*skFade(turn,120,149):0;
 const total=boost+Math.max(0,depth+(profile?(leg?8.2:8.6):leg?11.8:12.9))*strength;
 const early=Math.min(leg?155:93,(j.al+delA)-j.sep-1);
 const late=Math.min(leg?155:100,Math.max(28,(j.bl+delB)-(leg?28:21)));
 base.stripe=(p,name)=>{
  const raw=pre?pre(p):p,z=sub2(raw,origin),u=dp(z,j.sum),d=dp(z,axis);
  const reach=u<0?early:late;
  const weight=1-skFade(Math.abs(u),reach*(.015+.014*boost),reach);
  if(weight<.00001)return base(p);
  const shift=Math.min(total,Math.max(0,d+(leg?30.2:24.7)));
  const w=sub2(z,mul2(axis,weight*shift)),a=angle*(inside(w)-side);
  return add2(origin,rot2(w,a))
 };
 return base
}