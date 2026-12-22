function timerBody(view,solution,opt){return tmBody(view,solution,opt,timerHead)}
function tmBody(view=0,solution=null,opt={},head=tmHead){
 const V=ilView(view),sol=solution||skKinematics(tmMeta(view),skNeutral(view)),m=tmAttachments(view,sol,opt)
 const hair=ilOn(head(opt.headView==null?view:opt.headView,opt.face||{}),p=>ilProj(m.face,p),1/tmK)
 for(const item of hair)item.headPart=true
 const behind=[],edges=[],forward=[],under=[],ahead=[],arms={}
 const upper=V.near==='r'?['la','ra']:['ra','la']
 for(const k of upper){
  const A=ilSide(V,k),q=sol.limbs[k],arm=tmArm(V,sol,k,m[k],opt)
  arms[k]=arm
  const side=opt.layers&&opt.layers[k]||opt.u&&opt.u[k]&&opt.u[k].layer||'auto'
  if(V.edge&&A.far){
   const near=sol.limbs[V.near+'a']
   if(ilNorm(ilSub(near.w,q.w))<3&&ilNorm(ilSub(near.e,q.e))<3)
    behind.push(...[...arm.upper,...arm.lower].map(g=>ilMapLayer(g,p=>[q.w[0]+(p[0]-q.w[0])*.65,p[1]-3],.9)))
   else behind.push(...arm.upper,...arm.lower)
   continue
  }
  const front=side==='front'||['cup','quiet','one','phone','text','open','offer','cross'].includes(arm.g)&&!V.back
  if(side==='back'||A.far&&!front){
    behind.push(...arm.upper,...arm.lower)
  }else if(!A.near&&!front){
    under.push(...arm.upper,...arm.lower)
  }else{
    edges.push(...arm.upper)
    if(front&&(arm.g==='quiet'||arm.g==='cup'||arm.g==='phone'||arm.g==='text'))ahead.push(...arm.lower)
    else forward.push(...arm.lower)
  }
 }
 const [hoodBase,hood]=tmHood(V,sol),neck=tmNeck(V,sol),torso=tmTorso(V,sol)
 const order=V.near==='r'?['ll','rl']:['rl','ll']
 if(opt.forwardLeg===order[0])order.reverse()
 const legs=order.map(k=>tmLeg(V,sol,k,m[k],opt)),hip=tmHips(V,sol)
 const nearThigh=opt.forwardLeg||V.near&&(Math.abs(sol.limbs[order[1]].swing)>11||Math.abs(sol.limbs[order[1]].fold)>22)
 const lower=[...legs[0],...(nearThigh?[hip,...legs[1]]:[...legs[1],hip])]
 const cloth=V.edge?[neck,hood,...torso,...edges]:V.back?[neck,...torso,...edges,hood]:[hoodBase,neck,...torso,...edges,hood]
 const laptop=opt.prop==='laptop'?tmLaptop(sol):[]
 const hands=V.back?[...forward,...ahead,...hair]:[laptop[1],...forward,...hair,...ahead,laptop[2]]
 return [laptop[0],...behind,...lower,...under,...cloth,...hands].filter(g=>g&&g.paths.length)
}
