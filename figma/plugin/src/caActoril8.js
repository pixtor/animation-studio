// Собираем задние детали до груди, ближние — после. Голова вращается на шее независимо.
function ilArm(V,sol,k,m,opt){
 const A=ilSide(V,k),q=sol.limbs[k],c=ilColor
 const fill=A.far?c.skinFar:c.skin
 const tip=ilRot([0,1],q.thetaEnd)
 const b=ilBand(q,{r:[23.7,24.6,16],bulge:[2.5,-1.2,3.8,2],start:28,tip})
 const layers=ilSegments(b,k,A.left?'Левая рука':'Правая рука',['Плечо','Локоть','Предплечье'],fill,c.ink,2.1,false)
 if(b.j>.23){
  const origin=b.insidePart.x
  const to=ilUnit(origin,b.e),tip=ilStep(origin,ilRot(to,14*b.turn),Math.min(24,ilMix(9,24,b.j)))
  ilSolid(layers[2],'Сгиб локтя',ilD('M',origin,'C',ilStep(origin,to,5),ilStep(tip,b.a,-2),tip,
   'C',ilStep(tip,b.a,-5.5),ilStep(origin,ilRot(to,36*b.turn),7),origin,'Z'),c.ink)
 }
 const g=ilGesture(opt,k),hands=ilOn(ilHand(V,A,k,g),p=>ilProj(m,p))
 const watch=A.left?[ilWatch(V,A,k,b,g)]:[]
 const {sleeve,shade}=ilSleeve(V,A,sol,k,b)
 const upper=[layers[0],shade,sleeve],lower=[layers[1],layers[2],...hands,...watch]
 const hy=Math.abs(ilDelta(ilAngle(b.e,b.w)-90-q.thetaEnd))
 if(hy>83){
  const r=15.65,root=ilLayer(k+'Base','Запястье')
  ilSolid(root,'Стык',ilOval(b.w[0],b.w[1],r),fill)
  lower.unshift(root)
 }
 return {upper,lower,A,g}
}
function ilBody(view=0,solution=null,opt={}){
 const V=ilView(view),sol=solution||skKinematics(ilMeta(view),skNeutral(view))
 const m=ilAttachments(view,sol,opt),state=opt.u||{},parts=[]
 const front=[],edges=[],under=[],shapes=[],behind=[]
 const push=(list,a)=>list.push(...a.filter(Boolean))
 const vid=opt.headView==null?view:opt.headView
 const hair=ilOn(ilHead(vid,opt.face||{}),p=>ilProj(m.face,p),1/ilHeadK)
 for(const item of hair)item.headPart=true
 const torso=ilTee(V,sol),neck=ilNeck(V,sol)
 if(V.back)push(shapes,[neck,torso]);else push(shapes,[torso,neck])
 if(opt.emblem!==false&&state.emblem!==false&&!V.back)shapes.push(ilSignature(V,sol))
 if(V.edge&&sol.limbs.la.s&&sol.limbs.ra.s){
  const k=V.near==='l'?'ra':'la'
  const arm=ilArm(V,sol,k,m[k],opt)
  const R=sol.limbs[k]
  const near=sol.limbs[V.near+'a']
  if(ilNorm(ilSub(near.w,R.w))<4&&ilNorm(ilSub(near.e,R.e))<4&&arm.g==='free'){
    const slim=g=>ilMapLayer(g,([x,y])=>[R.w[0]+(x-R.w[0])*.65,y-4],.9)
    push(behind,arm.upper.map(slim));push(behind,arm.lower.map(slim))
  }else{push(behind,arm.upper);push(behind,arm.lower)}
 }
 const first=V.near==='r'?'la':'ra'
 for(const k of [first,first==='ra'?'la':'ra']){
  const A=ilSide(V,k)
  if(V.edge&&A.far)continue
  const arm=ilArm(V,sol,k,m[k],opt),R=sol.limbs[k]
  const pref=opt.layers&&opt.layers[k]||state[k]&&state[k].layer||'auto'
  const forward=pref==='front'||pref==='over'||['one','phone','text','open','offer'].includes(arm.g)&&!V.back
  const back=pref==='back'||pref==='under'||A.far&&!forward
  if(back){
   push(behind,[arm.upper[0],arm.upper[1],...arm.lower])
   edges.push(arm.upper[2])
  }else if(!A.near&&!forward){
   push(under,[arm.upper[0],arm.upper[1],...arm.lower])
   edges.push(arm.upper[2])
  }else{
   const block=[arm.upper[0],arm.upper[1],arm.upper[2]]
   push(edges,block)
   if(A.near&&arm.g==='free'&&Math.abs(R.fold)<24)push(edges,arm.lower)
   else push(front,arm.lower)
  }
 }
 const order=V.near==='r'?['ll','rl']:['rl','ll']
 if(opt.forwardLeg&&opt.forwardLeg===order[0])order.reverse()
 const legs=order.map(k=>ilLeg(V,sol,k,m[k],opt))
 const hip=ilPelvis(V,sol)
 push(parts,behind)
 push(parts,legs[0])
 const forwardThigh=opt.forwardLeg||V.near&&(Math.abs(sol.limbs[order[1]].swing)>11||Math.abs(sol.limbs[order[1]].fold)>22)
 if(forwardThigh)parts.push(hip)
 push(parts,legs[1])
 if(!forwardThigh)parts.push(hip)
 push(parts,under);push(parts,shapes);push(parts,edges)
 if(V.back){push(parts,front);push(parts,hair)}else{push(parts,hair);push(parts,front)}
 return parts.filter(g=>g.paths.length)
}
