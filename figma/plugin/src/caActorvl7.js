// Координаты опор и локтей переводятся в углы и экранные длины общего скелета.
function vlSetLimb(meta,u,k,e,w,roll=0) {
  const d=skKinematics(meta,u).limbs[k],S=d.s,P=meta.limbs[k].points;
  const swing=normalizeDeg(ang(sub2(e,S))-ang(sub2(P[1],P[0]))-d.theta);
  const fold=normalizeDeg(ang(sub2(w,e))-ang(sub2(P[2],P[1]))-d.theta-swing);
  Object.assign(u[k],{swing,fold,roll:normalizeDeg(roll-d.theta-swing-fold),
    lenA:dist2(e,S)/dist2(P[1],P[0]),lenB:dist2(w,e)/dist2(P[2],P[1])});
}
function vlPresets() {
  const out=[];
  function pose(id,name,view,spine,opt,points={}) {
    const u=Object.assign(skNeutral(view),spine),meta=vlMeta(view);
    for(const k of Object.keys(points))vlSetLimb(meta,u,k,...points[k]);
    out.push({id,name,view,u,opt});
  }
  pose('casual','С бутылкой',1,{head:.5},{headView:1,face:{mouth:16,jaw:17},hands:{ra:'free',la:'bottle'}},
    {ra:[[299,450],[284,577],-5],la:[[580,452],[465,465],87]});
  pose('sleepy','Протирает глаза',0,{waist:-1,chest:-1.5,head:-9},
    {headView:.5,face:{blinkR:48,blinkL:45,mouth:12,browR:15,browL:12,tiltL:-45,tiltR:-40,gazeY:10},hands:{ra:'fist',la:'free'},layers:{ra:'top'}},
    {ra:[[203,302],[290,197],-117],rl:[[345,758],[337,938],0]});
  pose('shock','В ужасе',1,{dy:17,waist:9,chest:5,head:-2},
    {headView:1,face:{mouth:15,jaw:90,wide:22,blinkL:-100,blinkR:-100,browR:92,browL:90,gazeX:-45,gazeY:8},hands:{ra:'spread',la:'free'},layers:{ra:'front',la:'front'}},
    {rl:[[274,732],[310,935],0],ll:[[491,757],[579,944],0],ra:[[290,399],[192,476],62],la:[[656,409],[640,549],-16]});
  pose('rule','Есть одно правило',0,{chest:-6,waist:-1,head:12},
    {headView:.5,face:{mouth:12,browR:-85,browL:-87,tiltL:100,tiltR:100,blinkR:24,blinkL:22,gazeX:-48},hands:{ra:'one',la:'free'},layers:{ra:'front',la:'front'}},
    {rl:[[327,741],[305,938],0],ll:[[495,754],[536,939],0],ra:[[209,368],[192,276],177],la:[[631,381],[572,490],63]});
  pose('game','Играет на приставке',0,{dy:141,chest:0,head:-1},
    {headView:0,face:{mouth:12,gazeY:13,blinkL:25,blinkR:26,tiltL:99,tiltR:100,browL:-73,browR:-72},hands:{ra:'pad',la:'pad'},layers:{ra:'front',la:'front'},seat:true},
    {rl:[[273,751],[289,932],0],ll:[[582,751],[565,932],0],ra:[[273,595],[338,603],-88],la:[[581,595],[516,603],88]});
  pose('check','Сверяет чек',0,{waist:-1,chest:2,head:6},
    {headView:.5,face:{mouth:4,gazeX:-34,gazeY:88,browR:81,browL:-18,tiltR:-20,blinkL:-32,blinkR:-45},hands:{ra:'receipt',la:'wallet'},layers:{ra:'front',la:'front'}},
    {ra:[[242,428],[278,333],-131],la:[[596,430],[510,476],81]});
  return out;
}