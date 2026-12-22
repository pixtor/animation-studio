const skGripViews=['01 · Тыльная сторона','02 · Тыл ¾ · большой палец','03 · Профиль · большой палец','04 · Ладонь ¾ · большой палец','05 · Ладонь','06 · Ладонь ¾ · мизинец','07 · Профиль · мизинец','08 · Тыл ¾ · мизинец','09 · К нам','10 · От нас','11 · К нам ¾ · тыл','12 · От нас ¾ · тыл','13 · К нам ¾ · ладонь','14 · От нас ¾ · ладонь','15 · Чуть к нам · тыл','16 · Чуть от нас · тыл','17 · Чуть к нам · ладонь','18 · Чуть от нас · ладонь'];
function skGrip(g,k,gesture,view){
 const pin=g.reg[k+'-hand'],q=skGetHand(pin);
 const want=skGripViews[view-1];
 if(comp(q)['Жест']!==gesture||comp(q)['Ракурс']!==want)q.setProperties({'Жест':gesture,'Ракурс':want});
 const opts=q.componentProperties;for(const name of Object.keys(opts))if(name.startsWith('Предмет#')&&opts[name].type==='BOOLEAN'&&opts[name].value){const o={};o[name]=false;q.setProperties(o)}
 return q;
}
function skPointWorld(g,k,q){const key=k+(g.meta.limbs[k].leg?'-shoe':'-hand');return inSpace(g.top,g.reg[key],q)}
function skRopePosture(g,v,turn=0,air=0,bend=0,heel=0){
 const meta=g.meta,u=skNeutral(v),sin=[0,.705,1,.71,0,-.71,-1,-.705][v],cos=[1,.72,.125,-.7,-1,-.7,.125,.72][v];
 const a=turn*DEG,X=-Math.sin(a),Y=Math.cos(a);
 const drift=sin*(14*bend+3*air),jump=air*48;
 const toeMoves=[];
 for(const k of skFeet){
  const m=meta.limbs[k],c=skPinTo(meta,u,k,0);
  const a=-sin*16*heel;
  const delta=skPlant(m,a);c.roll=a;
  if(sin===0){delta[0]=(k==='ll'?1:-1)*cos*1.1*air;delta[1]=-air*2}
  const x=delta[0]+sin*air*8.6,y=delta[1]-jump-8.5*air;toeMoves.push(delta);
  c.aim=add2(m.points[2],[x,y])
 }
 const step=centroid2(toeMoves[0],toeMoves[1]);
 u.dx=drift+step[0]+air*sin*2;u.dy=27*bend+step[1]-jump+1.4*heel;
 u.waist=sin*(-4.2*bend-.8+air*.3);u.chest=sin*(-2.3*bend+.65*air+.4);u.neck=sin*(1.85*bend+.15);
 u.head=sin*(2.1*bend+1.1*Y)-cos*(.8*bend-.35*air);
 for(const k of skHands){
  const c=u[k],R=k==='ra',out=R?-1:1;
  const limb=meta.limbs[k],[S,E,W]=limb.points;
  const initialUpper=normalizeDeg(ang(sub2(E,S))-90);
  const initialLower=normalizeDeg(ang(sub2(W,E))-90);
  const chest=u.chest+u.waist+u.hip;
  const targetUpper=-cos*out*13.4-sin*7+1.5*sin*X;
  const fore=[out*cos*(57+2*X)-sin*(86+8*X),70+6.6*Y-2.7*bend-Math.pow(cos,2)*(11+4*Y)];
  const targetLower=normalizeDeg(ang(fore)-90);
  c.swing=targetUpper-initialUpper-chest;
  c.fold=targetLower-initialLower-chest-c.swing;
  c.lenB=clamp2(vlen(fore)/dist2(E,W),.5,1.02);
  c.roll=out*cos*(3.75*Y+2*X)+sin*(3-7*Y);
 }
 return u;
}
function skSetRopeHand(g,v,preset=0){
 const views=[[3,3],[4,2],[5,1],[6,8],[7,7],[8,6],[1,5],[2,4]];
 for(const k of skHands){
   const cost=k==='ra'?0:1,view=views[v][cost];skGrip(g,k,'Гриф',preset||view);
   const watch=g.reg[k+'-watch'];if(watch&&watch.visible){const mode=['Узкий край','Три четверти','Прямо','Обратные ¾','Ремешок','Левый край','Ремешок','Узкий край'][v];if(comp(watch)['Вид']!==mode)watch.setProperties({'Вид':mode})}
 }
}