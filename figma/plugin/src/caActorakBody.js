// Аскар. Опорная точка лица остаётся общей для всех поворотов головы.
// Локальное начало иллюстрации по горизонтали проходит через центр худи.
const akWear = {
  ink: '#120F11', skin: '#FFC298', shadow: '#DC976F', far: '#E8AA80',
  jersey: '#232323', back: '#1D1D1E', rib: '#202021', lining: '#19191A',
  cord: '#525053', jeans: '#242F43', denimFar: '#1D283A', seam: '#101620'
}
const akFaceScale = 1.33
function akMeta(view=0){
  // Та же обувная колодка и оси опор, что у Тимера и Кореша. Для Аскара плечи
  // расставлены шире, рукав выше по запястью, штанины полнее в коленях.
  const meta=tmMeta(view), V=ilView(view), d=V.dir
  meta.body={
    hip:ilHome(0,579),waist:ilHome(0,518),chest:ilHome(0,402),
    neck:ilHome(0,305),head:ilHome(0,275)
  }
  for(const [k,lm] of Object.entries(meta.limbs)){
    const A=ilSide(V,k),s=A.screen
    if(lm.leg){
      const offset=V.edge?0:V.oblique?2:4
      lm.points=lm.points.map(([x,y],i)=>[x+s*(i?offset:offset/2),y-(i?0:2)])
    }else{
      const joints=[
        [[98*s,346],[125*s,461],[130*s,572]],
        A.near?[[82*d,347],[111*d,461],[108*d,574]]:[[-82*d,345],[-106*d,458],[-107*d,570]],
        [[14*d,348],[15*d,462],[-5*d,572]],
        A.near?[[-82*d,347],[-111*d,461],[-108*d,574]]:[[82*d,345],[106*d,458],[107*d,570]],
        [[98*s,346],[125*s,461],[130*s,572]]
      ][V.slot]
      lm.points=joints.map(p=>ilHome(...p))
    }
    const [S,E,W]=lm.points
    lm.turnAngle=ilDelta(ilAngle(E,W)-ilAngle(S,E))
  }
  return meta
}
function akAttachments(view,solution,opt={}){
  const m=ilAttachments(view,solution,opt),b=solution.m[4]
  m.face=ilM([110,185],Math.atan2(b[1][0],b[0][0])/ilRad,solution.body.head,akFaceScale)
  return m
}
function akHand(V,A,k,g,m,far){
  // Контактные позы сохраняют предмет и внутренний порядок пальцев.
  // Остальные кисти после сборки заменит общий пятипалый скелет uniHands.
  const c=akWear
  const colors={
    [tmC.skin]:far?c.far:c.skin, [tmC.skinFar]:far?c.far:c.skin,
    [tmC.skinDim]:c.shadow, [tmC.stroke]:c.ink
  }
  return ilOn(tmHand(V,A,k,g),p=>ilProj(m,p)).map(layer=>({
    ...layer, paths:layer.paths.map(p=>({...p,fill:colors[p.fill]||p.fill,stroke:colors[p.stroke]||p.stroke}))
  }))
}
function akArm(V,sol,k,m,opt,front){
  const c=akWear,A=ilSide(V,k),q=sol.limbs[k],g=ilGesture(opt,k)
  const far=A.far&&!front,fill=far?c.back:c.jersey
  const b=ilBand(q,{r:[32,38,33],bulge:[2,-1.5,1.3,7.8],start:34,end:45})
  const [a,z,j]=ilSegments(b,k,A.left?'Левая рука':'Правая рука',['Рукав','Локоть','Предплечье'],fill,c.ink,2.1,false)
  if(b.j>.18){
    const from=b.insidePart.x,axis=ilUnit(from,b.e)
    const tip=ilStep(from,ilRot(axis,b.turn*26),13+b.j*19)
    ilLine(j,'Сгиб локтя',ilD('M',from,'C',ilStep(from,b.b,-9),ilStep(tip,b.a,6),tip),1.7,c.ink)
  }else{
    const local=(x,y)=>ilNode(b.e,b.a,x*A.screen,y)
    ilLine(j,'Складка рукава',ilD('M',local(-35,-2),'C',local(-23,-8),local(-19,-18),local(-15,-29)),1.6,c.ink)
  }
  const join=ilLayer(k+'Base','Запястье')
  const axis=ilRot([0,1],q.thetaEnd)
  const wrist=(x,y)=>ilNode(b.w,b.b,x,y),palm=(x,y)=>ilNode(b.w,axis,x,y)
  ilSolid(join,'Переход к кисти',ilD('M',wrist(-16,-17),'L',wrist(16,-17),
    'L',palm(16,-3),'L',palm(16,6),'L',palm(-16,6),'L',palm(-16,-3),'Z'),far?c.far:c.skin)
  for(const x of [-16,16])ilLine(join,'Запястье',ilD('M',wrist(x,-13),'C',wrist(x,-6),palm(x,-5),palm(x,-3)),2,c.ink)
  const hand=akHand(V,A,k,g,m,far)
  const watch=A.left?[akDial(V,A,k,b,g)]:[]
  return {upper:[a,akShoulder(V,A,sol,k,b,fill)],lower:[z,j,join,...hand,akCuff(A,k,b,fill),...watch]}
}
function akBody(view=0,solution=null,opt={}){
  const V=ilView(view),sol=solution||skKinematics(akMeta(view),skNeutral(view)),m=akAttachments(view,sol,opt)
  const head=ilOn(akHead(opt.headView??view,opt.face||{}),p=>ilProj(m.face,p),akFaceScale)
  for(const part of head)part.headPart=true
  const behind=[],shoulders=[],hands=[],ahead=[],onPocket=[]
  const tucked=akTuckedHands(view,opt.u,opt)
  // У дальней руки за грудью остаётся плечо. При жесте над одеждой
  // оказывается только предплечье вместе с манжетой, часами и пальцами.
  for(const k of V.near==='r'?['la','ra']:['ra','la']){
    const A=ilSide(V,k),g=ilGesture(opt,k)
    const manual=opt.u?.[k]?.layer
    const side=manual&&manual!=='auto'?manual:opt.layers?.[k]
    // Указание на кости приоритетнее начальной глубины позы. В виде со
    // спины согнутые на коленях руки и кисти остаются за силуэтом тела.
    const above=['front','near','over'].includes(side)
    const behindBody=V.back&&!V.oblique&&!opt.front?.[k]
    const back=['back','far','under'].includes(side)||!above&&(opt.behind?.[k]||behindBody)
    const front=!back&&(above||opt.front?.[k]||!V.back&&['phone','cup','quiet','text','cross','offer','one','open'].includes(g))
    const {upper,lower}=akArm(V,sol,k,m[k],opt,front)
    const hidden=back||(A.far&&!front)
    if(hidden||A.far)behind.push(...upper)
    else shoulders.push(...upper)
    if(hidden)behind.push(...lower)
    else if(front&&!V.back&&(opt.overFace?.[k]||['phone','cup','quiet','text'].includes(g)))ahead.push(...lower)
    else for(const part of lower){
      if(!tucked.includes(k)||part.key==='laWatch')onPocket.push(part)
      else hands.push(part)
    }
  }
  const order=V.near==='r'?['ll','rl']:['rl','ll']
  if(opt.forwardLeg===order[0])order.reverse()
  const [rear,near]=order.map(k=>akLeg(V,sol,k,m[k],opt))
  const thigh=sol.limbs[order[1]],hip=akHips(V,sol)
  const raised=opt.forwardLeg||V.near&&(Math.abs(thigh.swing)>11||Math.abs(thigh.fold)>22)
  const legs=V.back?[hip,...rear,...near]:raised?[...rear,hip,...near]:[...rear,...near,hip]
  const {lining,neck,torso,hood,pocket}=akHoodie(V,sol)
  // Длинные волосы закрывают верх капюшона, в том числе со спины.
  const cloth=[lining,neck,...torso,...shoulders,hood]
  return [...behind,...legs,...cloth,...hands,pocket,...onPocket,...head,...ahead]
    .filter(part=>part&&part.paths.length)
}
