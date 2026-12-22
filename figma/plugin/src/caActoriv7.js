// Координаты опор и локтей переводятся в углы и экранные длины общего скелета.
function ivSetLimb(meta,u,k,e,w,roll=0) {
  const d=skKinematics(meta,u).limbs[k],S=d.s,P=meta.limbs[k].points;
  const swing=normalizeDeg(ang(sub2(e,S))-ang(sub2(P[1],P[0]))-d.theta);
  const fold=normalizeDeg(ang(sub2(w,e))-ang(sub2(P[2],P[1]))-d.theta-swing);
  Object.assign(u[k],{swing,fold,roll:normalizeDeg(roll-d.theta-swing-fold),
    lenA:dist2(e,S)/dist2(P[1],P[0]),lenB:dist2(w,e)/dist2(P[2],P[1])});
}
function ivPresets() {
  const out=[];
  function pose(id,name,view,spine,opt,points={}) {
    const u=Object.assign(skNeutral(view),spine),meta=ivMeta(view);
    for(const k of Object.keys(points))ivSetLimb(meta,u,k,...points[k]);
    out.push({id,name,view,u,opt});
  }
  pose('calm','Спокойно стоит',1,{head:1.6},{headView:1,face:{smile:7},hands:{ra:'free',la:'free'}});
  pose('keys','Ключи от машины',0,{chest:-2,head:-9},
    {headView:7.5,face:{gazeX:85,gazeY:2,mouth:14,browR:28},hands:{ra:'key',la:'free'}},
    {ra:[[281,481],[348,541],-37]});
  pose('wrench','Осматривает ключ',1,{dy:196,waist:-4,chest:-4,head:13},
    {headView:1,face:{gazeX:-72,gazeY:79,tiltR:74,tiltL:65,browL:-32,browR:-28,mouth:0},hands:{ra:'tool',la:'free'},layers:{ra:'front'}},
    {rl:[[301,767],[335,938],0],ll:[[561,758],[527,948],0],
      ra:[[264,696],[203,623],107],la:[[563,678],[455,707],29]});
  pose('cloth','Протирает тряпкой',0,{head:6,waist:-1},
    {headView:.5,face:{gazeY:84,mouth:0,browR:14},hands:{ra:'cloth',la:'grip'}},
    {la:[[566,484],[493,529],64],ra:[[293,494],[392,513],-89]});
  pose('show','Показывает внизу',0,{waist:-5,chest:-7,head:-4},
    {headView:.5,face:{gazeX:-43,gazeY:84,browL:14,mouth:14},hands:{ra:'one',la:'free'}},
    {ra:[[243,465],[185,545],33],la:[[576,429],[519,516],36]});
  pose('listen','Прислушивается',0,{waist:9,chest:3,head:-4},
    {headView:7,face:{gazeX:95,browL:26,browR:-32,tiltL:72,tiltR:55,mouth:12},hands:{ra:'listen',la:'free'}},
    {ra:[[273,429],[294,325],-164]});
  return out;
}