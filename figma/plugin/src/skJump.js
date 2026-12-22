const skStages=[
 [0,0,0,0,0,0,0,'Оценивает','Прямо'],
 [5,0,0,0,0,0,2,'Оценивает','Вниз'],
 [8,.035,.01,0,0,0,6,'Оценивает','Прикрыты'],
 [10,.091,.06,0,0,0,8,'На старте','Закрыты'],
 [12,.18,.16,0,0,0,9,'На старте','На старте'],
 [14,.313,.32,0,0,0,10,'На старте','На старте'],
 [16,.48,.51,0,0,0,10,'На старте','На старте'],
 [18,.65,.72,0,0,0,9,'На старте','На старте'],
 [20,.81,.883,0,0,0,8,'На старте','На старте'],
 [22,.93,.97,0,0,0,9,'На старте','На старте'],
 [24,1,1,0,0,0,10,'На старте','На старте'],
 [26,.99,.87,0,0,0,13,'На старте','Вверх'],
 [27,.94,.68,.01,0,0,14,'На старте','Вверх'],
 [28,.82,.4,.06,0,0,15,'На старте','Вверх'],
 [29,.62,.18,.16,.03,0,12,'На старте','Вверх'],
 [30,.37,.025,.32,.16,0,8,'Усилие','На старте'],
 [31,.145,0,.49,.5,0,3,'Усилие','Зажмурены'],
 [32,.016,0,.67,.91,0,-1,'Усилие','Зажмурены'],
 [33,0,0,.792,1,.284,-3,'Усилие','Прикрыты'],
 [34,0,0,.90,1,.521,-4,'На старте','Прямо'],
 [35,0,0,.964,.99,.704,-5,'На старте','Прямо'],
 [36,0,0,.993,.94,.847,-5,'На старте','Прямо'],
 [37,0,0,1,.89,.945,-4,'На старте','Прямо'],
 [38,0,0,.982,.85,.994,-3,'На старте','Прямо'],
 [39,0,0,.945,.805,.994,-1,'На старте','Вниз'],
 [40,0,0,.89,.76,.945,2,'На старте','Вниз'],
 [41,0,0,.79,.72,.847,5,'На старте','Вниз'],
 [42,0,0,.67,.717,.704,7,'На старте','Вниз'],
 [43,0,0,.556,.74,.521,8,'На старте','Вниз'],
 [44,0,0,.44,.79,.284,8,'На старте','Вниз'],
 [45,.028,0,.337,.86,0,9,'На старте','Прикрыты'],
 [46,.296,0,.259,.414,0,8,'Усилие','Закрыты'],
 [47,.56,.05,.19,.103,0,9,'Усилие','Зажмурены'],
 [48,.76,.16,.11,0,0,10,'Выдох','Закрыты'],
 [49,.844,.22,.07,0,0,11,'Выдох','Прикрыты'],
 [51,.813,.30,.038,0,0,12,'Выдох','Вниз'],
 [53,.671,.324,0,0,0,11,'Выдох','Вниз'],
 [55,.474,.27,0,0,0,9,'Выдох','Вниз'],
 [57,.256,.15,0,0,0,7,'Выдох','Вниз'],
 [59,.101,.06,.02,0,0,3,'Оценивает','Прямо'],
 [61,.03,0,.048,0,0,0,'Получилось','Прямо'],
 [63,.004,0,.061,0,0,-2,'Получилось','Прямо'],
 [65,0,0,.036,0,0,-3,'Получилось','Прямо'],
 [68,0,0,0,0,0,-2,'Получилось','Прямо'],
 [71,0,0,0,0,0,-1,'Получилось','Прикрыты'],
 [73,0,0,0,0,0,0,'Оценивает','Закрыты'],
 [75,0,0,0,0,0,0,'Оценивает','Прямо']
];
function skLetFace(g,emo,look){
 const h=g.reg.face;if(h.variantProperties['Эмоция']!==emo)h.setProperties({'Эмоция':emo});
 if(look){const eyes=h.findOne(z=>z.type==='INSTANCE'&&z.name==='Глаза');if(eyes&&eyes.componentProperties['Взгляд'])eyes.setProperties({'Взгляд':look})}
}
function skGetHand(p){return p.variantProperties&&p.variantProperties['Жест']?p:p.findOne(z=>z.type==='INSTANCE'&&z.variantProperties&&z.variantProperties['Жест'])}
function skJumpState(g,v,t){
 const [frame,bend,back,reach,toes,air,nod,emotion,gaze]=t,meta=g.meta;
 const u=skNeutral(v),sin=[0,.68,1][v],cos=[1,.72,0][v];
 const dx=sin*(76*bend+2*back),lift=air*104;
 const shifts=[];
 for(const k of skFeet){
  const m=meta.limbs[k],c=skPinTo(meta,u,k,0);
  const a=-[0,14.4,22][v]*toes+(v===0?(k==='ll'?1:-1)*3*air:0);
  const q=m.contacts[3],delta=sub2(q,rot2(q,a));c.roll=a;
  if(v===0){delta[0]=(k==='ll'?1:-1)*1.3*air;delta[1]=-air*2}
  const x=delta[0]+sin*air*13,y=delta[1]-lift-13.2*air;shifts.push(delta);
  c.aim=add2(m.points[2],[x,y])
 }
 const step=centroid2(shifts[0],shifts[1]);
 u.dx=dx+step[0]+air*sin*2;u.dy=91*bend+step[1]-lift+1.6*toes;
 u.waist=sin*(-15*bend-2.7*back+air*2.7);u.chest=sin*(-7.9*bend+1.4*air);u.neck=sin*(3.25*bend+.13*nod);
 u.head=sin*(nod+.95*bend)-cos*(.15*nod+1.4*back);
 for(const k of skHands){
  const c=u[k],R=k==='ra',out=R?1:-1;
  const limb=meta.limbs[k];
  const slope=v===1 ? .69:sin;
  const initialUpper=normalizeDeg(ang(sub2(limb.points[1],limb.points[0]))-90);
  const initialLower=normalizeDeg(ang(sub2(limb.points[2],limb.points[1]))-90);
  const chest=u.chest+u.waist+u.hip;
  const rel=reach;
  const upperMax=[out*11,(R?43:21),(R?42:36)][v],lowerMax=[-out*25,(R?88:86),(R?93:90)][v];
  const ua=-sin*16*back+cos*out*13*back+sin*2.6*bend;
  const ub=sin*(-22*back+6.5*bend)+cos*out*10*back;
  c.swing=ua+rel*(upperMax-initialUpper-chest);
  c.fold=ub-ua+rel*((lowerMax-upperMax)-(initialLower-initialUpper));
  c.roll=cos*out*(4*back-6*reach)+sin*(-6*reach+5.5*back);
  c.lenA=1-cos*(.18*rel+.065*back);
  c.lenB=1-([.838,R ? .35:.22,0][v])*Math.pow(Math.sin(rel*1.52),2)-cos*.125*back;
 }
 return u;
}
function skJumpApply(g,v,t){
 skLetFace(g,t[7],t[8]);
 for(const k of skHands){const a=skGetHand(g.reg[k+'-hand']),wanted=t[3]>.31?'Полукулак':'Свободная кисть';
 if(!a)continue;const role=g.meta.limbs[k].role,from=[['06','02'],['06','02'],['05','01']][v][k==='ra'?0:1];
 const depth=t[3],angle=v===0?(depth>.75?'09':depth>.47?(k==='ra'?'13':'11'):depth>.20?(k==='ra'?'17':'15'):from):v===1?(depth>.61?(k==='ra'?'13':'11'):from):from;
 const options=Object.keys(a.componentProperties);let aim=comp(a)['Ракурс'];
 const table=['01 · Тыльная сторона','02 · Тыл ¾ · большой палец','03 · Профиль · большой палец','04 · Ладонь ¾ · большой палец','05 · Ладонь','06 · Ладонь ¾ · мизинец','07 · Профиль · мизинец','08 · Тыл ¾ · мизинец','09 · К нам','10 · От нас','11 · К нам ¾ · тыл','12 · От нас ¾ · тыл','13 · К нам ¾ · ладонь','14 · От нас ¾ · ладонь','15 · Чуть к нам · тыл','16 · Чуть от нас · тыл','17 · Чуть к нам · ладонь','18 · Чуть от нас · ладонь'];
 if(comp(a)['Жест']!==wanted||!aim.startsWith(angle))a.setProperties({'Жест':wanted,'Ракурс':table[Number(angle)-1]});
 const watch=g.reg[k+'-watch'];if(watch&&watch.visible){const mode=v===0?(depth>.62?'Под манжетой':'Узкий край'):v===1?'Три четверти':'Прямо';if(comp(watch)['Вид']!==mode)watch.setProperties({'Вид':mode})}}
 const u=skJumpState(g,v,t);return skRotateParts(g,u)
}