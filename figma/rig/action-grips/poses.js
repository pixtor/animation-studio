// Один полный цикл жеста, время в долях кадра от 0 до 1.
// Любое значение можно отрендерить независимо от соседей. Поза остаётся редактируемой.
function uniMotionEase(t,a,b){
 const s=clamp2((t-a)/(b-a),0,1)
 return s*s*(3-2*s)
}
function uniMotionWindow(t,a,b,c,d){
 return uniMotionEase(t,a,b)*(1-uniMotionEase(t,c,d))
}
function uniMotionFace(r,changes,lean){
 const q=r.q=hdFrom(r.q)
 for(const key of Object.keys(changes))q[key]=hdRange(q[key]+changes[key],key)
 q.roll=hdRange(q.roll+lean,'roll')
 r.u.head=hdRange(r.u.head+lean,'roll')
}
function uniMotionBase(rec,k,n,v){
 const out=uniSetHand(rec,k,{prop:n,p:uniPropGesture(n),v})
 uniHandFront(out,k)
 delete out.u[k].hfPreset
 return out
}
function uniMotionMouth(r,sol){
 const q=r.q,who=r.actor
 if(who==='em'){
   const source=UNI_EM.body[r.view].pieces.find(p=>p.k==='face')
   return proj(relMatrix(sol.m[4],source.mat),caHeadArt(who,q).points.mouth)
 }
 const actor=caRole(who),headView=HD_V[q.turn],face=caExpression(q)
 const opt={...r.opt,u:r.u,headView,face}
 const mouth=actor.pins(headView,face).mouth
 return proj(actor.attachments(r.view,sol,opt).face,mouth)
}
// Центр кромки штатной бутылки. Считаем в системе конкретной кисти,
// включая проекцию, размер руки и реальный поворот головы.
function uniMotionDrink(rec,t){
 const r=uniMotionBase(rec,'la',4,4)
 const lift=uniMotionWindow(t,.045,.385,.623,.964)
 const tip=uniMotionWindow(t,.335,.483,.54,.674)
 const hold=uniMotionWindow(t,.311,.392,.609,.698)
 const swallow=uniMotionWindow(t,.455,.531,.57,.632)
 const look=uniMotionWindow(t,.012,.159,.248,.412)
 const close=uniMotionWindow(t,.334,.437,.55,.68)
 const breath=uniMotionWindow(t,.626,.76,.83,.979)
 const u=r.u
 u.waist-=.68*lift
 u.chest-=1.62*lift+.72*tip
 u.neck+=1.38*lift-.76*tip
 u.ra.swing+=1.72*lift
 uniMotionFace(r,{
   gazeX:55*look,gazeY:64*look-17*tip,pitch:17*look-25*lift-22*tip-8*swallow,
   blinkL:100*close,blinkR:100*close,browL:13*look-9*tip,browR:8*look-9*tip,
   wide:-35*hold,smile:-12*hold+16*breath,jaw:17*hold-9*swallow+8*breath,
   cheeks:12*swallow
 },-1.6*lift-1.2*tip)
 // При глотке нужен видимый рот, даже если исходный пресет повёрнут спиной.
 if(r.q.turn)r.q.turn=0
 if(hold>.1)r.q.mouth=5
 const meta=caMeta(r.actor,r.view),sol=skKinematics(meta,u)
 const grip=u.fingers.la,limb=meta.limbs.la,arm=limb.points
 const slot=uniHandAssetBank()?.props?.['4_'+grip.v]?.slot
 const top=slot?rot2(sub2([66,26],slot.pt),-hfNormal(grip)-(slot.rot||0)):[71,0]
 const wToLip=mul2(sub2(add2(hfSocket(grip),top),HF_PIN),limb.uniHand.size)
 const mouth=uniMotionMouth(r,sol)
 const incline=-95-10.5*tip-.7*swallow
 const turn=hfNormal(grip)+incline
 const wrist=sub2(add2(mouth,[1.1,1.3]),rot2(wToLip,turn))
 const shoulder=sol.limbs.la.s
 const beta=incline-35+4.4*tip
 const elbow=sub2(wrist,rot2([dist2(arm[1],arm[2]),0],beta))
 const bend=ang(sub2(elbow,shoulder)),upper=dist2(elbow,shoulder)/dist2(arm[0],arm[1])
 const reach=4*lift*(1-lift)
 return uniAngleBone(r,'la',83+(bend-83)*lift+12*reach,
   -23+(beta+23)*lift-3*reach,-93+(turn+93)*lift-6*reach,
   1+(upper-1)*lift-.09*reach,1-.085*reach)
}
function uniMotionPhone(rec,t){
 const r=uniMotionBase(rec,'la',10,2)
 const lift=uniMotionWindow(t,.065,.361,.697,.984)
 const look=uniMotionWindow(t,.015,.25,.735,.936)
 const skim=uniMotionWindow(t,.331,.446,.519,.627)
 const read=uniMotionWindow(t,.548,.657,.724,.874)
 const blink=uniMotionWindow(t,.526,.556,.568,.605)
 const u=r.u
 u.waist+=.4*lift
 u.chest+=1.6*lift
 u.neck+=.62*look
 u.ra.swing-=2*lift
 uniMotionFace(r,{
  pitch:49*look+9*read,gazeX:16*look-27*skim+9*read,gazeY:77*look-18*skim,
  blinkL:100*blink,blinkR:100*blink,browL:9*look+22*read,browR:6*look+8*read,
  smile:14*read
 },3.2*look-2*skim)
 return uniAngleBone(r,'la',76-15*lift+2*skim-1*read,
   159+61*lift+1.4*skim-1.2*read,84+17*lift+4*skim-2*read,
   1-.083*lift,.94-.074*lift)
}
function uniMotionCurl(rec,t){
 const lift=uniMotionWindow(t,.035,.43,.528,.972)
 const c=.99-1.812*lift+.04*Math.sin(2*Math.PI*lift)
 const s=Math.sqrt(Math.max(0,1-c*c))
 const v=c>.46?5:c<-.42?1:9
 const r=uniMotionBase(rec,'ra',2,v)
 const look=uniMotionWindow(t,.008,.219,.708,.95)
 const effort=uniMotionWindow(t,.142,.365,.54,.889)
 const release=uniMotionWindow(t,.575,.731,.84,.973)
 const u=r.u
 u.waist+=.35*lift
 u.chest+=1.8*effort
 u.neck-=1.31*lift
 u.la.swing-=1.9*lift
 uniMotionFace(r,{
   gazeX:-46*look,gazeY:79*look-21*lift,pitch:27*look-12*lift,
   browL:-15*effort,browR:-18*effort,tiltL:36*effort,tiltR:38*effort,
   blinkL:21*effort,blinkR:24*effort,smile:-12*effort,jaw:12*release
 },-3*look+1.4*effort)
 const limb=caMeta(r.actor,0).limbs.ra,arm=limb.points
 const lower=dist2(arm[1],arm[2]),grip=u.fingers.ra
 const hand=limb.uniHand.size
 // Векторная проекция кулака переключается, пока гриф идёт прямо на нас.
 // Сохраняем траекторию центра рукоятки при смене обеих картинок пальцев.
 const roll=c<0?-180:0
 const toGrip=mul2(rot2(sub2(hfSocket(grip),HF_PIN),roll),hand)
 const weight=[-4+26*s+10*lift,(lower+43*hand)*c+(['iv','an'].includes(r.actor)?8*lift:0)]
 const wrist=sub2(weight,toGrip)
 return uniAngleBone(r,'ra',99-3*lift,ang(wrist),roll,1-.03*lift,vlen(wrist)/lower)
}
function uniMotionGrip(rec,action,t){
 check(rec?.view===0&&rec.u&&!rec.u.pair,'Выберите персонажа анфас со свободными руками.')
 t=clamp2(Number.isFinite(t)?t:0,0,1)
 if(action==='drink')return uniMotionDrink(rec,t)
 if(action==='phone')return uniMotionPhone(rec,t)
 if(action==='curl')return uniMotionCurl(rec,t)
 throw new Error('Неизвестный жест с предметом.')
}